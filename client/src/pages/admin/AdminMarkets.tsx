import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Globe, Search, Pencil, Eye, EyeOff } from "lucide-react";
import type { Market } from "@shared/schema";

const REGION_LABELS: Record<string, string> = {
  "Middle East & Gulf": "Middle East & Gulf",
  "Africa": "Africa",
  "Central Asia & Caucasus": "Central Asia & Caucasus",
  "Others": "Others",
};

const REGION_COLORS: Record<string, string> = {
  "Middle East & Gulf":       "bg-blue-100 text-blue-700",
  "Africa":                   "bg-green-100 text-green-700",
  "Central Asia & Caucasus":  "bg-purple-100 text-purple-700",
  "Others":                   "bg-gray-100 text-gray-700",
};

interface EditState {
  market: Market;
  officeDetailsEn: string;
  officeDetailsAr: string;
  contactInfo: string;
}

export default function AdminMarkets() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState | null>(null);

  const { data: markets = [], isLoading } = useQuery<Market[]>({
    queryKey: ["/api/admin/markets"],
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/markets/${id}/toggle`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/markets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/markets"] });
      toast({ title: "Market updated", description: "Active status toggled." });
    },
    onError: () => toast({ title: "Error", description: "Failed to toggle market.", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Market> }) =>
      apiRequest("PUT", `/api/admin/markets/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/markets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/markets"] });
      toast({ title: "Market updated", description: "Details saved successfully." });
      setEditState(null);
    },
    onError: () => toast({ title: "Error", description: "Failed to save changes.", variant: "destructive" }),
  });

  const regions = [...new Set(markets.map(m => m.region))].sort();

  const filtered = markets.filter(m => {
    const q = search.toLowerCase();
    const matchSearch = !q || m.nameEn.toLowerCase().includes(q) || m.nameAr.includes(q) || m.isoCode.toLowerCase().includes(q);
    const matchRegion = !regionFilter || m.region === regionFilter;
    return matchSearch && matchRegion;
  });

  const activeCount = markets.filter(m => m.isActive).length;

  const openEdit = (market: Market) => {
    setEditState({
      market,
      officeDetailsEn: market.officeDetailsEn ?? "",
      officeDetailsAr: market.officeDetailsAr ?? "",
      contactInfo: market.contactInfo ?? "",
    });
  };

  const saveEdit = () => {
    if (!editState) return;
    updateMutation.mutate({
      id: editState.market.id,
      data: {
        officeDetailsEn: editState.officeDetailsEn || null as any,
        officeDetailsAr: editState.officeDetailsAr || null as any,
        contactInfo: editState.contactInfo || null as any,
      },
    });
  };

  return (
    <div className="space-y-6" data-testid="admin-markets">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Globe className="w-6 h-6 text-primary" />
            Markets Manager
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Toggle country visibility on the public map and edit distributor details.
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">{activeCount}</p>
          <p className="text-xs text-muted-foreground">Active markets</p>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {regions.map(r => {
          const total = markets.filter(m => m.region === r).length;
          const active = markets.filter(m => m.region === r && m.isActive).length;
          return (
            <button
              key={r}
              onClick={() => setRegionFilter(regionFilter === r ? null : r)}
              className={`rounded-lg border p-3 text-start transition-colors ${
                regionFilter === r ? "border-primary bg-primary/5" : "border-gray-200 bg-white hover:border-primary/40"
              }`}
              data-testid={`region-filter-${r.replace(/[\s&]+/g, "-").toLowerCase()}`}
            >
              <p className="text-xs font-medium text-muted-foreground truncate">{r}</p>
              <p className="text-lg font-bold text-foreground">
                {active}<span className="text-xs text-muted-foreground font-normal">/{total}</span>
              </p>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="ps-9"
          placeholder="Search by name or ISO code…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          data-testid="input-markets-search"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b">
              <tr>
                <th className="text-start px-4 py-3 font-medium text-muted-foreground">Country</th>
                <th className="text-start px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Arabic Name</th>
                <th className="text-start px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Region</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Active</th>
                <th className="text-start px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Details</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((market) => (
                <tr
                  key={market.id}
                  className="bg-white hover:bg-muted/20 transition-colors"
                  data-testid={`market-row-${market.isoCode}`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl leading-none">{market.flag}</span>
                      <div>
                        <p className="font-medium text-foreground">{market.nameEn}</p>
                        <p className="text-xs text-muted-foreground">{market.isoCode}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="text-foreground/80" dir="rtl">{market.nameAr}</span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <Badge className={`text-xs font-normal ${REGION_COLORS[market.region] ?? "bg-gray-100 text-gray-700"}`}>
                      {market.region}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Switch
                      checked={market.isActive}
                      onCheckedChange={() => toggleMutation.mutate(market.id)}
                      disabled={toggleMutation.isPending}
                      data-testid={`toggle-market-${market.isoCode}`}
                    />
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell max-w-xs">
                    {market.officeDetailsEn ? (
                      <p className="text-xs text-muted-foreground truncate">{market.officeDetailsEn}</p>
                    ) : (
                      <span className="text-xs text-muted-foreground/50 italic">No details</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(market)}
                      data-testid={`btn-edit-market-${market.isoCode}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    No markets found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editState} onOpenChange={(open) => !open && setEditState(null)}>
        <DialogContent className="max-w-lg" aria-describedby={undefined} data-testid="dialog-edit-market">
          {editState && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <span className="text-3xl">{editState.market.flag}</span>
                  <div>
                    <span>{editState.market.nameEn}</span>
                    <span className="text-sm text-muted-foreground ms-2">({editState.market.isoCode})</span>
                  </div>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-5 py-2">
                <div className="flex items-center gap-3">
                  <Switch
                    id="active-toggle"
                    checked={editState.market.isActive}
                    onCheckedChange={() => toggleMutation.mutate(editState.market.id)}
                  />
                  <Label htmlFor="active-toggle" className="flex items-center gap-1.5 cursor-pointer">
                    {editState.market.isActive ? (
                      <><Eye className="w-4 h-4 text-green-600" /> Visible on public map</>
                    ) : (
                      <><EyeOff className="w-4 h-4 text-muted-foreground" /> Hidden from public map</>
                    )}
                  </Label>
                </div>

                <div className="space-y-1.5">
                  <Label>Office / Distributor Details (English)</Label>
                  <Textarea
                    rows={3}
                    value={editState.officeDetailsEn}
                    onChange={e => setEditState(s => s ? { ...s, officeDetailsEn: e.target.value } : null)}
                    placeholder="e.g. Distributed by XYZ Pharma, Amman Jordan — covering entire territory"
                    data-testid="input-office-en"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Office / Distributor Details (Arabic)</Label>
                  <Textarea
                    rows={3}
                    dir="rtl"
                    value={editState.officeDetailsAr}
                    onChange={e => setEditState(s => s ? { ...s, officeDetailsAr: e.target.value } : null)}
                    placeholder="التفاصيل باللغة العربية..."
                    data-testid="input-office-ar"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Contact Info (shown in tooltip)</Label>
                  <Input
                    value={editState.contactInfo}
                    onChange={e => setEditState(s => s ? { ...s, contactInfo: e.target.value } : null)}
                    placeholder="e.g. Tel: +962 6 xxx xxxx · info@distributor.com"
                    data-testid="input-contact-info"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setEditState(null)}>Cancel</Button>
                <Button
                  onClick={saveEdit}
                  disabled={updateMutation.isPending}
                  data-testid="btn-save-market"
                >
                  {updateMutation.isPending ? "Saving…" : "Save Changes"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
