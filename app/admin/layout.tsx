import type { ReactNode } from "react";
import "./globals.css";

export default function AdminRouteLayout({ children }: { children: ReactNode }) {
  return <div className="admin-theme">{children}</div>;
}
