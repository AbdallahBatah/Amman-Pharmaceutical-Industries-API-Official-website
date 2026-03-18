import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Certification } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Upload, Link as LinkIcon, Trash2, Plus, Pencil, Loader2, Award, X, ImageUp, ChevronUp, ChevronDown } from "lucide-react";

function invalidateCerts() {
  queryClient.invalidateQueries({ queryKey: ["/api/admin/certifications"] });
  queryClient.invalidateQueries({ queryKey: ["/api/certifications"] });
}

function CertCard({ cert, onEdit }: { cert: Certification; onEdit: (c: Certification) => void }) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await fetch(`/api/admin/certifications/${cert.id}/upload-logo`, { method: "POST", body: fd });
      if (!res.ok) throw new Error((await res.json()).message);
      invalidateCerts();
      toast({ title: "Logo uploaded" });
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleUrlImport() {
    if (!urlInput.trim()) return;
    setUploading(true);
    try {
      const res = await fetch(`/api/admin/certifications/${cert.id}/import-logo-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      if (!res.ok) throw new Error((await res.json()).message);
      setUrlInput("");
      setShowUrlInput(false);
      invalidateCerts();
      toast({ title: "Logo imported" });
    } catch (e: any) {
      toast({ title: "Import failed", description: e.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  const removeLogo = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/admin/certifications/${cert.id}/logo`),
    onSuccess: () => { invalidateCerts(); toast({ title: "Logo removed" }); },
  });

  const toggleActive = useMutation({
    mutationFn: (isActive: boolean) => apiRequest("PATCH", `/api/admin/certifications/${cert.id}`, { isActive }),
    onSuccess: () => invalidateCerts(),
  });

  const moveCert = useMutation({
    mutationFn: (sortOrder: number) => apiRequest("PATCH", `/api/admin/certifications/${cert.id}`, { sortOrder }),
    onSuccess: () => invalidateCerts(),
  });

  return (
    <Card className="overflow-hidden" data-testid={`card-cert-${cert.id}`}>
      <div className="flex items-center gap-4 p-4">
        <div className="w-20 h-20 rounded-lg bg-muted border flex items-center justify-center shrink-0 overflow-hidden">
          {cert.logoPath ? (
            <img
              src={cert.logoPath}
              alt={cert.name}
              className="w-full h-full object-contain p-1"
              data-testid={`img-cert-logo-${cert.id}`}
            />
          ) : (
            <Award className="w-8 h-8 text-muted-foreground/40" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold truncate" data-testid={`text-cert-name-${cert.id}`}>{cert.name}</span>
            <Badge variant={cert.isActive ? "default" : "secondary"} className="text-xs">
              {cert.isActive ? "Active" : "Hidden"}
            </Badge>
          </div>
          <div className="text-xs text-muted-foreground mb-3">Order: {cert.sortOrder}</div>

          <div className="flex flex-wrap gap-2">
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
            <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs" onClick={() => fileInputRef.current?.click()} disabled={uploading} data-testid={`button-upload-cert-${cert.id}`}>
              {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
              Upload
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs" onClick={() => setShowUrlInput(!showUrlInput)} data-testid={`button-url-cert-${cert.id}`}>
              <LinkIcon className="w-3 h-3" />
              URL
            </Button>
            {cert.logoPath && (
              <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs text-destructive hover:text-destructive" onClick={() => removeLogo.mutate()} disabled={removeLogo.isPending} data-testid={`button-remove-logo-${cert.id}`}>
                <Trash2 className="w-3 h-3" />
                Remove Logo
              </Button>
            )}
            <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs" onClick={() => onEdit(cert)} data-testid={`button-edit-cert-${cert.id}`}>
              <Pencil className="w-3 h-3" />
              Edit
            </Button>
          </div>

          {showUrlInput && (
            <div className="flex gap-2 mt-2">
              <Input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="h-7 text-xs"
                data-testid={`input-url-cert-${cert.id}`}
                onKeyDown={(e) => e.key === "Enter" && handleUrlImport()}
              />
              <Button size="sm" className="h-7 text-xs" onClick={handleUrlImport} disabled={uploading} data-testid={`button-import-url-cert-${cert.id}`}>
                {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Import"}
              </Button>
              <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setShowUrlInput(false)}>
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0">
          <Switch
            checked={cert.isActive}
            onCheckedChange={(v) => toggleActive.mutate(v)}
            data-testid={`switch-active-cert-${cert.id}`}
          />
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveCert.mutate(cert.sortOrder - 1)} data-testid={`button-up-cert-${cert.id}`}>
              <ChevronUp className="w-3 h-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveCert.mutate(cert.sortOrder + 1)} data-testid={`button-down-cert-${cert.id}`}>
              <ChevronDown className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function AdminCertifications() {
  const { toast } = useToast();
  const [editingCert, setEditingCert] = useState<Certification | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [editName, setEditName] = useState("");
  const [editOrder, setEditOrder] = useState(0);

  const { data: certs = [], isLoading } = useQuery<Certification[]>({
    queryKey: ["/api/admin/certifications"],
  });

  const addCert = useMutation({
    mutationFn: (name: string) => apiRequest("POST", "/api/admin/certifications", { name, isActive: true, sortOrder: certs.length }),
    onSuccess: () => {
      invalidateCerts();
      setNewName("");
      setShowAdd(false);
      toast({ title: "Certification added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateCert = useMutation({
    mutationFn: (data: { name: string; sortOrder: number }) =>
      apiRequest("PATCH", `/api/admin/certifications/${editingCert!.id}`, data),
    onSuccess: () => {
      invalidateCerts();
      setEditingCert(null);
      toast({ title: "Updated" });
    },
  });

  const deleteCert = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/certifications/${id}`),
    onSuccess: () => { invalidateCerts(); toast({ title: "Deleted" }); },
  });

  function openEdit(cert: Certification) {
    setEditingCert(cert);
    setEditName(cert.name);
    setEditOrder(cert.sortOrder);
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Quality Certifications</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage certification logos displayed on the website</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2" data-testid="button-add-cert">
          <Plus className="w-4 h-4" />
          Add Certification
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid gap-3">
          {certs.map((cert) => (
            <CertCard key={cert.id} cert={cert} onEdit={openEdit} />
          ))}
          {certs.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Award className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No certifications yet. Add one to get started.</p>
            </div>
          )}
        </div>
      )}

      {/* Add dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Certification</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Name</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. ISO 9001, WHO-GMP, CE Mark"
                className="mt-1"
                data-testid="input-new-cert-name"
                onKeyDown={(e) => e.key === "Enter" && newName.trim() && addCert.mutate(newName)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={() => addCert.mutate(newName)} disabled={!newName.trim() || addCert.isPending} data-testid="button-save-new-cert">
              {addCert.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editingCert} onOpenChange={(o) => !o && setEditingCert(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Certification</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1" data-testid="input-edit-cert-name" />
            </div>
            <div>
              <Label>Sort Order</Label>
              <Input type="number" value={editOrder} onChange={(e) => setEditOrder(Number(e.target.value))} className="mt-1" data-testid="input-edit-cert-order" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="destructive" className="mr-auto gap-1.5" onClick={() => { deleteCert.mutate(editingCert!.id); setEditingCert(null); }} disabled={deleteCert.isPending} data-testid="button-delete-cert">
              <Trash2 className="w-4 h-4" /> Delete
            </Button>
            <Button variant="outline" onClick={() => setEditingCert(null)}>Cancel</Button>
            <Button onClick={() => updateCert.mutate({ name: editName, sortOrder: editOrder })} disabled={updateCert.isPending} data-testid="button-save-edit-cert">
              {updateCert.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
