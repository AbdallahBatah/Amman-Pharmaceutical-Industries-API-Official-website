import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Order } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Download, RotateCcw, Search, XCircle } from "lucide-react";

const STATUS_OPTIONS = ["pending", "processing", "completed", "cancelled"] as const;

const STATUS_VARIANT: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

const emptyForm = {
  customerName: "",
  customerEmail: "",
  total: 0,
  status: "pending",
};

export default function AdminOrders() {
  const { toast } = useToast();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [permanentDeleteDialogOpen, setPermanentDeleteDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const isTrash = tab === "trash";

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: [isTrash ? "/api/admin/orders?trash=1" : "/api/admin/orders"],
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof emptyForm) =>
      apiRequest("POST", "/api/admin/orders", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      toast({ title: "Order created successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof emptyForm }) =>
      apiRequest("PUT", `/api/admin/orders/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      toast({ title: "Order updated successfully" });
      closeDialog();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const softDeleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("DELETE", `/api/admin/orders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      toast({ title: "Order moved to trash" });
      setDeleteDialogOpen(false);
      setDeletingId(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("POST", `/api/admin/orders/${id}/restore`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      toast({ title: "Order restored" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const permanentDeleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("DELETE", `/api/admin/orders/${id}/permanent`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      toast({ title: "Order permanently deleted" });
      setPermanentDeleteDialogOpen(false);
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

  function openEdit(order: Order) {
    setForm({
      customerName: order.customerName,
      customerEmail: order.customerEmail ?? "",
      total: order.total,
      status: order.status,
    });
    setEditingId(order.id);
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!form.customerName) {
      toast({ title: "Customer name is required", variant: "destructive" });
      return;
    }
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: form });
    } else {
      createMutation.mutate(form);
    }
  }

  function handleExport() {
    window.open("/api/admin/orders/export", "_blank");
  }

  const filtered = orders.filter((o) => {
    const q = search.toLowerCase();
    return (
      o.customerName.toLowerCase().includes(q) ||
      (o.customerEmail ?? "").toLowerCase().includes(q) ||
      o.status.toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q)
    );
  });

  const isMutating = createMutation.isPending || updateMutation.isPending;

  function renderTable(items: Order[]) {
    if (isLoading) {
      return (
        <div className="p-6 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      );
    }

    return (
      <Table data-testid="table-orders">
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                {isTrash ? "Trash is empty" : "No orders found"}
              </TableCell>
            </TableRow>
          ) : (
            items.map((order) => (
              <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                <TableCell data-testid={`text-order-id-${order.id}`} className="font-mono text-sm">
                  {order.id.slice(0, 8)}
                </TableCell>
                <TableCell data-testid={`text-order-customer-${order.id}`}>
                  <div>{order.customerName}</div>
                  {order.customerEmail && (
                    <div className="text-sm text-muted-foreground">{order.customerEmail}</div>
                  )}
                </TableCell>
                <TableCell data-testid={`text-order-date-${order.id}`}>
                  {order.date ? new Date(order.date).toLocaleDateString() : "-"}
                </TableCell>
                <TableCell data-testid={`text-order-total-${order.id}`}>
                  ${(order.total / 100).toFixed(2)}
                </TableCell>
                <TableCell data-testid={`text-order-status-${order.id}`}>
                  <Badge
                    variant="outline"
                    className={`no-default-hover-elevate no-default-active-elevate ${STATUS_VARIANT[order.status] ?? ""}`}
                  >
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap justify-end gap-1">
                    {isTrash ? (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => restoreMutation.mutate(order.id)}
                          disabled={restoreMutation.isPending}
                          data-testid={`button-restore-order-${order.id}`}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setDeletingId(order.id);
                            setPermanentDeleteDialogOpen(true);
                          }}
                          data-testid={`button-permanent-delete-order-${order.id}`}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEdit(order)}
                          data-testid={`button-edit-order-${order.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setDeletingId(order.id);
                            setDeleteDialogOpen(true);
                          }}
                          data-testid={`button-delete-order-${order.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold" data-testid="text-admin-orders-title">
          Orders Management
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={openAdd} data-testid="button-add-order">
            <Plus className="mr-2 h-4 w-4" />
            Add Order
          </Button>
          <Button variant="outline" onClick={handleExport} data-testid="button-export-orders">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by customer, status, or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-orders"
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-orders-all">All</TabsTrigger>
          <TabsTrigger value="trash" data-testid="tab-orders-trash">Trash</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <Card>{renderTable(filtered)}</Card>
        </TabsContent>

        <TabsContent value="trash" className="mt-4">
          <Card>{renderTable(filtered)}</Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Order" : "Add Order"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer Name *</Label>
              <Input
                id="customerName"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                data-testid="input-order-customer-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerEmail">Customer Email</Label>
              <Input
                id="customerEmail"
                type="email"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                data-testid="input-order-customer-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="total">Total (cents)</Label>
              <Input
                id="total"
                type="number"
                value={form.total}
                onChange={(e) => setForm({ ...form, total: parseInt(e.target.value) || 0 })}
                data-testid="input-order-total"
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(val) => setForm({ ...form, status: val })}
              >
                <SelectTrigger data-testid="select-order-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} data-testid="button-cancel-order">
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isMutating} data-testid="button-submit-order">
              {isMutating ? "Saving..." : editingId ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move to Trash</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Are you sure you want to move this order to trash? You can restore it later.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingId && softDeleteMutation.mutate(deletingId)}
              disabled={softDeleteMutation.isPending}
              data-testid="button-confirm-trash-order"
            >
              {softDeleteMutation.isPending ? "Moving..." : "Move to Trash"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={permanentDeleteDialogOpen} onOpenChange={setPermanentDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Permanently Delete</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Are you sure you want to permanently delete this order? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPermanentDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingId && permanentDeleteMutation.mutate(deletingId)}
              disabled={permanentDeleteMutation.isPending}
              data-testid="button-confirm-permanent-delete-order"
            >
              {permanentDeleteMutation.isPending ? "Deleting..." : "Delete Permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
