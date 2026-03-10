import Navbar from "@/components/storefront/Navbar";
import Footer from "@/components/storefront/Footer";
import CartDrawer from "@/components/storefront/CartDrawer";
import { CartProvider } from "@/contexts/CartContext";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      {/* Announcement bar */}
      <div className="ann-bar">
        <span>消費滿 NT$1,500 享免運費</span>
        <span className="ann-sep">|</span>
        <span>新會員首購 9 折優惠碼：<strong>WELCOME10</strong></span>
        <span className="ann-sep">|</span>
        <span>限時閃購倒數：<strong>02:14:35</strong></span>
      </div>

      <Navbar />

      <main style={{ minHeight: "60vh" }}>
        {children}
      </main>

      <Footer />
      <CartDrawer />
    </CartProvider>
  );
}
