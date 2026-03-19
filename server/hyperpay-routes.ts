import type { Express, Request, Response } from "express";
import { z } from "zod";

const HYPERPAY_BASE_URL = process.env.HYPERPAY_BASE_URL || "https://eu-prod.oppwa.com";
const HYPERPAY_ACCESS_TOKEN = process.env.HYPERPAY_ACCESS_TOKEN || "";
const HYPERPAY_ENTITY_ID = process.env.HYPERPAY_ENTITY_ID || "";
const TAX_RATE = 0.16;

const orderDataSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(5),
  governorate: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  street: z.string().optional().or(z.literal("")),
  building: z.string().optional().or(z.literal("")),
  apartment: z.string().optional().or(z.literal("")),
  deliveryMethod: z.enum(["delivery", "pickup"]).default("delivery"),
  deliverySpeed: z.enum(["standard", "fast", "express"]).default("standard"),
  shippingNotes: z.string().optional().or(z.literal("")),
  couponCode: z.string().optional().or(z.literal("")),
  shopperResultUrl: z.string().url(),
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().int().positive().max(100),
  })).min(1),
});

function formatAmountForHyperPay(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function registerHyperPayRoutes(app: Express) {

  app.post("/api/payment/hyperpay/init", async (req: Request, res: Response) => {
    const { db } = await import("./db");
    const { orders, customers, coupons, products, shippingSettings } = await import("@shared/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const { getZoneForGovernorate, getShippingFee, getAvailableSpeeds, DEFAULT_SHIPPING_CONFIG } = await import("@shared/shipping");
    const settingRows = await db.select().from(shippingSettings);
    const config = settingRows.length > 0
      ? settingRows[0].config as typeof DEFAULT_SHIPPING_CONFIG
      : DEFAULT_SHIPPING_CONFIG;

    const parsed = orderDataSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid checkout data", errors: parsed.error.flatten() });
    }
    const data = parsed.data;

    if (data.deliveryMethod === "delivery" && (!data.governorate || !data.city || !data.street)) {
      return res.status(400).json({ message: "Address is required for delivery orders" });
    }

    if (data.deliveryMethod === "delivery") {
      const zone = getZoneForGovernorate(data.governorate!);
      const speeds = getAvailableSpeeds(config, zone);
      const selectedSpeed = speeds.find(s => s.speed === data.deliverySpeed);
      if (!selectedSpeed || !selectedSpeed.available) {
        return res.status(400).json({ message: `${data.deliverySpeed} delivery is not available for your area` });
      }
    }

    const productIds = data.items.map((i) => i.productId);
    const dbProducts = await db.select().from(products).where(inArray(products.id, productIds));
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const verifiedItems: Array<{ productId: string; nameEn: string; nameAr: string; price: number; quantity: number; category: string }> = [];
    for (const item of data.items) {
      const prod = productMap.get(item.productId);
      if (!prod || !prod.price || prod.status !== "active" || !prod.isForSale) {
        return res.status(400).json({ message: `Product "${prod?.nameEn || item.productId}" is not available for sale` });
      }
      const effectivePrice = (prod.discountPercent ?? 0) > 0
        ? Math.round(prod.price * (100 - prod.discountPercent!) / 100)
        : prod.price;
      verifiedItems.push({
        productId: prod.id,
        nameEn: prod.nameEn,
        nameAr: prod.nameAr,
        price: effectivePrice,
        quantity: item.quantity,
        category: prod.category,
      });
    }

    const subtotal = verifiedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const zone = data.deliveryMethod === "delivery" ? getZoneForGovernorate(data.governorate!) : "zone1";
    const shippingFee = getShippingFee(config, data.deliveryMethod, data.deliverySpeed, zone, subtotal);
    const tax = Math.round(subtotal * TAX_RATE);

    let discount = 0;
    let appliedCouponCode: string | null = null;
    if (data.couponCode) {
      const code = data.couponCode.trim().toUpperCase();
      const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code));
      if (coupon && coupon.active) {
        if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
          return res.status(400).json({ message: "Coupon has expired" });
        }
        if (coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit) {
          return res.status(400).json({ message: "Coupon usage limit reached" });
        }
        discount = coupon.discountType === "percentage"
          ? Math.round(subtotal * coupon.discountValue / 100)
          : coupon.discountValue;
        appliedCouponCode = coupon.code;
      }
    }

    const total = Math.max(0, subtotal + shippingFee + tax - discount);
    const trackingNumber = `API-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const customerName = `${data.firstName} ${data.lastName}`;

    const [order] = await db.insert(orders).values({
      trackingNumber,
      customerName,
      customerEmail: data.email,
      customerPhone: data.phone,
      firstName: data.firstName,
      lastName: data.lastName,
      governorate: data.deliveryMethod === "delivery" ? data.governorate! : "Pickup",
      city: data.deliveryMethod === "delivery" ? data.city! : "Store",
      street: data.deliveryMethod === "delivery" ? data.street! : "",
      building: data.building || null,
      apartment: data.apartment || null,
      paymentMethod: "card",
      deliveryMethod: data.deliveryMethod,
      deliverySpeed: data.deliverySpeed,
      shippingNotes: data.shippingNotes || null,
      items: verifiedItems,
      subtotal,
      shippingFee,
      tax,
      discount,
      couponCode: appliedCouponCode,
      total,
      status: "pending_payment",
    }).returning();

    const existingCustomers = await db.select().from(customers).where(eq(customers.email, data.email));
    if (existingCustomers.length === 0) {
      await db.insert(customers).values({ name: customerName, email: data.email, phone: data.phone });
    }

    const params = new URLSearchParams({
      "entityId": HYPERPAY_ENTITY_ID,
      "amount": formatAmountForHyperPay(total),
      "currency": "JOD",
      "paymentType": "DB",
      "merchantTransactionId": order.id,
      "customer.email": data.email,
      "customer.givenName": data.firstName,
      "customer.surname": data.lastName,
      "billing.street1": data.street || "N/A",
      "billing.city": data.city || "Amman",
      "billing.country": "JO",
      "shopperResultUrl": data.shopperResultUrl,
    });

    const hyperPayRes = await fetch(`${HYPERPAY_BASE_URL}/v1/checkouts`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${HYPERPAY_ACCESS_TOKEN}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!hyperPayRes.ok) {
      const errText = await hyperPayRes.text();
      console.error("HyperPay init error:", errText);
      await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
      return res.status(502).json({ message: "Payment gateway error. Please try again." });
    }

    const hyperPayData = await hyperPayRes.json() as { id?: string; result?: { code: string; description: string } };
    if (!hyperPayData.id) {
      console.error("HyperPay missing checkout id:", hyperPayData);
      await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
      return res.status(502).json({ message: "Payment gateway error: " + (hyperPayData.result?.description || "Unknown error") });
    }

    res.json({ checkoutId: hyperPayData.id, orderId: order.id });
  });

  app.get("/api/payment/hyperpay/status", async (req: Request, res: Response) => {
    const { db } = await import("./db");
    const { orders } = await import("@shared/schema");
    const { eq } = await import("drizzle-orm");

    const { orderId, resourcePath } = req.query as { orderId?: string; resourcePath?: string };
    if (!orderId || !resourcePath) {
      return res.status(400).json({ message: "Missing orderId or resourcePath" });
    }

    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    if (!order) return res.status(404).json({ message: "Order not found" });

    const statusUrl = `${HYPERPAY_BASE_URL}${resourcePath}?entityId=${HYPERPAY_ENTITY_ID}`;
    const statusRes = await fetch(statusUrl, {
      headers: { "Authorization": `Bearer ${HYPERPAY_ACCESS_TOKEN}` },
    });

    if (!statusRes.ok) {
      return res.status(502).json({ success: false, message: "Could not verify payment status" });
    }

    const statusData = await statusRes.json() as {
      result: { code: string; description: string };
      id: string;
    };

    const code = statusData.result?.code || "";
    const isSuccess = /^(000\.000\.|000\.100\.1|000\.200\.)/.test(code);

    if (isSuccess) {
      await db.update(orders).set({ status: "pending" }).where(eq(orders.id, orderId));
      return res.json({
        success: true,
        orderId,
        trackingNumber: order.trackingNumber,
        code,
      });
    } else {
      await db.update(orders).set({ status: "failed" }).where(eq(orders.id, orderId));
      return res.json({
        success: false,
        message: statusData.result?.description || "Payment was not successful",
        code,
      });
    }
  });
}
