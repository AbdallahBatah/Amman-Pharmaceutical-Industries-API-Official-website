import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Package, Newspaper, Mail, Shield, Briefcase, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const statCards = [
  { key: "products", label: "Products", icon: Package, href: "/admin/products", testId: "text-stat-products" },
  { key: "news", label: "News Articles", icon: Newspaper, href: "/admin/news", testId: "text-stat-news" },
  { key: "messages", label: "Contact Messages", icon: Mail, href: "/admin/contact-messages", testId: "text-stat-messages" },
  { key: "safetyReports", label: "Safety Reports", icon: Shield, href: "/admin/safety-reports", testId: "text-stat-safetyReports" },
  { key: "jobApplications", label: "Job Applications", icon: Briefcase, href: "/admin/job-applications", testId: "text-stat-jobApplications" },
  { key: "users", label: "Users", icon: Users, href: "/admin/users", testId: "text-stat-users" },
] as const;

export default function AdminDashboard() {
  const { data, isLoading } = useQuery<Record<string, number>>({
    queryKey: ["/api/admin/stats"],
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {statCards.map(({ key, label, icon: Icon, href, testId }) => (
          <Link key={key} href={href} data-testid={`link-${key}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex flex-col items-center gap-2 p-6">
                <Icon className="h-8 w-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{label}</span>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <span className="text-3xl font-bold" data-testid={testId}>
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
