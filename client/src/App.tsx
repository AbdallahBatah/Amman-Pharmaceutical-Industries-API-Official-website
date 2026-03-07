import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n";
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
import CMO from "@/pages/CMO";
import BusinessDev from "@/pages/BusinessDev";
import Partnerships from "@/pages/Partnerships";
import News from "@/pages/News";
import Products from "@/pages/Products";
import Contact from "@/pages/Contact";
import Careers from "@/pages/Careers";
import Safety from "@/pages/Safety";
import CorporateResponsibility from "@/pages/CorporateResponsibility";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/about" component={About} />
        <Route path="/strategy" component={Strategy} />
        <Route path="/leadership" component={Leadership} />
        <Route path="/board-of-directors" component={BoardOfDirectors} />
        <Route path="/journey" component={Journey} />
        <Route path="/facilities" component={Facilities} />
        <Route path="/quality" component={Quality} />
        <Route path="/markets" component={Markets} />
        <Route path="/cmo" component={CMO} />
        <Route path="/business-development" component={BusinessDev} />
        <Route path="/partnerships" component={Partnerships} />
        <Route path="/news" component={News} />
        <Route path="/products" component={Products} />
        <Route path="/contact" component={Contact} />
        <Route path="/careers" component={Careers} />
        <Route path="/safety" component={Safety} />
        <Route path="/corporate-responsibility" component={CorporateResponsibility} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <I18nProvider>
          <Toaster />
          <Router />
        </I18nProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
