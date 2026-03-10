import Link from "next/link";
import { FacebookIcon, InstagramIcon, YoutubeIcon } from "./icons";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        {/* Brand */}
        <div>
          <div className="footer-logo">MAISON<em>.</em></div>
          <p className="footer-desc">
            致力於為每一位顧客帶來精緻、有溫度的購物體驗。<br />
            每一件商品都代表我們對品質與美感的堅持。
          </p>
          <div className="footer-socials">
            <button className="social-btn" aria-label="Facebook" type="button">
              <FacebookIcon size={15} />
            </button>
            <button className="social-btn" aria-label="Instagram" type="button">
              <InstagramIcon size={15} strokeWidth={1.8} />
            </button>
            <button className="social-btn" aria-label="YouTube" type="button">
              <YoutubeIcon size={15} strokeWidth={1.8} />
            </button>
            {/* LINE */}
            <button className="social-btn" aria-label="LINE" type="button">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.22 2 11.38c0 3.22 1.76 6.08 4.5 7.88v2.24l2.6-1.43c.7.19 1.44.3 2.2.3 5.52 0 10-4.22 10-9.38S17.52 2 12 2z"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Product categories */}
        <div>
          <div className="footer-col-title">商品分類</div>
          <ul className="footer-links">
            <li><Link href="/products?category=new">新品上架</Link></li>
            <li><Link href="/products?sort=newest">熱銷排行</Link></li>
            <li><Link href="/products?category=women">女裝</Link></li>
            <li><Link href="/products?category=men">男裝</Link></li>
            <li><Link href="/products?category=accessories">配件</Link></li>
            <li><Link href="/products?category=sale">特賣 SALE</Link></li>
          </ul>
        </div>

        {/* Member service */}
        <div>
          <div className="footer-col-title">會員服務</div>
          <ul className="footer-links">
            <li><Link href="/account">加入會員</Link></li>
            <li><Link href="/account/orders">訂單查詢</Link></li>
            <li><Link href="/account/points">點數查詢</Link></li>
            <li><Link href="/account/returns">退換貨申請</Link></li>
            <li><Link href="/account/coupons">我的優惠券</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <div className="footer-col-title">聯絡客服</div>
          <ul className="footer-links">
            <li>02-1234-5678</li>
            <li>service@maison.tw</li>
            <li>LINE：@maison_tw</li>
            <li style={{ color: "rgba(255,255,255,0.35)", marginTop: 8 }}>
              週一至週五 10:00–18:00
            </li>
            <li style={{ marginTop: 12 }}>
              <Link href="/pages/about">關於我們</Link>
            </li>
            <li><Link href="/pages/privacy">隱私權政策</Link></li>
            <li><Link href="/pages/terms">服務條款</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div>© 2025 MAISON. All rights reserved.</div>
        <div className="payment-badges">
          {["VISA", "Mastercard", "LINE Pay", "街口支付", "ATM", "Apple Pay"].map((p) => (
            <span key={p} className="payment-badge">{p}</span>
          ))}
        </div>
      </div>
    </footer>
  );
}
