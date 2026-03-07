import { useState, useRef, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Product, Category } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Pencil, Trash2, Plus, Download, Upload, Search, ShoppingCart, BookOpen,
  ChevronDown, Package, Percent, Tag, Archive, ArchiveRestore, DollarSign,
  X, CheckSquare, AlertTriangle,
} from "lucide-react";

const CATEGORIES = [
  "Eye Care",
  "Skin Care",
  "Respiratory Care",
  "Nasal Care",
  "Medical Device",
  "Ear Care",
  "Personal Care",
  "BeLine",
  "Apisal Line",
];

type BulkAction = "update_stock" | "update_price" | "set_discount" | "change_category" | "delete" | "archive" | "unarchive";

const BULK_ACTION_LABELS: Record<BulkAction, { label: string; icon: typeof Package }> = {
  update_stock: { label: "Update Stock", icon: Package },
  update_price: { label: "Update Price", icon: DollarSign },
  set_discount: { label: "Set Discount", icon: Percent },
  change_category: { label: "Change Category", icon: Tag },
  archive: { label: "Archive", icon: Archive },
  unarchive: { label: "Unarchive", icon: ArchiveRestore },
  delete: { label: "Delete", icon: Trash2 },
};

const emptyForm = {
  nameEn: "",
  nameAr: "",
  descriptionEn: "",
  descriptionAr: "",
  category: "",
  image: "",
  price: 0,
  forSale: false,
  stock: 0,
  discountPercent: 0,
  sortOrder: 0,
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

  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStock, setFilterStock] = useState<string>("all");
  const [filterPriceMin, setFilterPriceMin] = useState("");
  const [filterPriceMax, setFilterPriceMax] = useState("");
  const [filterArchived, setFilterArchived] = useState<string>("active");

  const [editCategoryIds, setEditCategoryIds] = useState<string[]>([]);

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/admin/products"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/admin/categories"],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof emptyForm) =>
      apiRequest("POST", "/api/admin/products", data),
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
    mutationFn: ({ id, data }: { id: string; data: typeof emptyForm }) =>
      apiRequest("PUT", `/api/admin/products/${id}`, data),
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
    mutationFn: (id: string) =>
      apiRequest("DELETE", `/api/admin/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Product deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingId(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const importMutation = useMutation({
    mutationFn: (products: unknown[]) =>
      apiRequest("POST", "/api/admin/products/import", { products }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Products imported successfully" });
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
      setTimeout(() => {
        setBulkProgress(null);
        setBulkModalOpen(false);
        setSelectedIds(new Set());
        setBulkAction(null);
        setBulkValue("");
        toast({ title: `Successfully updated ${result.affected} products` });
      }, 500);
    },
    onError: (err: Error) => {
      setBulkProgress(null);
      toast({ title: "Bulk action failed", description: err.message, variant: "destructive" });
    },
  });

  function closeDialog() {
    setDialogOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setEditCategoryIds([]);
  }

  function openAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setEditCategoryIds([]);
    setDialogOpen(true);
  }

  async function openEdit(product: Product) {
    setForm({
      nameEn: product.nameEn,
      nameAr: product.nameAr,
      descriptionEn: product.descriptionEn ?? "",
      descriptionAr: product.descriptionAr ?? "",
      category: product.category,
      image: product.image ?? "",
      price: product.price ?? 0,
      forSale: product.forSale ?? false,
      stock: product.stock ?? 0,
      discountPercent: product.discountPercent ?? 0,
      sortOrder: product.sortOrder ?? 0,
    });
    setEditingId(product.id);
    try {
      const res = await apiRequest("GET", `/api/admin/products/${product.id}/categories`);
      const catIds = await res.json();
      setEditCategoryIds(catIds);
    } catch {
      setEditCategoryIds([]);
    }
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!form.nameEn || !form.nameAr || !form.category) {
      toast({ title: "Please fill required fields", variant: "destructive" });
      return;
    }
    if (form.forSale && (!form.price || form.price <= 0)) {
      toast({ title: "Price must be greater than 0 for products marked as 'For Sale'", variant: "destructive" });
      return;
    }
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: form });
    } else {
      createMutation.mutate(form);
    }
  }

  function handleExport() {
    window.open("/api/admin/products/export", "_blank");
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target?.result as string);
        const arr = Array.isArray(json) ? json : json.products;
        if (!Array.isArray(arr)) throw new Error("Invalid format");
        importMutation.mutate(arr);
      } catch {
        toast({ title: "Invalid JSON file", variant: "destructive" });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    const filteredIds = new Set(filtered.map((p) => p.id));
    const allSelected = filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(filteredIds);
    }
  }

  function openBulkModal(action: BulkAction) {
    setBulkAction(action);
    setBulkValue("");
    setBulkModalOpen(true);
  }

  function executeBulkAction() {
    if (!bulkAction || selectedIds.size === 0) return;
    const productIds = Array.from(selectedIds);

    let value: unknown;
    switch (bulkAction) {
      case "update_stock":
        value = parseInt(bulkValue) || 0;
        break;
      case "update_price":
        value = Math.round((parseFloat(bulkValue) || 0) * 100);
        break;
      case "set_discount":
        value = parseInt(bulkValue) || 0;
        if ((value as number) < 0 || (value as number) > 100) {
          toast({ title: "Discount must be between 0 and 100", variant: "destructive" });
          return;
        }
        break;
      case "change_category":
        value = bulkValue;
        if (!value) {
          toast({ title: "Please select a category", variant: "destructive" });
          return;
        }
        break;
      case "delete":
      case "archive":
      case "unarchive":
        value = null;
        break;
    }

    setBulkProgress(30);
    bulkMutation.mutate({ action: bulkAction, productIds, value });
  }

  function toggleEditCategory(catId: string) {
    setEditCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  }

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch = !q || p.nameEn.toLowerCase().includes(q) || p.nameAr.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const matchesCategory = filterCategory === "all" || p.category === filterCategory;
      const matchesStock = filterStock === "all" || (filterStock === "in_stock" ? (p.stock ?? 0) > 0 : (p.stock ?? 0) === 0);
      const matchesArchived = filterArchived === "all" || (filterArchived === "active" ? !p.archived : !!p.archived);
      const minPrice = filterPriceMin ? parseFloat(filterPriceMin) * 100 : null;
      const maxPrice = filterPriceMax ? parseFloat(filterPriceMax) * 100 : null;
      const matchesPrice = (!minPrice || (p.price ?? 0) >= minPrice) && (!maxPrice || (p.price ?? 0) <= maxPrice);
      return matchesSearch && matchesCategory && matchesStock && matchesArchived && matchesPrice;
    });
  }, [products, search, filterCategory, filterStock, filterArchived, filterPriceMin, filterPriceMax]);

  const selectedProducts = useMemo(() => products.filter((p) => selectedIds.has(p.id)), [products, selectedIds]);
  const isMutating = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="p-6 space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold" data-testid="text-admin-products-title">
          Products Management
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={openAdd} data-testid="button-add-product">
            <Plus className="mr-2 h-4 w-4" />
            Add Product
          </Button>
          <Button variant="outline" onClick={handleExport} data-testid="button-export-products">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" onClick={handleImportClick} data-testid="button-import-products">
            <Upload className="mr-2 h-4 w-4" />
            Import
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-products"
          />
        </div>
        <div className="min-w-[140px]">
          <Label className="text-xs text-muted-foreground mb-1 block">Category</Label>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger data-testid="filter-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[130px]">
          <Label className="text-xs text-muted-foreground mb-1 block">Stock Status</Label>
          <Select value={filterStock} onValueChange={setFilterStock}>
            <SelectTrigger data-testid="filter-stock">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="in_stock">In Stock</SelectItem>
              <SelectItem value="out_of_stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[100px]">
          <Label className="text-xs text-muted-foreground mb-1 block">Status</Label>
          <Select value={filterArchived} onValueChange={setFilterArchived}>
            <SelectTrigger data-testid="filter-archived">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-1">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Min Price</Label>
            <Input
              type="number"
              placeholder="0"
              value={filterPriceMin}
              onChange={(e) => setFilterPriceMin(e.target.value)}
              className="w-20"
              data-testid="filter-price-min"
            />
          </div>
          <span className="pb-2 text-muted-foreground">–</span>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Max Price</Label>
            <Input
              type="number"
              placeholder="∞"
              value={filterPriceMax}
              onChange={(e) => setFilterPriceMax(e.target.value)}
              className="w-20"
              data-testid="filter-price-max"
            />
          </div>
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
                    <Checkbox
                      checked={filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id))}
                      onCheckedChange={toggleSelectAll}
                      data-testid="checkbox-select-all"
                    />
                  </TableHead>
                  <TableHead>Name (EN)</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground">
                      No products found
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((product) => (
                    <TableRow
                      key={product.id}
                      data-testid={`row-product-${product.id}`}
                      className={product.archived ? "opacity-60" : ""}
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(product.id)}
                          onCheckedChange={() => toggleSelect(product.id)}
                          data-testid={`checkbox-product-${product.id}`}
                        />
                      </TableCell>
                      <TableCell data-testid={`text-product-name-en-${product.id}`}>
                        <div>
                          <span className="font-medium">{product.nameEn}</span>
                          <span className="block text-xs text-muted-foreground" dir="rtl">{product.nameAr}</span>
                        </div>
                      </TableCell>
                      <TableCell data-testid={`text-product-category-${product.id}`}>
                        {product.category}
                      </TableCell>
                      <TableCell>
                        {product.forSale ? (
                          <Badge className="gap-1" data-testid={`badge-for-sale-${product.id}`}>
                            <ShoppingCart className="h-3 w-3" /> For Sale
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="gap-1" data-testid={`badge-browse-${product.id}`}>
                            <BookOpen className="h-3 w-3" /> Browse Only
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {product.price ? (
                          <div>
                            <span>{(product.price / 100).toFixed(2)} JOD</span>
                            {(product.discountPercent ?? 0) > 0 && (
                              <span className="block text-xs text-green-600">
                                {((product.price * (100 - (product.discountPercent ?? 0))) / 10000).toFixed(2)} JOD after discount
                              </span>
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
                          <Badge variant="outline" className="text-green-600 border-green-300 gap-1">
                            <Percent className="h-3 w-3" />
                            {product.discountPercent}% OFF
                          </Badge>
                        ) : "—"}
                      </TableCell>
                      <TableCell>
                        {product.archived ? (
                          <Badge variant="outline" className="text-orange-600 border-orange-300 gap-1">
                            <Archive className="h-3 w-3" /> Archived
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-green-600 border-green-300">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEdit(product)}
                            data-testid={`button-edit-product-${product.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setDeletingId(product.id);
                              setDeleteDialogOpen(true);
                            }}
                            data-testid={`button-delete-product-${product.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t shadow-lg z-50 px-6 py-3 flex items-center justify-between gap-4" data-testid="bulk-action-bar">
          <div className="flex items-center gap-3">
            <CheckSquare className="h-5 w-5 text-primary" />
            <span className="font-medium" data-testid="text-selected-count">
              {selectedIds.size} product{selectedIds.size > 1 ? "s" : ""} selected
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds(new Set())}
              data-testid="button-clear-selection"
            >
              <X className="h-4 w-4 mr-1" /> Clear
            </Button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button data-testid="button-bulk-actions">
                Actions <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(Object.entries(BULK_ACTION_LABELS) as [BulkAction, typeof BULK_ACTION_LABELS[BulkAction]][]).map(([action, { label, icon: Icon }]) => (
                <DropdownMenuItem
                  key={action}
                  onClick={() => openBulkModal(action)}
                  className={action === "delete" ? "text-destructive" : ""}
                  data-testid={`bulk-action-${action}`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="nameEn">Name (EN) *</Label>
                <Input id="nameEn" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} data-testid="input-product-name-en" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nameAr">Name (AR) *</Label>
                <Input id="nameAr" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} dir="rtl" data-testid="input-product-name-ar" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="descriptionEn">Description (EN)</Label>
                <Input id="descriptionEn" value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} data-testid="input-product-description-en" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="descriptionAr">Description (AR)</Label>
                <Input id="descriptionAr" value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} dir="rtl" data-testid="input-product-description-ar" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Primary Category *</Label>
              <Select value={form.category} onValueChange={(val) => setForm({ ...form, category: val })}>
                <SelectTrigger data-testid="select-product-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                        <button onClick={() => toggleEditCategory(catId)} className="ml-0.5 hover:bg-muted rounded-full p-0.5" data-testid={`remove-category-${catId}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ) : null;
                  })}
                  {editCategoryIds.length === 0 && (
                    <span className="text-xs text-muted-foreground">No additional categories assigned</span>
                  )}
                </div>
                <div className="border rounded-md p-2 max-h-32 overflow-y-auto space-y-1">
                  {categories.map((cat) => (
                    <label key={cat.id} className="flex items-center gap-2 py-0.5 px-1 rounded hover:bg-muted cursor-pointer text-sm">
                      <Checkbox
                        checked={editCategoryIds.includes(cat.id)}
                        onCheckedChange={() => toggleEditCategory(cat.id)}
                        data-testid={`checkbox-category-${cat.id}`}
                      />
                      <span>{cat.nameEn}</span>
                      {cat.parentId && <span className="text-xs text-muted-foreground">(sub)</span>}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="image">Image URL</Label>
              <Input id="image" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} data-testid="input-product-image" />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="forSale" className="font-medium">Available for Sale</Label>
                <p className="text-xs text-muted-foreground">Enable this to show "Add to Cart" on the shop.</p>
              </div>
              <Switch id="forSale" checked={form.forSale} onCheckedChange={(checked) => setForm({ ...form, forSale: checked })} data-testid="switch-for-sale" />
            </div>
            {form.forSale && (
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="price">Price (JOD) *</Label>
                  <Input
                    id="price" type="number" step="0.01" min="0"
                    value={form.price ? (form.price / 100).toFixed(2) : ""}
                    onChange={(e) => setForm({ ...form, price: Math.round(parseFloat(e.target.value || "0") * 100) })}
                    placeholder="0.00" data-testid="input-product-price"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stock">Stock</Label>
                  <Input
                    id="stock" type="number" min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })}
                    data-testid="input-product-stock"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discountPercent">Discount %</Label>
                  <Input
                    id="discountPercent" type="number" min="0" max="100"
                    value={form.discountPercent}
                    onChange={(e) => setForm({ ...form, discountPercent: parseInt(e.target.value) || 0 })}
                    data-testid="input-product-discount"
                  />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="sortOrder">Sort Order</Label>
              <Input
                id="sortOrder" type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })}
                data-testid="input-product-sort-order"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isMutating} data-testid="button-submit-product">
              {isMutating ? "Saving..." : editingId ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">Are you sure you want to delete this product? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deletingId && deleteMutation.mutate(deletingId)} disabled={deleteMutation.isPending} data-testid="button-confirm-delete-product">
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkModalOpen} onOpenChange={(open) => { if (!open && !bulkMutation.isPending) { setBulkModalOpen(false); setBulkAction(null); setBulkValue(""); setBulkProgress(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {bulkAction && (() => { const Icon = BULK_ACTION_LABELS[bulkAction].icon; return <Icon className="h-5 w-5" />; })()}
              {bulkAction && BULK_ACTION_LABELS[bulkAction].label}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {bulkAction === "update_stock" && (
              <div className="space-y-2">
                <Label>New Stock Value</Label>
                <Input type="number" min="0" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} placeholder="Enter stock quantity" data-testid="input-bulk-stock" />
              </div>
            )}
            {bulkAction === "update_price" && (
              <div className="space-y-2">
                <Label>New Price (JOD)</Label>
                <Input type="number" step="0.01" min="0" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} placeholder="0.00" data-testid="input-bulk-price" />
              </div>
            )}
            {bulkAction === "set_discount" && (
              <div className="space-y-2">
                <Label>Discount Percentage</Label>
                <Input type="number" min="0" max="100" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} placeholder="e.g. 20" data-testid="input-bulk-discount" />
              </div>
            )}
            {bulkAction === "change_category" && (
              <div className="space-y-2">
                <Label>New Category</Label>
                <Select value={bulkValue} onValueChange={setBulkValue}>
                  <SelectTrigger data-testid="select-bulk-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {(bulkAction === "delete" || bulkAction === "archive" || bulkAction === "unarchive") && (
              <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5 shrink-0" />
                <p className="text-sm">
                  {bulkAction === "delete"
                    ? "This will permanently delete the selected products. This cannot be undone."
                    : bulkAction === "archive"
                    ? "The selected products will be hidden from the public store."
                    : "The selected products will be made visible on the public store again."}
                </p>
              </div>
            )}

            <div className="border rounded-md p-3">
              <p className="text-xs font-medium text-muted-foreground mb-2">
                Affected Products ({selectedProducts.length}):
              </p>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {selectedProducts.map((p) => (
                  <div key={p.id} className="text-sm flex items-center gap-2" data-testid={`bulk-preview-${p.id}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                    {p.nameEn}
                    <span className="text-muted-foreground text-xs">({p.category})</span>
                  </div>
                ))}
              </div>
            </div>

            {bulkProgress !== null && (
              <div className="space-y-1">
                <Progress value={bulkProgress} className="h-2" />
                <p className="text-xs text-muted-foreground text-center">
                  {bulkProgress < 100 ? "Processing..." : "Complete!"}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBulkModalOpen(false); setBulkAction(null); setBulkValue(""); setBulkProgress(null); }} disabled={bulkMutation.isPending}>
              Cancel
            </Button>
            <Button
              variant={bulkAction === "delete" ? "destructive" : "default"}
              onClick={executeBulkAction}
              disabled={bulkMutation.isPending}
              data-testid="button-apply-bulk"
            >
              {bulkMutation.isPending ? "Applying..." : "Apply Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
