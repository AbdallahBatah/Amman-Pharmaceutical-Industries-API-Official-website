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
import { Separator } from "@/components/ui/separator";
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
import {
  Plus, Pencil, Trash2, Download, RotateCcw, Search,
  XCircle, Eye, User, MapPin, Package, CreditCard, Truck, FileText,
} from "lucide-react";
import { generateInvoicePDF } from "@/lib/generateInvoice";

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

function fmt(cents: number | null | undefined) {
  if (!cents) return "JD 0.00";
  return `JD ${(cents / 100).toFixed(2)}`;
}

interface OrderItem {
  id?: string;
  name?: string;
  nameEn?: string;
  nameAr?: string;
  quantity?: number;
  price?: number;
  image?: string;
}

function OrderDetailDialog({ order, open, onClose }: { order: Order | null; open: boolean; onClose: () => void }) {
  if (!order) return null;

  const items: OrderItem[] = Array.isArray(order.items) ? order.items as OrderItem[] : [];

  const hasAddress = order.governorate || order.city || order.street;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Order Details
            <span className="font-mono text-sm text-muted-foreground">#{order.id.slice(0, 8).toUpperCase()}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">

          {/* Status + Date + Tracking */}
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="outline" className={`${STATUS_VARIANT[order.status] ?? ""} no-default-hover-elevate`}>
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </Badge>
            {order.date && (
              <span className="text-sm text-muted-foreground">
                {new Date(order.date).toLocaleString()}
              </span>
            )}
            {order.trackingNumber && (
              <span className="text-sm font-mono bg-muted px-2 py-0.5 rounded">
                Tracking: {order.trackingNumber}
              </span>
            )}
          </div>

          <Separator />

          {/* Customer Info */}
          <div>
            <div className="flex items-center gap-2 mb-3 font-semibold text-sm text-muted-foreground uppercase tracking-wide">
              <User className="h-4 w-4" /> Customer
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">Name: </span>
                <span className="font-medium">{order.customerName}</span>
              </div>
              {(order.firstName || order.lastName) && (
                <div>
                  <span className="text-muted-foreground">Full Name: </span>
                  <span className="font-medium">{[order.firstName, order.lastName].filter(Boolean).join(" ")}</span>
                </div>
              )}
              {order.customerEmail && (
                <div>
                  <span className="text-muted-foreground">Email: </span>
                  <a href={`mailto:${order.customerEmail}`} className="font-medium text-primary hover:underline">
                    {order.customerEmail}
                  </a>
                </div>
              )}
              {order.customerPhone && (
                <div>
                  <span className="text-muted-foreground">Phone: </span>
                  <a href={`tel:${order.customerPhone}`} className="font-medium text-primary hover:underline">
                    {order.customerPhone}
                  </a>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Delivery & Payment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center gap-2 mb-3 font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                <Truck className="h-4 w-4" /> Delivery
              </div>
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Method: </span>
                  <span className="font-medium capitalize">{order.deliveryMethod ?? "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Speed: </span>
                  <span className="font-medium capitalize">{order.deliverySpeed ?? "—"}</span>
                </div>
                {order.shippingNotes && (
                  <div>
                    <span className="text-muted-foreground">Notes: </span>
                    <span className="font-medium">{order.shippingNotes}</span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3 font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                <CreditCard className="h-4 w-4" /> Payment
              </div>
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Method: </span>
                  <span className="font-medium capitalize">{order.paymentMethod ?? "—"}</span>
                </div>
                {order.couponCode && (
                  <div>
                    <span className="text-muted-foreground">Coupon: </span>
                    <span className="font-mono font-medium text-green-700 dark:text-green-400">{order.couponCode}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Address */}
          {hasAddress && (
            <>
              <Separator />
              <div>
                <div className="flex items-center gap-2 mb-3 font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  <MapPin className="h-4 w-4" /> Shipping Address
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {order.governorate && (
                    <div><span className="text-muted-foreground">Governorate: </span><span className="font-medium">{order.governorate}</span></div>
                  )}
                  {order.city && (
                    <div><span className="text-muted-foreground">City: </span><span className="font-medium">{order.city}</span></div>
                  )}
                  {order.street && (
                    <div><span className="text-muted-foreground">Street: </span><span className="font-medium">{order.street}</span></div>
                  )}
                  {order.building && (
                    <div><span className="text-muted-foreground">Building: </span><span className="font-medium">{order.building}</span></div>
                  )}
                  {order.apartment && (
                    <div><span className="text-muted-foreground">Apartment: </span><span className="font-medium">{order.apartment}</span></div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Items */}
          {items.length > 0 && (
            <>
              <Separator />
              <div>
                <div className="flex items-center gap-2 mb-3 font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  <Package className="h-4 w-4" /> Items Ordered
                </div>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead className="text-center w-20">Qty</TableHead>
                        <TableHead className="text-right w-28">Price</TableHead>
                        <TableHead className="text-right w-28">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item, i) => (
                        <TableRow key={i}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt={item.nameEn ?? item.name ?? ""}
                                  className="h-10 w-10 object-contain rounded border bg-gray-50"
                                />
                              )}
                              <span className="font-medium text-sm">{item.nameEn ?? item.name ?? "Unknown Product"}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">{item.quantity ?? 1}</TableCell>
                          <TableCell className="text-right">{fmt(item.price)}</TableCell>
                          <TableCell className="text-right font-medium">{fmt((item.price ?? 0) * (item.quantity ?? 1))}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}

          {/* Price Breakdown */}
          <Separator />
          <div>
            <div className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Price Breakdown</div>
            <div className="space-y-1.5 text-sm max-w-xs ml-auto">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{fmt(order.subtotal)}</span>
              </div>
              {(order.shippingFee ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>{fmt(order.shippingFee)}</span>
                </div>
              )}
              {(order.tax ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{fmt(order.tax)}</span>
                </div>
              )}
              {(order.discount ?? 0) > 0 && (
                <div className="flex justify-between text-green-700 dark:text-green-400">
                  <span>Discount</span>
                  <span>- {fmt(order.discount)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-base">
                <span>Total</span>
                <span>{fmt(order.total)}</span>
              </div>
            </div>
          </div>

        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => generateInvoicePDF(order)}
            data-testid="button-invoice-from-detail"
            className="gap-2"
          >
            <FileText className="h-4 w-4" /> Print Invoice
          </Button>
          <Button variant="outline" onClick={onClose} data-testid="button-close-order-detail">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminOrders() {
  const { toast } = useToast();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [permanentDeleteDialogOpen, setPermanentDeleteDialogOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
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
      (o.customerPhone ?? "").toLowerCase().includes(q) ||
      o.status.toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q) ||
      (o.trackingNumber ?? "").toLowerCase().includes(q)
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
            <TableHead>Phone</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>Delivery</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                {isTrash ? "Trash is empty" : "No orders found"}
              </TableCell>
            </TableRow>
          ) : (
            items.map((order) => (
              <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                <TableCell data-testid={`text-order-id-${order.id}`} className="font-mono text-xs">
                  <button
                    className="hover:underline text-primary"
                    onClick={() => setDetailOrder(order)}
                    data-testid={`button-view-order-id-${order.id}`}
                  >
                    #{order.id.slice(0, 8).toUpperCase()}
                  </button>
                  {order.trackingNumber && (
                    <div className="text-xs text-muted-foreground mt-0.5">{order.trackingNumber}</div>
                  )}
                </TableCell>
                <TableCell data-testid={`text-order-customer-${order.id}`}>
                  <div className="font-medium">{order.customerName}</div>
                  {order.customerEmail && (
                    <div className="text-xs text-muted-foreground">{order.customerEmail}</div>
                  )}
                </TableCell>
                <TableCell data-testid={`text-order-phone-${order.id}`} className="text-sm">
                  {order.customerPhone ?? "—"}
                </TableCell>
                <TableCell data-testid={`text-order-date-${order.id}`} className="text-sm whitespace-nowrap">
                  {order.date ? new Date(order.date).toLocaleDateString() : "—"}
                </TableCell>
                <TableCell className="text-sm capitalize">{order.paymentMethod ?? "—"}</TableCell>
                <TableCell className="text-sm capitalize">{order.deliveryMethod ?? "—"}</TableCell>
                <TableCell data-testid={`text-order-total-${order.id}`} className="font-medium">
                  {fmt(order.total)}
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
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDetailOrder(order)}
                      title="View details"
                      data-testid={`button-view-order-${order.id}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => generateInvoicePDF(order)}
                      title="Print invoice"
                      data-testid={`button-invoice-order-${order.id}`}
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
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
          placeholder="Search by customer, phone, status, or ID..."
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
          <Card className="overflow-x-auto">{renderTable(filtered)}</Card>
        </TabsContent>

        <TabsContent value="trash" className="mt-4">
          <Card className="overflow-x-auto">{renderTable(filtered)}</Card>
        </TabsContent>
      </Tabs>

      {/* Order Detail Dialog */}
      <OrderDetailDialog
        order={detailOrder}
        open={!!detailOrder}
        onClose={() => setDetailOrder(null)}
      />

      {/* Add / Edit Dialog */}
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
