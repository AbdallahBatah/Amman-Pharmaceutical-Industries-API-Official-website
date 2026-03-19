export const SHIPPING_ZONES = {
  zone1: "Amman",
  zone2: "Rest of Jordan",
} as const;

export type ShippingZone = keyof typeof SHIPPING_ZONES;

export const DELIVERY_SPEEDS = ["standard", "fast", "express"] as const;
export type DeliverySpeed = typeof DELIVERY_SPEEDS[number];

export const DELIVERY_METHODS = ["delivery", "pickup"] as const;
export type DeliveryMethod = typeof DELIVERY_METHODS[number];

export const GOVERNORATE_ZONES: Record<string, ShippingZone> = {
  Amman: "zone1",
  Zarqa: "zone2",
  Irbid: "zone2",
  Balqa: "zone2",
  Madaba: "zone2",
  Mafraq: "zone2",
  Jerash: "zone2",
  Ajloun: "zone2",
  Karak: "zone2",
  Tafilah: "zone2",
  "Ma'an": "zone2",
  Aqaba: "zone2",
};

export interface ShippingMethodConfig {
  enabled: boolean;
  label: string;
  labelAr: string;
  description: string;
  descriptionAr: string;
}

export interface ZonePricing {
  standard: number;
  fast: number;
  express: number;
}

export interface ShippingConfig {
  methods: {
    standard: ShippingMethodConfig;
    fast: ShippingMethodConfig;
    express: ShippingMethodConfig;
    pickup: ShippingMethodConfig;
  };
  zonePricing: {
    zone1: ZonePricing;
    zone2: ZonePricing;
  };
  freeShipping: {
    enabled: boolean;
    threshold: number;
  };
  expressBlackout: {
    enabled: boolean;
    startHour: number;
    endHour: number;
  };
  pickupLocation: {
    nameEn: string;
    nameAr: string;
    addressEn: string;
    addressAr: string;
  };
  estimatedDelivery: {
    standard: { zone1: string; zone1Ar: string; zone2: string; zone2Ar: string };
    fast: { zone1: string; zone1Ar: string; zone2: string; zone2Ar: string };
    express: { zone1: string; zone1Ar: string; zone2: string; zone2Ar: string };
  };
}

export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  methods: {
    standard: {
      enabled: true,
      label: "Standard Delivery",
      labelAr: "توصيل عادي",
      description: "Delivered within 24-48 hours",
      descriptionAr: "يصل خلال 24-48 ساعة",
    },
    fast: {
      enabled: true,
      label: "Fast Delivery",
      labelAr: "توصيل سريع",
      description: "Delivered within 24 hours",
      descriptionAr: "يصل خلال 24 ساعة",
    },
    express: {
      enabled: true,
      label: "Express Delivery",
      labelAr: "توصيل فوري",
      description: "Delivered within 4 hours",
      descriptionAr: "يصل خلال 4 ساعات",
    },
    pickup: {
      enabled: true,
      label: "Company Pickup",
      labelAr: "استلام من الشركة",
      description: "Pick up from Amman Pharma — Free",
      descriptionAr: "استلام من شركة عمّان للصناعات الدوائية — مجاناً",
    },
  },
  zonePricing: {
    zone1: { standard: 100, fast: 200, express: 300 },
    zone2: { standard: 200, fast: 0, express: 0 },
  },
  freeShipping: {
    enabled: true,
    threshold: 3000,
  },
  expressBlackout: {
    enabled: true,
    startHour: 22,
    endHour: 8,
  },
  pickupLocation: {
    nameEn: "Amman Pharmaceutical Industries",
    nameAr: "شركة عمّان للصناعات الدوائية",
    addressEn: "Amman Pharmaceutical Industries, Amman, Jordan",
    addressAr: "شركة عمّان للصناعات الدوائية، عمّان، الأردن",
  },
  estimatedDelivery: {
    standard: {
      zone1: "24-48 hours",
      zone1Ar: "24-48 ساعة",
      zone2: "48-72 hours",
      zone2Ar: "48-72 ساعة",
    },
    fast: {
      zone1: "Within 24 hours",
      zone1Ar: "خلال 24 ساعة",
      zone2: "Not available",
      zone2Ar: "غير متوفر",
    },
    express: {
      zone1: "Within 4 hours",
      zone1Ar: "خلال 4 ساعات",
      zone2: "Not available",
      zone2Ar: "غير متوفر",
    },
  },
};

export function getZoneForGovernorate(governorate: string): ShippingZone {
  return GOVERNORATE_ZONES[governorate] || "zone2";
}

export function isExpressAvailable(zone: ShippingZone): boolean {
  return zone === "zone1";
}

export function isFastAvailable(zone: ShippingZone): boolean {
  return zone === "zone1";
}

export function isInBlackoutWindow(config: ShippingConfig): boolean {
  if (!config.expressBlackout.enabled) return false;
  const now = new Date();
  const hour = now.getHours();
  const { startHour, endHour } = config.expressBlackout;
  if (startHour > endHour) {
    return hour >= startHour || hour < endHour;
  }
  return hour >= startHour && hour < endHour;
}

export function getShippingFee(
  config: ShippingConfig,
  method: DeliveryMethod,
  speed: DeliverySpeed,
  zone: ShippingZone,
  subtotal: number
): number {
  if (method === "pickup") return 0;
  if (config.freeShipping.enabled && subtotal >= config.freeShipping.threshold) return 0;
  return config.zonePricing[zone][speed] || 0;
}

export function getAvailableSpeeds(
  config: ShippingConfig,
  zone: ShippingZone
): { speed: DeliverySpeed; available: boolean; reason?: string; reasonAr?: string }[] {
  const result: { speed: DeliverySpeed; available: boolean; reason?: string; reasonAr?: string }[] = [];

  if (config.methods.standard.enabled) {
    result.push({ speed: "standard", available: true });
  }

  if (config.methods.fast.enabled) {
    if (!isFastAvailable(zone)) {
      result.push({
        speed: "fast",
        available: false,
        reason: "Fast delivery is currently only available in Amman",
        reasonAr: "التوصيل السريع متوفر حالياً في عمّان فقط",
      });
    } else {
      result.push({ speed: "fast", available: true });
    }
  }

  if (config.methods.express.enabled) {
    if (!isExpressAvailable(zone)) {
      result.push({
        speed: "express",
        available: false,
        reason: "Express delivery is currently only available in Amman",
        reasonAr: "التوصيل الفوري متوفر حالياً في عمّان فقط",
      });
    } else if (isInBlackoutWindow(config)) {
      result.push({
        speed: "express",
        available: false,
        reason: `Express delivery is available from ${config.expressBlackout.endHour}:00 to ${config.expressBlackout.startHour}:00`,
        reasonAr: `التوصيل الفوري متوفر من ${config.expressBlackout.endHour}:00 إلى ${config.expressBlackout.startHour}:00`,
      });
    } else {
      result.push({ speed: "express", available: true });
    }
  }

  return result;
}

export function getEstimatedDeliveryDate(speed: DeliverySpeed, zone: ShippingZone): Date {
  const now = new Date();
  switch (speed) {
    case "express":
      return new Date(now.getTime() + 4 * 60 * 60 * 1000);
    case "fast":
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case "standard":
      if (zone === "zone1") {
        return new Date(now.getTime() + 48 * 60 * 60 * 1000);
      }
      return new Date(now.getTime() + 72 * 60 * 60 * 1000);
  }
}

export function formatDeliveryEstimate(speed: DeliverySpeed, zone: ShippingZone, lang: "en" | "ar"): string {
  const date = getEstimatedDeliveryDate(speed, zone);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const isTomorrow = date.toDateString() === new Date(now.getTime() + 86400000).toDateString();

  const timeStr = date.toLocaleTimeString(lang === "ar" ? "ar-JO" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const dateStr = date.toLocaleDateString(lang === "ar" ? "ar-JO" : "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (speed === "express" && isToday) {
    return lang === "ar" ? `اليوم بحلول ${timeStr}` : `Today by ${timeStr}`;
  }
  if (isTomorrow) {
    return lang === "ar" ? `غداً بحلول ${timeStr}` : `Tomorrow by ${timeStr}`;
  }
  return lang === "ar" ? `${dateStr} بحلول ${timeStr}` : `By ${timeStr}, ${dateStr}`;
}
