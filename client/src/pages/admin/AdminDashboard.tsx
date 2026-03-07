import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Package, Newspaper, Mail, Shield, Briefcase, Users,
  ShoppingCart, UserCheck, Ticket, FolderTree,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const statCards = [
  { key: "orders", label: "Orders", icon: ShoppingCart, href: "/admin/orders" },
  { key: "customers", label: "Customers", icon: UserCheck, href: "/admin/customers" },
  { key: "products", label: "Products", icon: Package, href: "/admin/products" },
  { key: "categories", label: "Categories", icon: FolderTree, href: "/admin/categories" },
  { key: "coupons", label: "Coupons", icon: Ticket, href: "/admin/coupons" },
  { key: "news", label: "News Articles", icon: Newspaper, href: "/admin/news" },
  { key: "messages", label: "Messages", icon: Mail, href: "/admin/contact-messages" },
  { key: "safetyReports", label: "Safety Reports", icon: Shield, href: "/admin/safety-reports" },
  { key: "jobApplications", label: "Applications", icon: Briefcase, href: "/admin/job-applications" },
  { key: "users", label: "Users", icon: Users, href: "/admin/users" },
] as const;

export default function AdminDashboard() {
  const { data, isLoading } = useQuery<Record<string, number>>({
    queryKey: ["/api/admin/stats"],
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Dashboard</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map(({ key, label, icon: Icon, href }) => (
          <Link key={key} href={href} data-testid={`link-${key}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex flex-col items-center gap-2 p-4">
                <Icon className="h-6 w-6 text-muted-foreground" />
                <span className="text-xs text-muted-foreground text-center">{label}</span>
                {isLoading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <span className="text-2xl font-bold" data-testid={`text-stat-${key}`}>
                    {data?.[key] ?? 0}
                  </span>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
