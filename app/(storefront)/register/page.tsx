"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setStorefrontToken } from "@/utils/storefrontAuth";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "註冊失敗");
      if (data.token) setStorefrontToken(data.token);
      router.replace("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "註冊失敗");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="member-wrap">
      <div className="member-layout" style={{ gridTemplateColumns: "1fr", maxWidth: 520, margin: "0 auto" }}>
        <div className="member-content">
          <div className="member-content-header">會員註冊</div>
          <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 18 }}>
            建立帳號後即可使用收藏、地址管理、訂單查詢與會員中心功能。
          </p>

          <form onSubmit={onSubmit} style={{ maxWidth: 460 }}>
            <div className="form-group">
              <label className="form-label">姓名</label>
              <input
                className="form-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="王小明"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">密碼</label>
              <input
                className="form-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 8 碼，含大寫與數字"
                required
              />
            </div>

            {error && (
              <div style={{ color: "#C8522A", fontSize: 13, marginBottom: 10 }}>{error}</div>
            )}

            <button className="btn-primary" style={{ padding: "10px 32px", marginTop: 4 }} type="submit" disabled={loading}>
              {loading ? "註冊中..." : "建立帳號"}
            </button>
          </form>

          <div style={{ marginTop: 16, fontSize: 13, color: "var(--muted)" }}>
            已經有帳號？
            <Link href="/login" style={{ color: "var(--accent)", marginLeft: 6 }}>
              前往登入
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
