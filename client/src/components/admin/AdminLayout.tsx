import { useState } from "react";
import { Link, useLocation, Redirect } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  LayoutDashboard,
  Package,
  Newspaper,
  Mail,
  Shield,
  Briefcase,
  Users,
  LogOut,
  Menu,
  ShoppingCart,
  UserCheck,
  Ticket,
  BarChart3,
  Settings,
  Activity,
  FileText,
  FolderTree,
  Truck,
  Globe,
  Image,
  Award,
} from "lucide-react";

interface AdminUser {
  id: number;
  username: string;
  role: string;
}

interface NavItem {
  title: string;
  icon: any;
  href: string;
  superAdminOnly?: boolean;
  section?: string;
}

const navItems: NavItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, href: "/admin", section: "Main" },
  { title: "Orders", icon: ShoppingCart, href: "/admin/orders", section: "Commerce" },
  { title: "Customers", icon: UserCheck, href: "/admin/customers", section: "Commerce" },
  { title: "Coupons", icon: Ticket, href: "/admin/coupons", section: "Commerce" },
  { title: "Invoices", icon: FileText, href: "/admin/invoices", section: "Commerce" },
  { title: "Shipping", icon: Truck, href: "/admin/shipping", section: "Commerce" },
  { title: "Products", icon: Package, href: "/admin/products", section: "Content" },
  { title: "Categories", icon: FolderTree, href: "/admin/categories", section: "Content" },
  { title: "Markets", icon: Globe, href: "/admin/markets", section: "Content" },
  { title: "Page Images", icon: Image, href: "/admin/page-images", section: "Content" },
  { title: "Certifications", icon: Award, href: "/admin/certifications", section: "Content" },
  { title: "News", icon: Newspaper, href: "/admin/news", section: "Content" },
  { title: "Messages", icon: Mail, href: "/admin/contact-messages", section: "Submissions" },
  { title: "Safety Reports", icon: Shield, href: "/admin/safety-reports", section: "Submissions" },
  { title: "Job Applications", icon: Briefcase, href: "/admin/job-applications", section: "Submissions" },
  { title: "Reports", icon: BarChart3, href: "/admin/reports", section: "System" },
  { title: "Settings", icon: Settings, href: "/admin/settings", section: "System" },
  { title: "Status", icon: Activity, href: "/admin/status", section: "System" },
  { title: "Users", icon: Users, href: "/admin/users", superAdminOnly: true, section: "System" },
];

function isActive(href: string, currentPath: string) {
  if (href === "/admin") return currentPath === "/admin";
  return currentPath.startsWith(href);
}

function SidebarNav({ user, currentPath, onItemClick }: { user: AdminUser | null; currentPath: string; onItemClick?: () => void }) {
  const items = navItems.filter(
    (item) => !item.superAdminOnly || user?.role === "super_admin"
  );

  const sections: string[] = [];
  items.forEach((item) => {
    if (item.section && !sections.includes(item.section)) sections.push(item.section);
  });

  return (
    <nav className="flex flex-col gap-0.5 p-3">
      {sections.map((section) => (
        <div key={section}>
          {section !== "Main" && (
            <div className="mt-4 mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
              {section}
            </div>
          )}
          {items
            .filter((item) => item.section === section)
            .map((item) => {
              const active = isActive(item.href, currentPath);
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    onClick={onItemClick}
                    className={`flex w-full items-center gap-3 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </button>
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);

  const { data: user, isLoading, isError } = useQuery<AdminUser | null>({
    queryKey: ["/api/admin/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  if (!isLoading && (isError || !user)) {
    return <Redirect to="/admin/login" />;
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    queryClient.setQueryData(["/api/admin/me"], null);
    queryClient.removeQueries({ queryKey: ["/api/admin/me"] });
    setLocation("/admin/login");
  };

  return (
    <div className="flex h-screen bg-background">
      <aside
        data-testid="admin-sidebar"
        className="hidden w-60 flex-col border-r bg-card md:flex"
      >
        <div className="flex h-14 items-center border-b px-4">
          <span className="text-lg font-semibold">API Admin</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <SidebarNav user={user ?? null} currentPath={location} />
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center justify-between gap-4 border-b bg-card px-4">
          <div className="flex items-center gap-2">
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button size="icon" variant="ghost" className="md:hidden" data-testid="button-mobile-menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-60 p-0">
                <div data-testid="admin-sidebar" className="flex h-full flex-col">
                  <div className="flex h-14 items-center border-b px-4">
                    <span className="text-lg font-semibold">API Admin</span>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <SidebarNav user={user ?? null} currentPath={location} onItemClick={() => setSheetOpen(false)} />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
            <span className="text-lg font-semibold md:hidden">API Admin</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground" data-testid="text-admin-username">
              {user?.username}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              data-testid="admin-logout-button"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
