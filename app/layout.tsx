import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MAISON — 精選生活風格電商",
  description: "致力於為每一位顧客帶來精緻、有溫度的購物體驗。"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-TW">
      <head>
        {/* 字型從瀏覽器端非同步載入，不阻塞 SSR */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700&family=Noto+Serif+TC:wght@400;600;700&family=DM+Serif+Display:ital@0;1&family=Space+Mono:wght@400;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
