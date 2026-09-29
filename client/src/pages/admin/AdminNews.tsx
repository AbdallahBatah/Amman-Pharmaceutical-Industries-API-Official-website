import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { NewsArticle } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Sparkles, RotateCcw, Eye, Globe, CheckCircle2, Upload, X, ImageIcon } from "lucide-react";

type FormData = {
  titleEn: string;
  titleAr: string;
  slugEn: string;
  slugAr: string;
  summaryEn: string;
  summaryAr: string;
  contentEn: string;
  contentAr: string;
  image: string;
  publishedAt: string;
  isArManuallyEdited: boolean;
};

const emptyForm: FormData = {
  titleEn: "",
  titleAr: "",
  slugEn: "",
  slugAr: "",
  summaryEn: "",
  summaryAr: "",
  contentEn: "",
  contentAr: "",
  image: "",
  publishedAt: new Date().toISOString().slice(0, 10),
  isArManuallyEdited: false,
};

function makeSlugEn(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

function makeSlugAr(title: string): string {
  return title.replace(/[^\u0600-\u06FF\s\d-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 100);
}

export default function AdminNews() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState("english");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleImageUpload(file: File) {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/admin/news/upload-image", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Upload failed");
      }
      const { path } = await res.json();
      setForm((f) => ({ ...f, image: path }));
      toast({ title: "Image uploaded successfully" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  }

  const { data: articles, isLoading } = useQuery<NewsArticle[]>({
    queryKey: ["/api/admin/news"],
  });

  const createMutation = useMutation({
    mutationFn: (data: FormData) => apiRequest("POST", "/api/admin/news", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/news"] });
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      toast({ title: "Article created successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: (data: FormData & { id: string }) =>
      apiRequest("PUT", `/api/admin/news/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/news"] });
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      toast({ title: "Article updated" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/news/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/news"] });
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      setDeleteId(null);
      toast({ title: "Article deleted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  function closeDialog() {
    setDialogOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setActiveTab("english");
  }

  function openAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setDialogOpen(true);
    setActiveTab("english");
  }

  function openEdit(article: NewsArticle) {
    setForm({
      titleEn: article.titleEn,
      titleAr: article.titleAr,
      slugEn: (article as any).slugEn ?? "",
      slugAr: (article as any).slugAr ?? "",
      summaryEn: article.summaryEn ?? "",
      summaryAr: article.summaryAr ?? "",
      contentEn: article.contentEn ?? "",
      contentAr: article.contentAr ?? "",
      image: article.image ?? "",
      publishedAt: article.publishedAt
        ? new Date(article.publishedAt).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      isArManuallyEdited: (article as any).isArManuallyEdited ?? false,
    });
    setEditingId(article.id);
    setDialogOpen(true);
    setActiveTab("english");
  }

  function handleSubmit() {
    if (isUploading) return;
    const data = { ...form };
    if (!data.slugEn && data.titleEn) data.slugEn = makeSlugEn(data.titleEn);
    if (!data.slugAr && data.titleAr) data.slugAr = makeSlugAr(data.titleAr);
    if (editingId) {
      updateMutation.mutate({ ...data, id: editingId });
    } else {
      createMutation.mutate(data);
    }
  }

  async function handleSmartSync() {
    if (!editingId) {
      toast({ title: "Save the article first, then use Smart Sync", variant: "destructive" });
      return;
    }
    if (!form.titleEn) {
      toast({ title: "English title is required for translation", variant: "destructive" });
      return;
    }
    setIsSyncing(true);
    try {
      const result = await apiRequest("POST", `/api/admin/news/${editingId}/translate`, {
        titleEn: form.titleEn,
        summaryEn: form.summaryEn,
        contentEn: form.contentEn,
      }) as { titleAr: string; summaryAr: string; contentAr: string; slugAr: string };
      setForm((f) => ({
        ...f,
        titleAr: result.titleAr || f.titleAr,
        summaryAr: result.summaryAr || f.summaryAr,
        contentAr: result.contentAr || f.contentAr,
        slugAr: result.slugAr || makeSlugAr(result.titleAr || f.titleAr),
        isArManuallyEdited: false,
      }));
      queryClient.invalidateQueries({ queryKey: ["/api/admin/news"] });
      queryClient.invalidateQueries({ queryKey: ["/api/news"] });
      toast({ title: "AI Translation complete", description: "Arabic content has been updated." });
      setActiveTab("arabic");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Translation failed";
      toast({ title: "Translation failed", description: msg, variant: "destructive" });
    } finally {
      setIsSyncing(false);
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">News Articles</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage bilingual news with AI-powered translation</p>
        </div>
        <Button onClick={openAdd} data-testid="button-add-news">
          <Plus className="me-2 h-4 w-4" /> Add Article
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <Table data-testid="table-news">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">#</TableHead>
                  <TableHead>Title (EN)</TableHead>
                  <TableHead className="hidden md:table-cell">Title (AR)</TableHead>
                  <TableHead className="hidden lg:table-cell">Slug</TableHead>
                  <TableHead className="hidden sm:table-cell">Date</TableHead>
                  <TableHead className="hidden sm:table-cell">AR Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {articles?.map((a, idx) => {
                  const isManual = (a as any).isArManuallyEdited;
                  const hasAr = a.titleAr && a.titleAr !== a.titleEn;
                  return (
                    <TableRow key={a.id} data-testid={`row-news-${a.id}`}>
                      <TableCell className="text-muted-foreground text-xs">{idx + 1}</TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate">{a.titleEn}</TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground max-w-[180px] truncate" dir="rtl">{a.titleAr}</TableCell>
                      <TableCell className="hidden lg:table-cell font-mono text-xs text-muted-foreground max-w-[160px] truncate">{(a as any).slugEn || "—"}</TableCell>
                      <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                        {a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {hasAr ? (
                          isManual ? (
                            <Badge variant="secondary" className="text-xs gap-1">
                              <Pencil className="h-2.5 w-2.5" /> Manual
                            </Badge>
                          ) : (
                            <Badge className="text-xs gap-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-0">
                              <Sparkles className="h-2.5 w-2.5" /> AI
                            </Badge>
                          )
                        ) : (
                          <Badge variant="outline" className="text-xs text-muted-foreground">—</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(a)} data-testid={`button-edit-news-${a.id}`}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(a.id)}
                            data-testid={`button-delete-news-${a.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <a href={`/en/news/${(a as any).slugEn || a.id}`} target="_blank" rel="noreferrer">
                            <Button size="icon" variant="ghost" data-testid={`button-preview-${a.id}`}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </a>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {articles?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                      No articles yet. Click "Add Article" to create your first one.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <DialogTitle className="text-xl">{editingId ? "Edit Article" : "New Article"}</DialogTitle>
                <p className="text-sm text-muted-foreground mt-0.5">Manage English and Arabic content separately</p>
              </div>
              {editingId && (
                <Button
                  onClick={handleSmartSync}
                  disabled={isSyncing}
                  variant="outline"
                  className="gap-2 text-purple-700 border-purple-300 hover:bg-purple-50 dark:text-purple-400 dark:border-purple-800 dark:hover:bg-purple-950"
                  data-testid="button-smart-sync"
                >
                  {isSyncing ? (
                    <>
                      <RotateCcw className="h-4 w-4 animate-spin" />
                      Translating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Smart Sync (AI Translate)
                    </>
                  )}
                </Button>
              )}
            </div>

            {form.isArManuallyEdited && (
              <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 mt-3">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                Arabic content was manually edited. Smart Sync will overwrite it.
              </div>
            )}
          </DialogHeader>

          <div className="py-2 space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="publishedAt">Published Date</Label>
                <Input
                  id="publishedAt"
                  type="date"
                  value={form.publishedAt}
                  onChange={(e) => setForm({ ...form, publishedAt: e.target.value })}
                  data-testid="input-publishedAt"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Article Image</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file);
                    e.target.value = "";
                  }}
                />
                {form.image ? (
                  <div className="relative rounded-lg overflow-hidden border bg-muted">
                    <img src={form.image} alt="preview" className="w-full h-32 object-cover" />
                    <div className="absolute top-1.5 right-1.5 flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2 text-xs gap-1 shadow"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                      >
                        <Upload className="h-3 w-3" />
                        {isUploading ? "Uploading..." : "Change"}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="h-7 w-7 shadow"
                        onClick={() => setForm((f) => ({ ...f, image: "" }))}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="w-full h-32 border-2 border-dashed border-muted-foreground/30 rounded-lg flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isUploading ? (
                      <>
                        <RotateCcw className="h-6 w-6 animate-spin" />
                        <span className="text-sm">Uploading...</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="h-8 w-8" />
                        <span className="text-sm font-medium">Click to upload image</span>
                        <span className="text-xs">JPEG, PNG, WebP, GIF — max 20MB</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="english" className="gap-2" data-testid="tab-english">
                  <Globe className="h-3.5 w-3.5" />
                  English (EN)
                </TabsTrigger>
                <TabsTrigger value="arabic" className="gap-2" data-testid="tab-arabic">
                  <Globe className="h-3.5 w-3.5" />
                  العربية (AR)
                  {form.titleAr && form.titleAr !== form.titleEn && (
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="english" className="space-y-4 mt-4">
                <div className="space-y-1.5">
                  <Label htmlFor="titleEn">Title (EN) *</Label>
                  <Input
                    id="titleEn"
                    value={form.titleEn}
                    onChange={(e) => {
                      const v = e.target.value;
                      setForm((f) => ({
                        ...f,
                        titleEn: v,
                        slugEn: f.slugEn || makeSlugEn(v),
                      }));
                    }}
                    placeholder="Article title in English"
                    data-testid="input-titleEn"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="slugEn" className="flex items-center gap-2">
                    SEO Slug (EN)
                    <span className="text-xs text-muted-foreground font-normal">auto-generated</span>
                  </Label>
                  <div className="flex gap-2">
                    <span className="flex items-center px-3 text-sm text-muted-foreground bg-muted border border-e-0 border-input rounded-s-md">/news/</span>
                    <Input
                      id="slugEn"
                      value={form.slugEn}
                      onChange={(e) => setForm({ ...form, slugEn: e.target.value })}
                      placeholder="article-slug-here"
                      className="rounded-s-none font-mono text-sm"
                      data-testid="input-slugEn"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="summaryEn">Summary / Excerpt (EN)</Label>
                  <Textarea
                    id="summaryEn"
                    rows={3}
                    value={form.summaryEn}
                    onChange={(e) => setForm({ ...form, summaryEn: e.target.value })}
                    placeholder="Brief summary shown on the news listing page..."
                    data-testid="input-summaryEn"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contentEn">Full Content (EN)</Label>
                  <Textarea
                    id="contentEn"
                    rows={8}
                    value={form.contentEn}
                    onChange={(e) => setForm({ ...form, contentEn: e.target.value })}
                    placeholder="Full article content. Supports **bold**, *italic*, and paragraph breaks..."
                    data-testid="input-contentEn"
                  />
                  <p className="text-xs text-muted-foreground">Supports markdown: **bold**, *italic*, ## headings</p>
                </div>
              </TabsContent>

              <TabsContent value="arabic" className="space-y-4 mt-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-muted-foreground">
                    {form.isArManuallyEdited ? "Manually edited — Smart Sync will overwrite" : "Use Smart Sync to auto-translate from English"}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5 text-xs text-muted-foreground"
                    onClick={() => setForm((f) => ({ ...f, isArManuallyEdited: true }))}
                  >
                    <Pencil className="h-3 w-3" />
                    Mark as manually edited
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="titleAr">Title (AR)</Label>
                  <Input
                    id="titleAr"
                    dir="rtl"
                    value={form.titleAr}
                    onChange={(e) => {
                      const v = e.target.value;
                      setForm((f) => ({
                        ...f,
                        titleAr: v,
                        slugAr: f.slugAr || makeSlugAr(v),
                        isArManuallyEdited: true,
                      }));
                    }}
                    placeholder="عنوان المقال بالعربية"
                    data-testid="input-titleAr"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="slugAr" className="flex items-center gap-2">
                    SEO Slug (AR)
                    <span className="text-xs text-muted-foreground font-normal">auto-generated</span>
                  </Label>
                  <div className="flex gap-2" dir="rtl">
                    <span className="flex items-center px-3 text-sm text-muted-foreground bg-muted border border-e-0 border-input rounded-s-md">/اخبار/</span>
                    <Input
                      id="slugAr"
                      dir="rtl"
                      value={form.slugAr}
                      onChange={(e) => setForm({ ...form, slugAr: e.target.value, isArManuallyEdited: true })}
                      placeholder="عنوان-المقال-هنا"
                      className="rounded-s-none font-mono text-sm"
                      data-testid="input-slugAr"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="summaryAr">Summary / Excerpt (AR)</Label>
                  <Textarea
                    id="summaryAr"
                    dir="rtl"
                    rows={3}
                    value={form.summaryAr}
                    onChange={(e) => setForm({ ...form, summaryAr: e.target.value, isArManuallyEdited: true })}
                    placeholder="ملخص المقال بالعربية..."
                    data-testid="input-summaryAr"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contentAr">Full Content (AR)</Label>
                  <Textarea
                    id="contentAr"
                    dir="rtl"
                    rows={8}
                    value={form.contentAr}
                    onChange={(e) => setForm({ ...form, contentAr: e.target.value, isArManuallyEdited: true })}
                    placeholder="محتوى المقال الكامل بالعربية..."
                    data-testid="input-contentAr"
                  />
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={closeDialog} data-testid="button-cancel">Cancel</Button>
            <Button onClick={handleSubmit} disabled={isPending || isUploading || !form.titleEn} data-testid="button-save">
              {isPending ? "Saving..." : editingId ? "Save Changes" : "Create Article"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Article?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The article will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
