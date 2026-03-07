import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save } from "lucide-react";

const STORAGE_KEY = "admin_site_settings";

const defaultSettings = {
  siteName: "",
  email: "",
  phone: "",
  address: "",
};

type SiteSettings = typeof defaultSettings;

function loadSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {}
  return { ...defaultSettings };
}

export default function AdminSettings() {
  const { toast } = useToast();
  const [form, setForm] = useState<SiteSettings>(defaultSettings);

  useEffect(() => {
    setForm(loadSettings());
  }, []);

  function handleSave() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    toast({ title: "Settings saved successfully" });
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold" data-testid="text-admin-settings-title">Site Settings</h1>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="siteName">Site Name</Label>
            <Input
              id="siteName"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              data-testid="input-settings-site-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Contact Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              data-testid="input-settings-email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              data-testid="input-settings-phone"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              data-testid="input-settings-address"
            />
          </div>
          <div className="pt-2">
            <Button onClick={handleSave} data-testid="button-save-settings">
              <Save className="mr-2 h-4 w-4" />
              Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
