import Header from "./Header";
import Footer from "./Footer";
import ChatWidget from "@/components/ChatWidget";
import LiquidDefs from "@/components/liquid/LiquidDefs";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <LiquidDefs />
      <Header />
      <main className="relative flex-1">{children}</main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
