import { useQuery } from "@tanstack/react-query";
import type { Order } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ShoppingCart, DollarSign, Users, Package } from "lucide-react";

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  processing: "secondary",
  completed: "default",
  cancelled: "destructive",
};

export default function AdminReports() {
  const { data: stats, isLoading: statsLoading } = useQuery<Record<string, number>>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ["/api/admin/orders"],
  });

  const totalRevenue = orders.reduce((sum, o) => sum + (o.status === "completed" ? o.total : 0), 0);
  const recentOrders = orders.slice(0, 10);

  const summaryCards = [
    { label: "Total Orders", value: stats?.orders ?? 0, icon: ShoppingCart, testId: "text-report-orders" },
    { label: "Revenue", value: `$${totalRevenue.toLocaleString()}`, icon: DollarSign, testId: "text-report-revenue" },
    { label: "Customers", value: stats?.customers ?? 0, icon: Users, testId: "text-report-customers" },
    { label: "Products", value: stats?.products ?? 0, icon: Package, testId: "text-report-products" },
  ];

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold" data-testid="text-admin-reports-title">Reports</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {summaryCards.map(({ label, value, icon: Icon, testId }) => (
          <Card key={label}>
            <CardContent className="flex flex-col items-center gap-2 p-6">
              <Icon className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{label}</span>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <span className="text-3xl font-bold" data-testid={testId}>{value}</span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Recent Orders</h2>
        <Card>
          {ordersLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading orders...</div>
          ) : (
            <Table data-testid="table-recent-orders">
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No orders found
                    </TableCell>
                  </TableRow>
                ) : (
                  recentOrders.map((order) => (
                    <TableRow key={order.id} data-testid={`row-report-order-${order.id}`}>
                      <TableCell className="font-mono text-xs" data-testid={`text-report-order-id-${order.id}`}>
                        {order.id.slice(0, 8)}...
                      </TableCell>
                      <TableCell data-testid={`text-report-order-customer-${order.id}`}>
                        {order.customerName}
                      </TableCell>
                      <TableCell>
                        {order.date ? new Date(order.date).toLocaleDateString() : "-"}
                      </TableCell>
                      <TableCell>${order.total.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[order.status] ?? "outline"} data-testid={`badge-report-order-status-${order.id}`}>
                          {order.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
