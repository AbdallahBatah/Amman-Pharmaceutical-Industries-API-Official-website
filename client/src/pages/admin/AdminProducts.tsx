import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Pencil, Trash2, Plus, Download, Upload, Search, ShoppingCart, BookOpen } from "lucide-react";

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

const emptyForm = {
  nameEn: "",
  nameAr: "",
  descriptionEn: "",
  descriptionAr: "",
  category: "",
  image: "",
  price: 0,
  forSale: false,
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

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/admin/products"],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof emptyForm) =>
      apiRequest("POST", "/api/admin/products", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Product created successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof emptyForm }) =>
      apiRequest("PUT", `/api/admin/products/${id}`, data),
    onSuccess: () => {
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

  function closeDialog() {
    setDialogOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function openAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setForm({
      nameEn: product.nameEn,
      nameAr: product.nameAr,
      descriptionEn: product.descriptionEn ?? "",
      descriptionAr: product.descriptionAr ?? "",
      category: product.category,
      image: product.image ?? "",
      price: product.price ?? 0,
      forSale: product.forSale ?? false,
      sortOrder: product.sortOrder ?? 0,
    });
    setEditingId(product.id);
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

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.nameEn.toLowerCase().includes(q) ||
      p.nameAr.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const isMutating = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="p-6 space-y-6">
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

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-products"
        />
      </div>

      <Card>
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading products...</div>
        ) : (
          <Table data-testid="table-products">
            <TableHeader>
              <TableRow>
                <TableHead>Name (EN)</TableHead>
                <TableHead>Name (AR)</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((product) => (
                  <TableRow key={product.id} data-testid={`row-product-${product.id}`}>
                    <TableCell data-testid={`text-product-name-en-${product.id}`}>
                      {product.nameEn}
                    </TableCell>
                    <TableCell data-testid={`text-product-name-ar-${product.id}`}>
                      {product.nameAr}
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
                      {product.forSale && product.price
                        ? `${(product.price / 100).toFixed(2)} JOD`
                        : "—"}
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
        )}
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nameEn">Name (EN) *</Label>
              <Input
                id="nameEn"
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                data-testid="input-product-name-en"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nameAr">Name (AR) *</Label>
              <Input
                id="nameAr"
                value={form.nameAr}
                onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                data-testid="input-product-name-ar"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="descriptionEn">Description (EN)</Label>
              <Input
                id="descriptionEn"
                value={form.descriptionEn}
                onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                data-testid="input-product-description-en"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="descriptionAr">Description (AR)</Label>
              <Input
                id="descriptionAr"
                value={form.descriptionAr}
                onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                data-testid="input-product-description-ar"
              />
            </div>
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select
                value={form.category}
                onValueChange={(val) => setForm({ ...form, category: val })}
              >
                <SelectTrigger data-testid="select-product-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="image">Image URL</Label>
              <Input
                id="image"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                data-testid="input-product-image"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="forSale" className="font-medium">Available for Sale</Label>
                <p className="text-xs text-muted-foreground">
                  Enable this to show "Add to Cart" on the shop. Otherwise it will appear as browse-only.
                </p>
              </div>
              <Switch
                id="forSale"
                checked={form.forSale}
                onCheckedChange={(checked) => setForm({ ...form, forSale: checked })}
                data-testid="switch-for-sale"
              />
            </div>
            {form.forSale && (
              <div className="space-y-2">
                <Label htmlFor="price">Price (JOD) *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price ? (form.price / 100).toFixed(2) : ""}
                  onChange={(e) => setForm({ ...form, price: Math.round(parseFloat(e.target.value || "0") * 100) })}
                  placeholder="0.00"
                  data-testid="input-product-price"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="sortOrder">Sort Order</Label>
              <Input
                id="sortOrder"
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })}
                data-testid="input-product-sort-order"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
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
          <p className="text-muted-foreground">
            Are you sure you want to delete this product? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingId && deleteMutation.mutate(deletingId)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-product"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
