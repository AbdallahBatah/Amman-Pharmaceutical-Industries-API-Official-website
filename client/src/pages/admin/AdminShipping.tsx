import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getQueryFn, apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Truck,
  Zap,
  Clock,
  MapPin,
  Save,
  Loader2,
  Package,
  Gift,
  Store,
} from "lucide-react";
import type { ShippingConfig } from "@shared/shipping";
import { GOVERNORATE_ZONES, SHIPPING_ZONES } from "@shared/shipping";

function formatPrice(cents: number) {
  return (cents / 100).toFixed(2);
}

function parsePriceInput(val: string): number {
  const num = parseFloat(val);
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

export default function AdminShipping() {
  const { toast } = useToast();
  const { data: config, isLoading } = useQuery<ShippingConfig>({
    queryKey: ["/api/admin/shipping"],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const [localConfig, setLocalConfig] = useState<ShippingConfig | null>(null);

  useEffect(() => {
    if (config && !localConfig) {
      setLocalConfig(JSON.parse(JSON.stringify(config)));
    }
  }, [config, localConfig]);

  const saveMutation = useMutation({
    mutationFn: () => apiRequest("PUT", "/api/admin/shipping", localConfig),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shipping"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shipping/config"] });
      toast({ title: "Shipping settings saved" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading || !localConfig) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const c = localConfig;

  const updateMethod = (method: keyof typeof c.methods, field: string, value: any) => {
    setLocalConfig({
      ...c,
      methods: {
        ...c.methods,
        [method]: { ...c.methods[method], [field]: value },
      },
    });
  };

  const updateZonePrice = (zone: "zone1" | "zone2", speed: "standard" | "fast" | "express", value: number) => {
    setLocalConfig({
      ...c,
      zonePricing: {
        ...c.zonePricing,
        [zone]: { ...c.zonePricing[zone], [speed]: value },
      },
    });
  };

  const zone1Govs = Object.entries(GOVERNORATE_ZONES).filter(([, z]) => z === "zone1").map(([g]) => g);
  const zone2Govs = Object.entries(GOVERNORATE_ZONES).filter(([, z]) => z === "zone2").map(([g]) => g);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-shipping-title">Shipping Management</h1>
          <p className="text-muted-foreground text-sm">Configure delivery zones, pricing, and methods</p>
        </div>
        <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} data-testid="button-save-shipping">
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 me-2 animate-spin" /> : <Save className="h-4 w-4 me-2" />}
          Save Settings
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="p-6" data-testid="card-shipping-methods">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Truck className="h-5 w-5" /> Delivery Methods
          </h2>
          <div className="space-y-4">
            {(["standard", "fast", "express", "pickup"] as const).map((method) => {
              const m = c.methods[method];
              const icons = { standard: Truck, fast: Zap, express: Clock, pickup: Store };
              const Icon = icons[method];
              return (
                <div key={method} className="flex items-start justify-between p-3 rounded-lg border" data-testid={`method-${method}`}>
                  <div className="flex items-start gap-3">
                    <Icon className="h-5 w-5 mt-0.5 text-primary" />
                    <div>
                      <p className="font-medium text-sm">{m.label}</p>
                      <p className="text-xs text-muted-foreground">{m.description}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 opacity-70">{m.labelAr} — {m.descriptionAr}</p>
                    </div>
                  </div>
                  <Switch
                    checked={m.enabled}
                    onCheckedChange={(v) => updateMethod(method, "enabled", v)}
                    data-testid={`toggle-method-${method}`}
                  />
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-6" data-testid="card-zone-pricing">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <MapPin className="h-5 w-5" /> Zone Pricing (JOD)
          </h2>

          <div className="space-y-6">
            {(["zone1", "zone2"] as const).map((zone) => (
              <div key={zone}>
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <Badge variant={zone === "zone1" ? "default" : "secondary"}>{SHIPPING_ZONES[zone]}</Badge>
                  {zone === "zone1" ? "Zone 1" : "Zone 2"}
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  {(["standard", "fast", "express"] as const).map((speed) => {
                    const isDisabled = zone === "zone2" && (speed === "fast" || speed === "express");
                    return (
                      <div key={speed}>
                        <Label className="text-xs capitalize">{speed}</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formatPrice(c.zonePricing[zone][speed])}
                          onChange={(e) => updateZonePrice(zone, speed, parsePriceInput(e.target.value))}
                          disabled={isDisabled}
                          className={isDisabled ? "opacity-50" : ""}
                          data-testid={`input-price-${zone}-${speed}`}
                        />
                        {isDisabled && <p className="text-xs text-muted-foreground mt-1">Not available</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6" data-testid="card-free-shipping">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Gift className="h-5 w-5" /> Free Shipping
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Enable Free Shipping Threshold</p>
                <p className="text-xs text-muted-foreground">Orders above this amount qualify for free shipping</p>
              </div>
              <Switch
                checked={c.freeShipping.enabled}
                onCheckedChange={(v) => setLocalConfig({ ...c, freeShipping: { ...c.freeShipping, enabled: v } })}
                data-testid="toggle-free-shipping"
              />
            </div>
            {c.freeShipping.enabled && (
              <div>
                <Label className="text-sm">Threshold Amount (JOD)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formatPrice(c.freeShipping.threshold)}
                  onChange={(e) => setLocalConfig({ ...c, freeShipping: { ...c.freeShipping, threshold: parsePriceInput(e.target.value) } })}
                  data-testid="input-free-threshold"
                />
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6" data-testid="card-express-blackout">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5" /> Express Blackout Hours
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Enable Blackout Window</p>
                <p className="text-xs text-muted-foreground">Disable express delivery during specific hours</p>
              </div>
              <Switch
                checked={c.expressBlackout.enabled}
                onCheckedChange={(v) => setLocalConfig({ ...c, expressBlackout: { ...c.expressBlackout, enabled: v } })}
                data-testid="toggle-blackout"
              />
            </div>
            {c.expressBlackout.enabled && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm">Start Hour (24h)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="23"
                    value={c.expressBlackout.startHour}
                    onChange={(e) => setLocalConfig({ ...c, expressBlackout: { ...c.expressBlackout, startHour: parseInt(e.target.value) || 0 } })}
                    data-testid="input-blackout-start"
                  />
                </div>
                <div>
                  <Label className="text-sm">End Hour (24h)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="23"
                    value={c.expressBlackout.endHour}
                    onChange={(e) => setLocalConfig({ ...c, expressBlackout: { ...c.expressBlackout, endHour: parseInt(e.target.value) || 0 } })}
                    data-testid="input-blackout-end"
                  />
                </div>
                <p className="col-span-2 text-xs text-muted-foreground">
                  Express delivery disabled from {c.expressBlackout.startHour}:00 to {c.expressBlackout.endHour}:00
                </p>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6" data-testid="card-pickup-location">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Store className="h-5 w-5" /> Pickup Location
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm">Name (EN)</Label>
              <Input
                value={c.pickupLocation.nameEn}
                onChange={(e) => setLocalConfig({ ...c, pickupLocation: { ...c.pickupLocation, nameEn: e.target.value } })}
                data-testid="input-pickup-name-en"
              />
            </div>
            <div>
              <Label className="text-sm">Name (AR)</Label>
              <Input
                value={c.pickupLocation.nameAr}
                onChange={(e) => setLocalConfig({ ...c, pickupLocation: { ...c.pickupLocation, nameAr: e.target.value } })}
                dir="rtl"
                data-testid="input-pickup-name-ar"
              />
            </div>
            <div>
              <Label className="text-sm">Address (EN)</Label>
              <Input
                value={c.pickupLocation.addressEn}
                onChange={(e) => setLocalConfig({ ...c, pickupLocation: { ...c.pickupLocation, addressEn: e.target.value } })}
                data-testid="input-pickup-addr-en"
              />
            </div>
            <div>
              <Label className="text-sm">Address (AR)</Label>
              <Input
                value={c.pickupLocation.addressAr}
                onChange={(e) => setLocalConfig({ ...c, pickupLocation: { ...c.pickupLocation, addressAr: e.target.value } })}
                dir="rtl"
                data-testid="input-pickup-addr-ar"
              />
            </div>
          </div>
        </Card>

        <Card className="p-6" data-testid="card-zone-mapping">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <MapPin className="h-5 w-5" /> Zone Mapping
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                <Badge>Zone 1</Badge> {SHIPPING_ZONES.zone1}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {zone1Govs.map((g) => (
                  <Badge key={g} variant="outline" className="text-xs">{g}</Badge>
                ))}
              </div>
            </div>
            <Separator />
            <div>
              <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                <Badge variant="secondary">Zone 2</Badge> {SHIPPING_ZONES.zone2}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {zone2Govs.map((g) => (
                  <Badge key={g} variant="outline" className="text-xs">{g}</Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
