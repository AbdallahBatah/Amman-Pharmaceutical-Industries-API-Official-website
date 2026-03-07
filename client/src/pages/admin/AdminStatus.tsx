import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Database, CheckCircle, AlertCircle } from "lucide-react";

export default function AdminStatus() {
  const { data: stats, isLoading, isError } = useQuery<Record<string, number>>({
    queryKey: ["/api/admin/stats"],
  });

  const dbConnected = !isError && !!stats;

  const tables = [
    { label: "Products", key: "products" },
    { label: "News Articles", key: "news" },
    { label: "Contact Messages", key: "messages" },
    { label: "Safety Reports", key: "safetyReports" },
    { label: "Job Applications", key: "jobApplications" },
    { label: "Users", key: "users" },
    { label: "Orders", key: "orders" },
    { label: "Customers", key: "customers" },
    { label: "Coupons", key: "coupons" },
    { label: "Categories", key: "categories" },
  ];

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold" data-testid="text-admin-status-title">System Status</h1>

      <Card>
        <CardContent className="flex items-center gap-4 p-6">
          <Database className="h-8 w-8 text-muted-foreground" />
          <div className="flex-1">
            <p className="font-medium">Database Connection</p>
            <p className="text-sm text-muted-foreground">PostgreSQL</p>
          </div>
          {isLoading ? (
            <Skeleton className="h-6 w-20" />
          ) : dbConnected ? (
            <Badge variant="default" data-testid="badge-db-status">
              <CheckCircle className="mr-1 h-3 w-3" />
              Connected
            </Badge>
          ) : (
            <Badge variant="destructive" data-testid="badge-db-status">
              <AlertCircle className="mr-1 h-3 w-3" />
              Disconnected
            </Badge>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Table Record Counts</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {tables.map(({ label, key }) => (
            <Card key={key}>
              <CardContent className="flex flex-col items-center gap-2 p-4">
                <span className="text-sm text-muted-foreground">{label}</span>
                {isLoading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <span className="text-2xl font-bold" data-testid={`text-status-count-${key}`}>
                    {stats?.[key] ?? 0}
                  </span>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
