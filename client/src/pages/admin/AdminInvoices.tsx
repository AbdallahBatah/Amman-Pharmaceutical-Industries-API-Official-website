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

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  processing: "secondary",
  completed: "default",
  cancelled: "destructive",
};

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function generateInvoicePDF(order: Order) {
  const w = window.open("", "_blank");
  if (!w) return;

  const name = escapeHtml(order.customerName);
  const email = order.customerEmail ? escapeHtml(order.customerEmail) : "";

  const html = `<!DOCTYPE html>
<html><head><title>Invoice - ${order.id.slice(0, 8)}</title>
<style>
  body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
  .header h1 { font-size: 28px; margin: 0; }
  .header .meta { text-align: right; }
  .meta p { margin: 4px 0; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  th, td { border: 1px solid #ddd; padding: 10px 12px; text-align: left; }
  th { background: #f5f5f5; }
  .total-row td { font-weight: bold; font-size: 16px; }
  .footer { margin-top: 40px; font-size: 12px; color: #888; text-align: center; }
  @media print { body { margin: 20px; } }
</style></head><body>
  <div class="header">
    <div>
      <h1>INVOICE</h1>
      <p style="color:#666;">Invoice for Order</p>
    </div>
    <div class="meta">
      <p><strong>Invoice #:</strong> ${order.id.slice(0, 8).toUpperCase()}</p>
      <p><strong>Date:</strong> ${order.date ? new Date(order.date).toLocaleDateString() : new Date().toLocaleDateString()}</p>
      <p><strong>Status:</strong> ${order.status.toUpperCase()}</p>
    </div>
  </div>
  <div style="margin-bottom:20px;">
    <h3 style="margin-bottom:8px;">Bill To:</h3>
    <p style="margin:2px 0;">${name}</p>
    ${email ? `<p style="margin:2px 0;">${email}</p>` : ""}
  </div>
  <table>
    <thead><tr><th>Description</th><th>Amount</th></tr></thead>
    <tbody>
      <tr><td>Order Total</td><td>$${order.total.toLocaleString()}</td></tr>
      <tr class="total-row"><td>Total Due</td><td>$${order.total.toLocaleString()}</td></tr>
    </tbody>
  </table>
  <div class="footer">
    <p>Thank you for your business.</p>
  </div>
  <script>window.onload=function(){window.print();}</script>
</body></html>`;

  w.document.write(html);
  w.document.close();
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
                <TableHead>Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Invoice</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    No orders found
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow key={order.id} data-testid={`row-invoice-${order.id}`}>
                    <TableCell className="font-mono text-xs" data-testid={`text-invoice-id-${order.id}`}>
                      {order.id.slice(0, 8)}...
                    </TableCell>
                    <TableCell data-testid={`text-invoice-customer-${order.id}`}>
                      {order.customerName}
                    </TableCell>
                    <TableCell>
                      {order.date ? new Date(order.date).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell>${order.total.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[order.status] ?? "outline"} data-testid={`badge-invoice-status-${order.id}`}>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => generateInvoicePDF(order)}
                        data-testid={`button-generate-invoice-${order.id}`}
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
