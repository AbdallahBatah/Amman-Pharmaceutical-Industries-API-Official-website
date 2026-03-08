import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Category } from "@shared/schema";
import { generateCategoryMetaTitle, generateCategoryMetaDescription } from "@shared/seo-utils";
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
import { Pencil, Trash2, Plus, Search, ChevronRight } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

const emptyForm = {
  nameEn: "",
  nameAr: "",
  slug: "",
  parentId: null as string | null,
  thumbnail: "",
  seoTitle: "",
  seoDescription: "",
  focusKeyword: "",
  sortOrder: 0,
};

function buildHierarchy(categories: Category[]) {
  const parentMap = new Map<string | null, Category[]>();
  for (const cat of categories) {
    const pid = cat.parentId ?? null;
    if (!parentMap.has(pid)) parentMap.set(pid, []);
    parentMap.get(pid)!.push(cat);
  }

  const result: { category: Category; depth: number }[] = [];
  function walk(parentId: string | null, depth: number) {
    const children = parentMap.get(parentId) ?? [];
    const sorted = [...children].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    for (const cat of sorted) {
      result.push({ category: cat, depth });
      walk(cat.id, depth + 1);
    }
  }
  walk(null, 0);
  return result;
}

export default function AdminCategories() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ["/api/admin/categories"],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof emptyForm) =>
      apiRequest("POST", "/api/admin/categories", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/categories"] });
      toast({ title: "Category created successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof emptyForm }) =>
      apiRequest("PUT", `/api/admin/categories/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/categories"] });
      toast({ title: "Category updated successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("DELETE", `/api/admin/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/categories"] });
      toast({ title: "Category deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingId(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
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

  function openEdit(cat: Category) {
    setForm({
      nameEn: cat.nameEn,
      nameAr: cat.nameAr,
      slug: cat.slug,
      parentId: cat.parentId ?? null,
      thumbnail: cat.thumbnail ?? "",
      seoTitle: cat.seoTitle ?? "",
      seoDescription: cat.seoDescription ?? "",
      focusKeyword: cat.focusKeyword ?? "",
      sortOrder: cat.sortOrder ?? 0,
    });
    setEditingId(cat.id);
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!form.nameEn || !form.nameAr || !form.slug) {
      toast({ title: "Please fill required fields", variant: "destructive" });
      return;
    }
    const payload = {
      ...form,
      parentId: form.parentId || null,
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function getParentName(parentId: string | null): string {
    if (!parentId) return "—";
    const parent = categories.find((c) => c.id === parentId);
    return parent ? parent.nameEn : "—";
  }

  const hierarchy = buildHierarchy(categories);

  const filtered = hierarchy.filter(({ category }) => {
    const q = search.toLowerCase();
    return (
      category.nameEn.toLowerCase().includes(q) ||
      category.nameAr.toLowerCase().includes(q) ||
      category.slug.toLowerCase().includes(q)
    );
  });

  const parentOptions = categories.filter((c) => c.id !== editingId);

  const isMutating = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold" data-testid="text-admin-categories-title">
          Categories Management
        </h1>
        <Button onClick={openAdd} data-testid="button-add-category">
          <Plus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or slug..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-categories"
        />
      </div>

      <Card>
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading categories...</div>
        ) : (
          <Table data-testid="table-categories">
            <TableHeader>
              <TableRow>
                <TableHead>Thumbnail</TableHead>
                <TableHead>Name (EN)</TableHead>
                <TableHead>Name (AR)</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Parent</TableHead>
                <TableHead>SEO Title</TableHead>
                <TableHead>Order</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    No categories found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(({ category, depth }) => (
                  <TableRow key={category.id} data-testid={`row-category-${category.id}`}>
                    <TableCell>
                      <Avatar className="rounded-md">
                        {category.thumbnail ? (
                          <AvatarImage src={category.thumbnail} alt={category.nameEn} />
                        ) : null}
                        <AvatarFallback className="rounded-md text-xs">
                          {category.nameEn.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell data-testid={`text-category-name-en-${category.id}`}>
                      <div className="flex flex-wrap items-center gap-1" style={{ paddingLeft: `${depth * 1.25}rem` }}>
                        {depth > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                        {category.nameEn}
                      </div>
                    </TableCell>
                    <TableCell data-testid={`text-category-name-ar-${category.id}`}>
                      {category.nameAr}
                    </TableCell>
                    <TableCell data-testid={`text-category-slug-${category.id}`}>
                      <span className="text-muted-foreground">{category.slug}</span>
                    </TableCell>
                    <TableCell data-testid={`text-category-parent-${category.id}`}>
                      {getParentName(category.parentId)}
                    </TableCell>
                    <TableCell data-testid={`text-category-seo-${category.id}`}>
                      <span className="text-muted-foreground text-sm">{category.seoTitle || "—"}</span>
                    </TableCell>
                    <TableCell data-testid={`text-category-order-${category.id}`}>
                      {category.sortOrder}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEdit(category)}
                          data-testid={`button-edit-category-${category.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setDeletingId(category.id);
                            setDeleteDialogOpen(true);
                          }}
                          data-testid={`button-delete-category-${category.id}`}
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
            <DialogTitle>{editingId ? "Edit Category" : "Add Category"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nameEn">Name (EN) *</Label>
              <Input
                id="nameEn"
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                data-testid="input-category-name-en"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nameAr">Name (AR) *</Label>
              <Input
                id="nameAr"
                value={form.nameAr}
                onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                data-testid="input-category-name-ar"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug *</Label>
              <Input
                id="slug"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="e.g. eye-care"
                data-testid="input-category-slug"
              />
            </div>
            <div className="space-y-2">
              <Label>Parent Category</Label>
              <Select
                value={form.parentId ?? "none"}
                onValueChange={(val) => setForm({ ...form, parentId: val === "none" ? null : val })}
              >
                <SelectTrigger data-testid="select-category-parent">
                  <SelectValue placeholder="No parent (top-level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No parent (top-level)</SelectItem>
                  {parentOptions.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="thumbnail">Thumbnail URL</Label>
              <Input
                id="thumbnail"
                value={form.thumbnail}
                onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
                data-testid="input-category-thumbnail"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seoTitle">SEO Title</Label>
              <Input
                id="seoTitle"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                placeholder={form.nameEn ? generateCategoryMetaTitle(form.nameEn) : "Auto-generated from category name"}
                data-testid="input-category-seo-title"
              />
              {!form.seoTitle && form.nameEn && (
                <p className="text-[10px] text-muted-foreground">Auto: {generateCategoryMetaTitle(form.nameEn)}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="seoDescription">SEO Description</Label>
              <Input
                id="seoDescription"
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                placeholder={form.nameEn ? generateCategoryMetaDescription(form.nameEn) : "Auto-generated from category name"}
                data-testid="input-category-seo-description"
              />
              {!form.seoDescription && form.nameEn && (
                <p className="text-[10px] text-muted-foreground">Auto: {generateCategoryMetaDescription(form.nameEn)}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="focusKeyword">Focus Keyword</Label>
              <Input
                id="focusKeyword"
                value={form.focusKeyword}
                onChange={(e) => setForm({ ...form, focusKeyword: e.target.value })}
                placeholder={form.nameEn ? form.nameEn.toLowerCase() : "Primary keyword"}
                data-testid="input-category-focus-keyword"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sortOrder">Sort Order</Label>
              <Input
                id="sortOrder"
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })}
                data-testid="input-category-sort-order"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isMutating} data-testid="button-submit-category">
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
            Are you sure you want to delete this category? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingId && deleteMutation.mutate(deletingId)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-category"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
