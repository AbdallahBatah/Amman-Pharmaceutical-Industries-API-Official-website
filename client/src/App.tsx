import { useEffect, useRef } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider, UrlLangSync } from "@/lib/i18n";
import { CartProvider } from "@/lib/cart";
import CartDrawer from "@/components/CartDrawer";
import Layout from "@/components/layout/Layout";
import Home from "@/pages/Home";
import About from "@/pages/About";
import Strategy from "@/pages/Strategy";
import Leadership from "@/pages/Leadership";
import BoardOfDirectors from "@/pages/BoardOfDirectors";
import Journey from "@/pages/Journey";
import Facilities from "@/pages/Facilities";
import Quality from "@/pages/Quality";
import Markets from "@/pages/Markets";
import BusinessDev from "@/pages/BusinessDev";
import Partnerships from "@/pages/Partnerships";
import News from "@/pages/News";
import Products from "@/pages/Products";
import Contact from "@/pages/Contact";
import Careers from "@/pages/Careers";
import Safety from "@/pages/Safety";
import CorporateResponsibility from "@/pages/CorporateResponsibility";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminNews from "@/pages/admin/AdminNews";
import AdminMessages from "@/pages/admin/AdminMessages";
import AdminSafetyReports from "@/pages/admin/AdminSafetyReports";
import AdminJobApplications from "@/pages/admin/AdminJobApplications";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminCustomers from "@/pages/admin/AdminCustomers";
import AdminCoupons from "@/pages/admin/AdminCoupons";
import AdminCategories from "@/pages/admin/AdminCategories";
import AdminReports from "@/pages/admin/AdminReports";
import AdminSettings from "@/pages/admin/AdminSettings";
import AdminStatus from "@/pages/admin/AdminStatus";
import AdminInvoices from "@/pages/admin/AdminInvoices";
import AdminShipping from "@/pages/admin/AdminShipping";
import AdminMarkets from "@/pages/admin/AdminMarkets";
import AdminPageImages from "@/pages/admin/AdminPageImages";
import AdminCertifications from "@/pages/admin/AdminCertifications";
import NewsDetail from "@/pages/NewsDetail";
import ProductDetail from "@/pages/ProductDetail";
import AdminLayout from "@/components/admin/AdminLayout";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import ThankYou from "@/pages/ThankYou";
import PaymentResult from "@/pages/PaymentResult";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Layout>
      <UrlLangSync />
      <Switch>
        <Route path="/" component={() => { useEffect(() => { window.location.replace("/en"); }, []); return null; }} />

        {/* English routes */}
        <Route path="/en" component={Home} />
        <Route path="/en/about" component={About} />
        <Route path="/en/strategy" component={Strategy} />
        <Route path="/en/leadership" component={Leadership} />
        <Route path="/en/board-of-directors" component={BoardOfDirectors} />
        <Route path="/en/journey" component={Journey} />
        <Route path="/en/facilities" component={Facilities} />
        <Route path="/en/quality" component={Quality} />
        <Route path="/en/markets" component={Markets} />
        <Route path="/en/cmo">{() => <Redirect to="/en" />}</Route>
        <Route path="/en/business-development" component={BusinessDev} />
        <Route path="/en/partnerships" component={Partnerships} />
        <Route path="/en/product/:slug" component={ProductDetail} />
        <Route path="/en/news/:id" component={NewsDetail} />
        <Route path="/en/news" component={News} />
        <Route path="/en/products" component={Products} />
        <Route path="/en/shop">{() => <Products mode="shop" />}</Route>
        <Route path="/en/contact" component={Contact} />
        <Route path="/en/careers" component={Careers} />
        <Route path="/en/safety" component={Safety} />
        <Route path="/en/corporate-responsibility" component={CorporateResponsibility} />
        <Route path="/en/cart" component={Cart} />
        <Route path="/en/checkout" component={Checkout} />
        <Route path="/en/thank-you/:orderId" component={ThankYou} />
        <Route path="/en/payment-result" component={PaymentResult} />

        {/* Arabic routes */}
        <Route path="/ar" component={Home} />
        <Route path="/ar/عن-الشركة" component={About} />
        <Route path="/ar/الاستراتيجية" component={Strategy} />
        <Route path="/ar/القيادة-التنفيذية" component={Leadership} />
        <Route path="/ar/مجلس-الإدارة" component={BoardOfDirectors} />
        <Route path="/ar/مسيرتنا" component={Journey} />
        <Route path="/ar/مرافق-الإنتاج" component={Facilities} />
        <Route path="/ar/شهادات-الجودة" component={Quality} />
        <Route path="/ar/أسواقنا" component={Markets} />
        <Route path="/ar/خدمات-التصنيع-التعاقدي">{() => <Redirect to="/ar" />}</Route>
        <Route path="/ar/تطوير-الأعمال" component={BusinessDev} />
        <Route path="/ar/الشراكات" component={Partnerships} />
        <Route path="/ar/منتج/:slug" component={ProductDetail} />
        <Route path="/ar/الأخبار/:id" component={NewsDetail} />
        <Route path="/ar/الأخبار" component={News} />
        <Route path="/ar/المنتجات" component={Products} />
        <Route path="/ar/المتجر">{() => <Products mode="shop" />}</Route>
        <Route path="/ar/اتصل-بنا" component={Contact} />
        <Route path="/ar/انضم-إلينا" component={Careers} />
        <Route path="/ar/اليقظة-الدوائية" component={Safety} />
        <Route path="/ar/المسؤولية-المجتمعية" component={CorporateResponsibility} />
        <Route path="/ar/عربة-التسوق" component={Cart} />
        <Route path="/ar/الدفع" component={Checkout} />
        <Route path="/ar/شكراً/:orderId" component={ThankYou} />
        <Route path="/ar/نتيجة-الدفع" component={PaymentResult} />

        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function AdminPage({ component: Component }: { component: React.ComponentType }) {
  return (
    <AdminLayout>
      <Component />
    </AdminLayout>
  );
}

function AdminRouter() {
  return (
    <Switch>
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/orders">{() => <AdminPage component={AdminOrders} />}</Route>
      <Route path="/admin/customers">{() => <AdminPage component={AdminCustomers} />}</Route>
      <Route path="/admin/coupons">{() => <AdminPage component={AdminCoupons} />}</Route>
      <Route path="/admin/invoices">{() => <AdminPage component={AdminInvoices} />}</Route>
      <Route path="/admin/products">{() => <AdminPage component={AdminProducts} />}</Route>
      <Route path="/admin/categories">{() => <AdminPage component={AdminCategories} />}</Route>
      <Route path="/admin/news">{() => <AdminPage component={AdminNews} />}</Route>
      <Route path="/admin/contact-messages">{() => <AdminPage component={AdminMessages} />}</Route>
      <Route path="/admin/safety-reports">{() => <AdminPage component={AdminSafetyReports} />}</Route>
      <Route path="/admin/job-applications">{() => <AdminPage component={AdminJobApplications} />}</Route>
      <Route path="/admin/reports">{() => <AdminPage component={AdminReports} />}</Route>
      <Route path="/admin/settings">{() => <AdminPage component={AdminSettings} />}</Route>
      <Route path="/admin/status">{() => <AdminPage component={AdminStatus} />}</Route>
      <Route path="/admin/shipping">{() => <AdminPage component={AdminShipping} />}</Route>
      <Route path="/admin/markets">{() => <AdminPage component={AdminMarkets} />}</Route>
      <Route path="/admin/page-images">{() => <AdminPage component={AdminPageImages} />}</Route>
      <Route path="/admin/certifications">{() => <AdminPage component={AdminCertifications} />}</Route>
      <Route path="/admin/users">{() => <AdminPage component={AdminUsers} />}</Route>
      <Route path="/admin">{() => <AdminPage component={AdminDashboard} />}</Route>
    </Switch>
  );
}

function ScrollToTop() {
  const [location] = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
  }, [location]);

  return null;
}

function AppRouter() {
  const [location] = useLocation();

  return (
    <>
      <ScrollToTop />
      {location.startsWith("/admin") ? <AdminRouter /> : <Router />}
    </>
  );
}

function ProductsPrefetch() {
  useEffect(() => {
    queryClient.prefetchQuery({ queryKey: ["/api/products"] });
  }, []);
  return null;
}

function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <I18nProvider>
            <CartProvider>
              <ProductsPrefetch />
              <Toaster />
              <CartDrawer />
              <AppRouter />
            </CartProvider>
          </I18nProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
