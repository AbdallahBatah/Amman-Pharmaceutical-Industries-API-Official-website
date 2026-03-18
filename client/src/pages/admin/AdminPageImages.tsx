import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PageImage } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, Link as LinkIcon, Trash2, ImageUp, Loader2, Check } from "lucide-react";

const PAGE_LABELS: Record<string, string> = {
  home: "Home Page Hero",
  "home-about": "Home — About Section Image",
  about: "About Us",
  strategy: "Strategy",
  leadership: "Leadership Team",
  board: "Board of Directors",
  responsibility: "Corporate Responsibility",
  journey: "Our Journey",
  facilities: "Facilities",
  quality: "Quality Assurance",
  markets: "Global Markets",
  cmo: "CMO Services",
  "business-dev": "Business Development",
  partnerships: "Partnerships",
  news: "News & Updates",
  products: "Products",
  contact: "Contact Us",
  careers: "Careers",
  safety: "Pharmacovigilance",
};

function PageImageCard({ page }: { page: PageImage }) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/page-images"] });
    queryClient.invalidateQueries({ queryKey: ["/api/page-images"] });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append("image", file);
      const res = await fetch(`/api/admin/page-images/${page.pageKey}/upload`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Upload failed");
      invalidate();
      toast({ title: "Image updated", description: `${PAGE_LABELS[page.pageKey] ?? page.pageKey} hero image updated.` });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleUrlImport() {
    if (!urlInput.trim()) return;
    setUploading(true);
    try {
      const res = await fetch(`/api/admin/page-images/${page.pageKey}/import-url`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Import failed");
      setUrlInput("");
      invalidate();
      toast({ title: "Image imported", description: `${PAGE_LABELS[page.pageKey] ?? page.pageKey} hero image imported and stored.` });
    } catch (err: any) {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    setUploading(true);
    try {
      const res = await fetch(`/api/admin/page-images/${page.pageKey}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Remove failed");
      invalidate();
      toast({ title: "Image removed", description: "Page will use default gradient background." });
    } catch (err: any) {
      toast({ title: "Remove failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  const label = PAGE_LABELS[page.pageKey] ?? page.pageKey;
  const hasImage = !!page.imagePath;

  return (
    <Card className="overflow-hidden" data-testid={`card-page-image-${page.pageKey}`}>
      <div className="relative h-36 bg-gradient-to-br from-[hsl(348,70%,15%)] via-[hsl(348,70%,22%)] to-[hsl(348,50%,28%)] flex items-center justify-center overflow-hidden">
        {hasImage ? (
          <>
            <img src={page.imagePath!} alt={label} className="w-full h-full object-cover" data-testid={`img-page-hero-${page.pageKey}`} />
            <div className="absolute inset-0 bg-black/30" />
          </>
        ) : (
          <ImageUp className="h-8 w-8 text-white/30" />
        )}
        <div className="absolute top-2 right-2">
          {hasImage
            ? <Badge className="bg-green-600 text-white text-[10px] gap-1"><Check className="h-2.5 w-2.5" />Has Image</Badge>
            : <Badge variant="secondary" className="text-[10px]">Default Gradient</Badge>
          }
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/70">
          <p className="text-white text-xs font-semibold">{label}</p>
          <p className="text-white/50 text-[10px]">/{page.pageKey}</p>
        </div>
      </div>

      <CardContent className="p-3 space-y-3">
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} data-testid={`input-file-${page.pageKey}`} />

        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" className="flex-1 text-xs" onClick={() => fileInputRef.current?.click()} disabled={uploading} data-testid={`button-upload-${page.pageKey}`}>
            {uploading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Upload className="h-3 w-3 mr-1" />}
            Upload
          </Button>
          {hasImage && (
            <Button type="button" size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10 px-2" onClick={handleRemove} disabled={uploading} data-testid={`button-remove-${page.pageKey}`} title="Remove image">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <div className="flex gap-1.5">
          <Input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleUrlImport()} placeholder="https://example.com/image.jpg" className="text-[11px] h-7 flex-1" data-testid={`input-url-${page.pageKey}`} />
          <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={handleUrlImport} disabled={uploading || !urlInput.trim()} data-testid={`button-import-url-${page.pageKey}`}>
            {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <LinkIcon className="h-3 w-3" />}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminPageImages() {
  const { data: pages = [], isLoading } = useQuery<PageImage[]>({
    queryKey: ["/api/admin/page-images"],
  });

  const withImages = pages.filter((p) => p.imagePath).length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-images-title">Page Hero Images</h1>
          <p className="text-muted-foreground text-sm mt-1">Upload or import background images for each page's hero banner. Pages without an image use the default gradient.</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">{withImages}</p>
          <p className="text-xs text-muted-foreground">of {pages.length} pages have images</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-64 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" data-testid="grid-page-images">
          {pages.map((page) => (
            <PageImageCard key={page.pageKey} page={page} />
          ))}
        </div>
      )}

      <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground space-y-1">
        <p className="font-medium text-foreground">How it works</p>
        <p>Upload a high-resolution image (recommended: 1920×600px or wider) or paste a URL to import it. The image will be stored on the server and displayed as the hero background for that page, with a dark overlay to keep text readable.</p>
        <p>Removing an image reverts the page to the default maroon gradient.</p>
      </div>
    </div>
  );
}
