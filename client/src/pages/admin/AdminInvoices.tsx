import { useQuery } from "@tanstack/react-query";
import type { Order } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText } from "lucide-react";
import { generateInvoicePDF } from "@/lib/generateInvoice";

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  processing: "secondary",
  completed: "default",
  cancelled: "destructive",
};

function fmt(cents: number | null | undefined) {
  if (!cents) return "JD 0.00";
  return `JD ${(cents / 100).toFixed(2)}`;
}

export default function AdminInvoices() {
  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["/api/admin/orders"],
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold" data-testid="text-admin-invoices-title">Invoices</h1>

      <Card>
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading orders...</div>
        ) : (
          <Table data-testid="table-invoices">
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Invoice</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    No orders found
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => {
                  const items = Array.isArray(order.items) ? order.items : [];
                  return (
                    <TableRow key={order.id} data-testid={`row-invoice-${order.id}`}>
                      <TableCell className="font-mono text-xs" data-testid={`text-invoice-id-${order.id}`}>
                        #{order.id.slice(0, 8).toUpperCase()}
                      </TableCell>
                      <TableCell data-testid={`text-invoice-customer-${order.id}`}>
                        <div className="font-medium">{order.customerName}</div>
                        {order.customerEmail && (
                          <div className="text-xs text-muted-foreground">{order.customerEmail}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">{order.customerPhone ?? "—"}</TableCell>
                      <TableCell className="text-sm">
                        {order.date ? new Date(order.date).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell className="text-sm">{items.length} item{items.length !== 1 ? "s" : ""}</TableCell>
                      <TableCell className="font-medium">{fmt(order.total)}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[order.status] ?? "outline"} data-testid={`badge-invoice-status-${order.id}`}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => generateInvoicePDF(order)}
                          className="gap-1.5"
                          data-testid={`button-generate-invoice-${order.id}`}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Print
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
