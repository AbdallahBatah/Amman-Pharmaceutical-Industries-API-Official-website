import Header from "./Header";
import Footer from "./Footer";
import ChatWidget from "@/components/ChatWidget";
import LiquidDefs from "@/components/liquid/LiquidDefs";
import BackgroundIcons from "@/components/liquid/BackgroundIcons";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="liquid-bg min-h-screen flex flex-col">
      <LiquidDefs />
      {/* page-wide drop field, fixed behind the content */}
      <BackgroundIcons className="fixed inset-0 z-0" />
      <Header />
      <main className="relative z-[1] flex-1">{children}</main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
