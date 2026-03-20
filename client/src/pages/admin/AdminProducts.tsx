import { useState, useRef, useMemo, lazy, Suspense } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Product, Category, ProductStatus } from "@shared/schema";
import { PRODUCT_STATUSES } from "@shared/schema";
import { generateProductMetaTitle, generateProductMetaDescription, generateProductImageAlt } from "@shared/seo-utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import RichTextEditor from "@/components/RichTextEditor";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Pencil, Trash2, Plus, Download, Upload, Search, ShoppingCart, BookOpen,
  ChevronDown, Package, Percent, Tag, DollarSign,
  X, CheckSquare, AlertTriangle, Eye, EyeOff, FileText, Globe, ToggleLeft, ToggleRight, FileSpreadsheet,
  ImageUp, Link as LinkIcon, Loader2,
} from "lucide-react";

const CATEGORIES = [
  "Eye Care", "Skin Care", "Respiratory Care", "Nasal Care",
  "Medical Device", "Ear Care", "Personal Care", "BeLine", "Apisal Line",
];

type BulkAction = "update_stock" | "update_price" | "set_discount" | "change_category" | "change_type" | "delete" | "set_status";

const BULK_ACTION_LABELS: Record<BulkAction, { label: string; icon: typeof Package }> = {
  update_stock: { label: "Update Stock", icon: Package },
  update_price: { label: "Update Price", icon: DollarSign },
  set_discount: { label: "Set Discount", icon: Percent },
  change_category: { label: "Change Category", icon: Tag },
  change_type: { label: "Change Type (Shop/Catalog)", icon: ShoppingCart },
  set_status: { label: "Set Status", icon: Eye },
  delete: { label: "Delete", icon: Trash2 },
};

const STATUS_CONFIG: Record<ProductStatus, { label: string; color: string; icon: typeof Eye }> = {
  active: { label: "Active", color: "bg-green-100 text-green-800 border-green-300", icon: Eye },
  draft: { label: "Draft", color: "bg-yellow-100 text-yellow-800 border-yellow-300", icon: FileText },
  out_of_stock: { label: "Out of Stock", color: "bg-red-100 text-red-800 border-red-300", icon: Package },
  not_available: { label: "Not Available", color: "bg-gray-100 text-gray-800 border-gray-300", icon: EyeOff },
  archived: { label: "Archived", color: "bg-orange-100 text-orange-800 border-orange-300", icon: BookOpen },
};

const emptyForm = {
  nameEn: "", nameAr: "", descriptionEn: "", descriptionAr: "",
  detailsEn: "", detailsAr: "",
  category: "", image: "", isForSale: false, price: 0, buttonTextOverride: "",
  status: "draft" as ProductStatus,
  stock: 0, discountPercent: 0, sortOrder: 0,
  seoTitle: "", seoDescription: "", focusKeyword: "", imageAlt: "",
};

export default function AdminProducts() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<BulkAction | null>(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkValue, setBulkValue] = useState<string>("");
  const [bulkProgress, setBulkProgress] = useState<number | null>(null);
  const bulkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStock, setFilterStock] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPriceMin, setFilterPriceMin] = useState("");
  const [filterPriceMax, setFilterPriceMax] = useState("");

  const [editCategoryIds, setEditCategoryIds] = useState<string[]>([]);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/admin/products"],
  });
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/admin/categories"],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof emptyForm) => apiRequest("POST", "/api/admin/products", data),
    onSuccess: async (res) => {
      const product = await res.json();
      if (editCategoryIds.length > 0) {
        await apiRequest("PUT", `/api/admin/products/${product.id}/categories`, { categoryIds: editCategoryIds });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Product created successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof emptyForm }) => apiRequest("PUT", `/api/admin/products/${id}`, data),
    onSuccess: async () => {
      if (editingId) {
        await apiRequest("PUT", `/api/admin/products/${editingId}/categories`, { categoryIds: editCategoryIds });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Product updated successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Product deleted" }); setDeleteDialogOpen(false); setDeletingId(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const importMutation = useMutation({
    mutationFn: async (products: unknown[]) => {
      const res = await apiRequest("POST", "/api/admin/products/import", { products });
      return res.json() as Promise<{ success: boolean; imported: number; total: number; errors?: string[] }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      const desc = data.errors?.length ? `${data.errors.length} row(s) had errors:\n${data.errors.slice(0, 5).join("\n")}` : undefined;
      toast({ title: `Imported ${data.imported} of ${data.total} products`, description: desc, variant: data.errors?.length ? "destructive" : "default" });
    },
    onError: (err: Error) => toast({ title: "Import Error", description: err.message, variant: "destructive" }),
  });

  const bulkMutation = useMutation({
    mutationFn: (payload: { action: string; productIds: string[]; value: unknown }) =>
      apiRequest("POST", "/api/admin/products/bulk", payload),
    onSuccess: async (res) => {
      const result = await res.json();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      setBulkProgress(100);
      if (bulkTimeoutRef.current) clearTimeout(bulkTimeoutRef.current);
      bulkTimeoutRef.current = setTimeout(() => {
        bulkTimeoutRef.current = null;
        setBulkProgress(null); setBulkModalOpen(false); setSelectedIds(new Set()); setBulkAction(null); setBulkValue("");
        toast({ title: `Successfully updated ${result.affected} products` });
      }, 500);
    },
    onError: (err: Error) => { setBulkProgress(null); toast({ title: "Bulk action failed", description: err.message, variant: "destructive" }); },
  });

  function closeDialog() { setDialogOpen(false); setEditingId(null); setForm(emptyForm); setEditCategoryIds([]); setImageUrlInput(""); }
  function openAdd() { setForm(emptyForm); setEditingId(null); setEditCategoryIds([]); setImageUrlInput(""); setDialogOpen(true); }

  async function openEdit(product: Product) {
    setForm({
      nameEn: product.nameEn, nameAr: product.nameAr,
      descriptionEn: product.descriptionEn ?? "", descriptionAr: product.descriptionAr ?? "",
      detailsEn: (product as any).detailsEn ?? "", detailsAr: (product as any).detailsAr ?? "",
      category: product.category, image: product.image ?? "",
      isForSale: product.isForSale ?? false,
      price: product.price ?? 0, buttonTextOverride: product.buttonTextOverride ?? "",
      status: (product.status as ProductStatus) ?? "draft",
      stock: product.stock ?? 0, discountPercent: product.discountPercent ?? 0,
      sortOrder: product.sortOrder ?? 0,
      seoTitle: product.seoTitle ?? "", seoDescription: product.seoDescription ?? "",
      focusKeyword: product.focusKeyword ?? "", imageAlt: product.imageAlt ?? "",
    });
    setEditingId(product.id);
    try {
      const res = await apiRequest("GET", `/api/admin/products/${product.id}/categories`);
      setEditCategoryIds(await res.json());
    } catch { setEditCategoryIds([]); }
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!form.nameEn || !form.nameAr || !form.category) {
      toast({ title: "Please fill required fields", variant: "destructive" }); return;
    }
    if (form.isForSale && form.status === "active" && (!form.price || form.price <= 0)) {
      toast({ title: "Price must be greater than 0 for active for-sale products", variant: "destructive" }); return;
    }
    if (editingId) updateMutation.mutate({ id: editingId, data: form });
    else createMutation.mutate(form);
  }

  function handleExport(format: "csv" | "xlsx") { window.open(`/api/admin/products/export?format=${format}`, "_blank"); }
  function handleTemplateDownload(format: "csv" | "xlsx") { window.open(`/api/admin/products/template?format=${format}`, "_blank"); }
  function handleImportClick() { fileInputRef.current?.click(); }

  async function handleImageFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setImageUploading(true);
    try {
      const fd = new FormData(); fd.append("image", file);
      const res = await fetch("/api/admin/upload-image", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Upload failed");
      setForm(f => ({ ...f, image: data.path }));
      toast({ title: "Image uploaded", description: "Image stored in media library." });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setImageUploading(false);
      if (imageFileInputRef.current) imageFileInputRef.current.value = "";
    }
  }

  async function handleImageUrlImport() {
    if (!imageUrlInput.trim()) return;
    setImageUploading(true);
    try {
      const res = await fetch("/api/admin/upload-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: imageUrlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Import failed");
      setForm(f => ({ ...f, image: data.path }));
      setImageUrlInput("");
      toast({ title: "Image imported", description: "Image downloaded and stored in media library." });
    } catch (err: any) {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    } finally {
      setImageUploading(false);
    }
  }
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext === "json") {
      const reader = new FileReader();
      reader.onload = (ev) => { try { const json = JSON.parse(ev.target?.result as string); const arr = Array.isArray(json) ? json : json.products; if (!Array.isArray(arr)) throw new Error("Invalid"); importMutation.mutate(arr); } catch { toast({ title: "Invalid JSON file", variant: "destructive" }); } };
      reader.readAsText(file);
    } else if (ext === "csv" || ext === "xlsx" || ext === "xls") {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/products/parse-file", { method: "POST", body: fd });
        if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.message || "Failed to parse file"); }
        const data = await res.json();
        const rows = data.rows;
        if (!Array.isArray(rows) || rows.length === 0) { toast({ title: "File is empty or invalid", variant: "destructive" }); return; }
        importMutation.mutate(rows);
      } catch (err: any) {
        toast({ title: "Failed to parse file", description: err.message, variant: "destructive" });
      }
    } else {
      toast({ title: "Unsupported file format", description: "Please use CSV, XLSX, or JSON files", variant: "destructive" });
    }
    e.target.value = "";
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }
  function toggleSelectAll() {
    const allSelected = filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id));
    setSelectedIds(allSelected ? new Set() : new Set(filtered.map((p) => p.id)));
  }
  function openBulkModal(action: BulkAction) {
    if (bulkTimeoutRef.current) { clearTimeout(bulkTimeoutRef.current); bulkTimeoutRef.current = null; }
    setBulkAction(action); setBulkValue(""); setBulkProgress(null); setBulkModalOpen(true);
  }

  function executeBulkAction() {
    if (!bulkAction || selectedIds.size === 0) return;
    const productIds = Array.from(selectedIds);
    let value: unknown;
    switch (bulkAction) {
      case "update_stock": value = parseInt(bulkValue) || 0; break;
      case "update_price": value = Math.round((parseFloat(bulkValue) || 0) * 100); break;
      case "set_discount": { const v = parseInt(bulkValue) || 0; if (v < 0 || v > 100) { toast({ title: "Discount 0-100", variant: "destructive" }); return; } value = v; break; }
      case "change_category": if (!bulkValue) { toast({ title: "Select a category", variant: "destructive" }); return; } value = bulkValue; break;
      case "change_type": if (!bulkValue) { toast({ title: "Select a product type", variant: "destructive" }); return; } value = bulkValue; break;
      case "set_status": if (!bulkValue) { toast({ title: "Select a status", variant: "destructive" }); return; } value = bulkValue; break;
      case "delete": value = null; break;
    }
    setBulkProgress(30);
    bulkMutation.mutate({ action: bulkAction, productIds, value });
  }

  function toggleEditCategory(catId: string) {
    setEditCategoryIds((prev) => prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]);
  }

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch = !q || p.nameEn.toLowerCase().includes(q) || p.nameAr.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const matchesCategory = filterCategory === "all" || p.category === filterCategory;
      const matchesStock = filterStock === "all" || (filterStock === "in_stock" ? (p.stock ?? 0) > 0 : (p.stock ?? 0) === 0);
      const matchesStatus = filterStatus === "all" || p.status === filterStatus;
      const minPrice = filterPriceMin ? parseFloat(filterPriceMin) * 100 : null;
      const maxPrice = filterPriceMax ? parseFloat(filterPriceMax) * 100 : null;
      const matchesPrice = (!minPrice || (p.price ?? 0) >= minPrice) && (!maxPrice || (p.price ?? 0) <= maxPrice);
      return matchesSearch && matchesCategory && matchesStock && matchesStatus && matchesPrice;
    });
  }, [products, search, filterCategory, filterStock, filterStatus, filterPriceMin, filterPriceMax]);

  const selectedProducts = useMemo(() => products.filter((p) => selectedIds.has(p.id)), [products, selectedIds]);
  const isMutating = createMutation.isPending || updateMutation.isPending;
  const showPriceFields = form.isForSale;

  return (
    <div className="p-6 space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold" data-testid="text-admin-products-title">Products Management</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={openAdd} data-testid="button-add-product"><Plus className="mr-2 h-4 w-4" />Add Product</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="button-export-products"><Download className="mr-2 h-4 w-4" />Export<ChevronDown className="ml-1 h-3 w-3" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => handleExport("xlsx")} data-testid="button-export-xlsx"><FileSpreadsheet className="mr-2 h-4 w-4" />Export as Excel (.xlsx)</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("csv")} data-testid="button-export-csv"><FileText className="mr-2 h-4 w-4" />Export as CSV (.csv)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" onClick={handleImportClick} data-testid="button-import-products"><Upload className="mr-2 h-4 w-4" />Import</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="button-download-template"><FileSpreadsheet className="mr-2 h-4 w-4" />Template<ChevronDown className="ml-1 h-3 w-3" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => handleTemplateDownload("xlsx")} data-testid="button-template-xlsx"><FileSpreadsheet className="mr-2 h-4 w-4" />Download Excel Template</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTemplateDownload("csv")} data-testid="button-template-csv"><FileText className="mr-2 h-4 w-4" />Download CSV Template</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls,.json" className="hidden" onChange={handleFileChange} />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" data-testid="input-search-products" />
        </div>
        <div className="min-w-[140px]">
          <Label className="text-xs text-muted-foreground mb-1 block">Category</Label>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger data-testid="filter-category"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[140px]">
          <Label className="text-xs text-muted-foreground mb-1 block">Status</Label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger data-testid="filter-status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {PRODUCT_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_CONFIG[s].label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[130px]">
          <Label className="text-xs text-muted-foreground mb-1 block">Stock</Label>
          <Select value={filterStock} onValueChange={setFilterStock}>
            <SelectTrigger data-testid="filter-stock"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="in_stock">In Stock</SelectItem>
              <SelectItem value="out_of_stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-1">
          <div><Label className="text-xs text-muted-foreground mb-1 block">Min</Label><Input type="number" placeholder="0" value={filterPriceMin} onChange={(e) => setFilterPriceMin(e.target.value)} className="w-20" data-testid="filter-price-min" /></div>
          <span className="pb-2 text-muted-foreground">–</span>
          <div><Label className="text-xs text-muted-foreground mb-1 block">Max</Label><Input type="number" placeholder="∞" value={filterPriceMax} onChange={(e) => setFilterPriceMax(e.target.value)} className="w-20" data-testid="filter-price-max" /></div>
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading products...</div>
        ) : (
          <div className="overflow-x-auto">
            <Table data-testid="table-products">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox checked={filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id))} onCheckedChange={toggleSelectAll} data-testid="checkbox-select-all" />
                  </TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">No products found</TableCell></TableRow>
                ) : filtered.map((product) => {
                  const sc = STATUS_CONFIG[(product.status as ProductStatus) || "draft"];
                  const StatusIcon = sc.icon;
                  return (
                    <TableRow key={product.id} data-testid={`row-product-${product.id}`} className={product.status === "archived" || product.status === "not_available" ? "opacity-60" : ""}>
                      <TableCell><Checkbox checked={selectedIds.has(product.id)} onCheckedChange={() => toggleSelect(product.id)} data-testid={`checkbox-product-${product.id}`} /></TableCell>
                      <TableCell data-testid={`text-product-name-en-${product.id}`}>
                        <div><span className="font-medium">{product.nameEn}</span><span className="block text-xs text-muted-foreground" dir="rtl">{product.nameAr}</span></div>
                      </TableCell>
                      <TableCell data-testid={`text-product-category-${product.id}`}>{product.category}</TableCell>
                      <TableCell>
                        <Badge variant={product.isForSale ? "default" : "secondary"} className="gap-1 text-[10px]" data-testid={`badge-type-${product.id}`}>
                          {product.isForSale ? <><ShoppingCart className="h-3 w-3" />Shop</> : <><BookOpen className="h-3 w-3" />Catalog</>}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`gap-1 ${sc.color}`} data-testid={`badge-status-${product.id}`}>
                          <StatusIcon className="h-3 w-3" />{sc.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {product.price ? (
                          <div>
                            <span>{(product.price / 100).toFixed(2)} JOD</span>
                            {(product.discountPercent ?? 0) > 0 && (
                              <span className="block text-xs text-green-600">{((product.price * (100 - (product.discountPercent ?? 0))) / 10000).toFixed(2)} JOD after discount</span>
                            )}
                          </div>
                        ) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={(product.stock ?? 0) > 0 ? "default" : "destructive"} className="text-xs" data-testid={`badge-stock-${product.id}`}>
                          {(product.stock ?? 0) > 0 ? `${product.stock} in stock` : "Out of stock"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {(product.discountPercent ?? 0) > 0 ? (
                          <Badge variant="outline" className="text-green-600 border-green-300 gap-1"><Percent className="h-3 w-3" />{product.discountPercent}% OFF</Badge>
                        ) : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(product)} data-testid={`button-edit-product-${product.id}`}><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => { setDeletingId(product.id); setDeleteDialogOpen(true); }} data-testid={`button-delete-product-${product.id}`}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t shadow-lg z-50 px-6 py-3 flex items-center justify-between gap-4" data-testid="bulk-action-bar">
          <div className="flex items-center gap-3">
            <CheckSquare className="h-5 w-5 text-primary" />
            <span className="font-medium" data-testid="text-selected-count">{selectedIds.size} product{selectedIds.size > 1 ? "s" : ""} selected</span>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} data-testid="button-clear-selection"><X className="h-4 w-4 mr-1" />Clear</Button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button data-testid="button-bulk-actions">Actions <ChevronDown className="ml-2 h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(Object.entries(BULK_ACTION_LABELS) as [BulkAction, typeof BULK_ACTION_LABELS[BulkAction]][]).map(([action, { label, icon: Icon }]) => (
                <DropdownMenuItem key={action} onClick={() => openBulkModal(action)} className={action === "delete" ? "text-destructive" : ""} data-testid={`bulk-action-${action}`}>
                  <Icon className="h-4 w-4 mr-2" />{label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingId ? "Edit Product" : "Add Product"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="nameEn">Name (EN) *</Label><Input id="nameEn" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} data-testid="input-product-name-en" /></div>
              <div className="space-y-2"><Label htmlFor="nameAr">Name (AR) *</Label><Input id="nameAr" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} dir="rtl" data-testid="input-product-name-ar" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Short Description (EN)</Label><Input value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} data-testid="input-product-description-en" /></div>
              <div className="space-y-2"><Label>Short Description (AR)</Label><Input value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} dir="rtl" data-testid="input-product-description-ar" /></div>
            </div>

            <div className="border rounded-lg p-4 space-y-3">
              <Label className="font-semibold text-sm">Product Details (Rich Text)</Label>
              <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{background:"#1B3A5C"}} /> Navy Blue (titles)</span>
                <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{background:"#C5A136"}} /> Golden Mustard (highlights)</span>
                <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{background:"#8B1A3A"}} /> Brand Maroon</span>
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Details (EN)</Label>
                <RichTextEditor value={form.detailsEn} onChange={(val) => setForm({ ...form, detailsEn: val })} testId="editor-details-en" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Details (AR)</Label>
                <RichTextEditor value={form.detailsAr} onChange={(val) => setForm({ ...form, detailsAr: val })} testId="editor-details-ar" dir="rtl" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Primary Category *</Label>
                <Select value={form.category} onValueChange={(val) => setForm({ ...form, category: val })}>
                  <SelectTrigger data-testid="select-product-category"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status *</Label>
                <Select value={form.status} onValueChange={(val) => setForm({ ...form, status: val as ProductStatus })}>
                  <SelectTrigger data-testid="select-product-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRODUCT_STATUSES.map((s) => {
                      const cfg = STATUS_CONFIG[s];
                      return <SelectItem key={s} value={s}>{cfg.label}</SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {categories.length > 0 && (
              <div className="space-y-2">
                <Label>Additional Categories</Label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {editCategoryIds.map((catId) => {
                    const cat = categories.find((c) => c.id === catId);
                    return cat ? (
                      <Badge key={catId} variant="secondary" className="gap-1 pr-1">
                        {cat.nameEn}
                        <button onClick={() => toggleEditCategory(catId)} className="ml-0.5 hover:bg-muted rounded-full p-0.5" data-testid={`remove-category-${catId}`}><X className="h-3 w-3" /></button>
                      </Badge>
                    ) : null;
                  })}
                  {editCategoryIds.length === 0 && <span className="text-xs text-muted-foreground">No additional categories</span>}
                </div>
                <div className="border rounded-md p-2 max-h-28 overflow-y-auto space-y-1">
                  {categories.map((cat) => (
                    <label key={cat.id} className="flex items-center gap-2 py-0.5 px-1 rounded hover:bg-muted cursor-pointer text-sm">
                      <Checkbox checked={editCategoryIds.includes(cat.id)} onCheckedChange={() => toggleEditCategory(cat.id)} data-testid={`checkbox-category-${cat.id}`} />
                      <span>{cat.nameEn}</span>{cat.parentId && <span className="text-xs text-muted-foreground">(sub)</span>}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Image Manager */}
            <div className="space-y-3 border rounded-lg p-4">
              <div className="flex items-center gap-2"><ImageUp className="h-4 w-4 text-primary" /><Label className="font-semibold text-sm">Product Image</Label></div>

              {/* Preview */}
              {form.image && (
                <div className="relative w-full aspect-square max-w-[140px] rounded-md overflow-hidden border bg-muted">
                  <img src={form.image} alt="Preview" className="w-full h-full object-contain" data-testid="img-product-preview" />
                  <button type="button" onClick={() => setForm(f => ({ ...f, image: "" }))} className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-0.5" data-testid="button-remove-image" title="Remove image">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              {/* Upload from device */}
              <div className="flex items-center gap-2">
                <input ref={imageFileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageFileUpload} data-testid="input-image-file" />
                <Button type="button" variant="outline" size="sm" onClick={() => imageFileInputRef.current?.click()} disabled={imageUploading} data-testid="button-upload-image">
                  {imageUploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                  Upload from Device
                </Button>
                <span className="text-xs text-muted-foreground">JPEG, PNG, WebP, GIF (max 10 MB)</span>
              </div>

              {/* Import from URL */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground flex items-center gap-1"><LinkIcon className="h-3 w-3" /> Or import from URL</Label>
                <div className="flex gap-2">
                  <Input value={imageUrlInput} onChange={(e) => setImageUrlInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleImageUrlImport()} placeholder="https://example.com/image.jpg" className="text-xs h-8" data-testid="input-product-image-url" />
                  <Button type="button" variant="outline" size="sm" onClick={handleImageUrlImport} disabled={imageUploading || !imageUrlInput.trim()} data-testid="button-import-image-url">
                    {imageUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Import"}
                  </Button>
                </div>
              </div>

              {/* Stored path (read-only display) */}
              {form.image && (
                <p className="text-xs text-muted-foreground truncate" data-testid="text-product-image-path">Stored: {form.image}</p>
              )}
            </div>

            <div className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {form.isForSale ? <ShoppingCart className="h-4 w-4 text-primary" /> : <BookOpen className="h-4 w-4 text-muted-foreground" />}
                  <Label className="font-semibold text-sm">{form.isForSale ? "E-commerce Item (For Sale)" : "Catalog Item (Read Only)"}</Label>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isForSale: !form.isForSale })}
                  className="flex items-center gap-2 cursor-pointer"
                  data-testid="toggle-for-sale"
                >
                  <span className="text-xs text-muted-foreground">{form.isForSale ? "ON" : "OFF"}</span>
                  {form.isForSale ? <ToggleRight className="h-6 w-6 text-primary" /> : <ToggleLeft className="h-6 w-6 text-muted-foreground" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                {form.isForSale
                  ? "This product will appear in the Shop with pricing, stock, and Add to Cart functionality."
                  : "This product will appear in the Products catalog as an informational listing with a Read More button."}
              </p>
              {!form.isForSale && (
                <div className="space-y-2">
                  <Label className="text-xs">Custom Button Text (optional)</Label>
                  <Input value={form.buttonTextOverride} onChange={(e) => setForm({ ...form, buttonTextOverride: e.target.value })} placeholder='Default: "Read More" / "عرض التفاصيل"' data-testid="input-button-text-override" />
                </div>
              )}
            </div>

            {showPriceFields && (
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Price (JOD) {form.status === "active" ? "*" : ""}</Label>
                  <Input type="number" step="0.01" min="0" value={form.price ? (form.price / 100).toFixed(2) : ""} onChange={(e) => setForm({ ...form, price: Math.round(parseFloat(e.target.value || "0") * 100) })} placeholder="0.00" data-testid="input-product-price" />
                </div>
                <div className="space-y-2"><Label>Stock</Label><Input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })} data-testid="input-product-stock" /></div>
                <div className="space-y-2"><Label>Discount %</Label><Input type="number" min="0" max="100" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: parseInt(e.target.value) || 0 })} data-testid="input-product-discount" /></div>
              </div>
            )}

            <div className="space-y-2"><Label>Sort Order</Label><Input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })} data-testid="input-product-sort-order" /></div>

            <div className="border rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2"><Globe className="h-4 w-4 text-primary" /><Label className="font-semibold text-sm">SEO Settings</Label></div>

              {/* Google Search Preview */}
              {form.nameEn && (
                <div className="rounded-lg border bg-white dark:bg-zinc-900 p-4 space-y-1" data-testid="seo-google-preview">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">Google Search Preview</p>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-0.5">
                    <div className="w-4 h-4 rounded-full bg-muted flex items-center justify-center text-[8px] font-bold">A</div>
                    <span>ammanpharma.com › {form.nameEn ? `en › product › ${form.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : "products"}</span>
                  </div>
                  <p className="text-blue-600 dark:text-blue-400 text-base font-medium leading-snug truncate" data-testid="text-google-preview-title">
                    {form.seoTitle || (form.nameEn && form.category ? generateProductMetaTitle(form.nameEn, form.category) : "Product Title | Amman Pharma")}
                  </p>
                  <p className="text-[13px] text-muted-foreground leading-snug line-clamp-2" data-testid="text-google-preview-description">
                    {form.seoDescription || (form.nameEn && form.category ? generateProductMetaDescription(form.nameEn, form.category, form.descriptionEn) : "Product description will appear here in Google search results.")}
                  </p>
                </div>
              )}

              {/* Meta Title */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label className="text-xs">Meta Title</Label>
                  <span className={`text-xs font-medium ${form.seoTitle.length > 55 ? "text-red-500" : form.seoTitle.length > 40 ? "text-amber-500" : "text-green-600"}`} data-testid="counter-seo-title">
                    {form.seoTitle.length}/60
                  </span>
                </div>
                <Input
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value.slice(0, 60) })}
                  placeholder={form.nameEn && form.category ? generateProductMetaTitle(form.nameEn, form.category) : "Auto-generated from product name"}
                  maxLength={60}
                  data-testid="input-product-seo-title"
                />
                {form.seoTitle.length > 55 && (
                  <p className="text-xs text-red-500">Title is too long — Google may truncate it in search results.</p>
                )}
              </div>

              {/* Meta Description */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label className="text-xs">Meta Description</Label>
                  <span className={`text-xs font-medium ${form.seoDescription.length > 150 ? "text-red-500" : form.seoDescription.length > 120 ? "text-amber-500" : form.seoDescription.length > 0 ? "text-green-600" : "text-muted-foreground"}`} data-testid="counter-seo-description">
                    {form.seoDescription.length}/160
                  </span>
                </div>
                <Textarea
                  value={form.seoDescription}
                  onChange={(e) => setForm({ ...form, seoDescription: e.target.value.slice(0, 160) })}
                  placeholder={form.nameEn && form.category ? generateProductMetaDescription(form.nameEn, form.category, form.descriptionEn) : "Auto-generated from product description"}
                  maxLength={160}
                  rows={3}
                  data-testid="input-product-seo-description"
                />
                {form.seoDescription.length > 150 && (
                  <p className="text-xs text-red-500">Description is too long — Google may truncate it.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Focus Keyword</Label>
                  <Input value={form.focusKeyword} onChange={(e) => setForm({ ...form, focusKeyword: e.target.value })} placeholder={form.category || "Primary keyword"} data-testid="input-product-focus-keyword" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Image Alt Text</Label>
                  <Input value={form.imageAlt} onChange={(e) => setForm({ ...form, imageAlt: e.target.value })} placeholder={form.nameEn && form.category ? generateProductImageAlt(form.nameEn, form.category) : "Auto-generated from product name"} data-testid="input-product-image-alt" />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isMutating} data-testid="button-submit-product">{isMutating ? "Saving..." : editingId ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm Delete</DialogTitle></DialogHeader>
          <p className="text-muted-foreground">Are you sure? This cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deletingId && deleteMutation.mutate(deletingId)} disabled={deleteMutation.isPending} data-testid="button-confirm-delete-product">{deleteMutation.isPending ? "Deleting..." : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkModalOpen} onOpenChange={(open) => { if (!open && !bulkMutation.isPending) { if (bulkTimeoutRef.current) { clearTimeout(bulkTimeoutRef.current); bulkTimeoutRef.current = null; } setBulkModalOpen(false); setBulkAction(null); setBulkValue(""); setBulkProgress(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {bulkAction && (() => { const Icon = BULK_ACTION_LABELS[bulkAction].icon; return <Icon className="h-5 w-5" />; })()}
              {bulkAction && BULK_ACTION_LABELS[bulkAction].label}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {bulkAction === "update_stock" && (<div className="space-y-2"><Label>New Stock Value</Label><Input type="number" min="0" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} placeholder="Quantity" data-testid="input-bulk-stock" /></div>)}
            {bulkAction === "update_price" && (<div className="space-y-2"><Label>New Price (JOD)</Label><Input type="number" step="0.01" min="0" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} placeholder="0.00" data-testid="input-bulk-price" /></div>)}
            {bulkAction === "set_discount" && (<div className="space-y-2"><Label>Discount %</Label><Input type="number" min="0" max="100" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} placeholder="e.g. 20" data-testid="input-bulk-discount" /></div>)}
            {bulkAction === "change_category" && (
              <div className="space-y-2"><Label>New Category</Label>
                <Select value={bulkValue} onValueChange={setBulkValue}><SelectTrigger data-testid="select-bulk-category"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            {bulkAction === "change_type" && (
              <div className="space-y-2"><Label>Product Type</Label>
                <Select value={bulkValue} onValueChange={setBulkValue}><SelectTrigger data-testid="select-bulk-type"><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="shop"><span className="flex items-center gap-2"><ShoppingCart className="h-4 w-4" />Shop (For Sale)</span></SelectItem>
                    <SelectItem value="catalog"><span className="flex items-center gap-2"><BookOpen className="h-4 w-4" />Catalog (Read Only)</span></SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Shop products are sold in the store. Catalog products appear as informational listings.</p>
              </div>
            )}
            {bulkAction === "set_status" && (
              <div className="space-y-2"><Label>New Status</Label>
                <Select value={bulkValue} onValueChange={setBulkValue}><SelectTrigger data-testid="select-bulk-status"><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>{PRODUCT_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_CONFIG[s].label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            {bulkAction === "delete" && (
              <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5 shrink-0" />
                <p className="text-sm">This will permanently delete the selected products.</p>
              </div>
            )}
            <div className="border rounded-md p-3">
              <p className="text-xs font-medium text-muted-foreground mb-2">Affected ({selectedProducts.length}):</p>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {selectedProducts.map((p) => (
                  <div key={p.id} className="text-sm flex items-center gap-2" data-testid={`bulk-preview-${p.id}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />{p.nameEn}<span className="text-muted-foreground text-xs">({p.category})</span>
                  </div>
                ))}
              </div>
            </div>
            {bulkProgress !== null && (<div className="space-y-1"><Progress value={bulkProgress} className="h-2" /><p className="text-xs text-muted-foreground text-center">{bulkProgress < 100 ? "Processing..." : "Complete!"}</p></div>)}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBulkModalOpen(false); setBulkAction(null); setBulkValue(""); setBulkProgress(null); }} disabled={bulkMutation.isPending}>Cancel</Button>
            <Button variant={bulkAction === "delete" ? "destructive" : "default"} onClick={executeBulkAction} disabled={bulkMutation.isPending} data-testid="button-apply-bulk">{bulkMutation.isPending ? "Applying..." : "Apply Changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
