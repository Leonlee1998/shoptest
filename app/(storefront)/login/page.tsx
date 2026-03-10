"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { setStorefrontToken } from "@/utils/storefrontAuth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = useMemo(() => searchParams.get("next") ?? "/account", [searchParams]);

  const [email, setEmail] = useState("test@shoptest.com");
  const [password, setPassword] = useState("Test1234");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "登入失敗");
      if (!data.token) throw new Error("登入回應缺少 token");
      setStorefrontToken(data.token);
      router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "登入失敗");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} style={{ maxWidth: 460 }}>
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
          required
        />
      </div>

      {error && (
        <div style={{ color: "#C8522A", fontSize: 13, marginBottom: 10 }}>{error}</div>
      )}

      <button
        className="btn-primary"
        style={{ padding: "10px 32px", marginTop: 4 }}
        type="submit"
        disabled={loading}
      >
        {loading ? "登入中..." : "登入"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="member-wrap">
      <div
        className="member-layout"
        style={{ gridTemplateColumns: "1fr", maxWidth: 520, margin: "0 auto" }}
      >
        <div className="member-content">
          <div className="member-content-header">會員登入</div>
          <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 18 }}>
            登入後可查看訂單、管理收藏、地址與帳號安全設定。
          </p>

          <Suspense fallback={<div style={{ fontSize: 13, color: "var(--muted)" }}>載入中...</div>}>
            <LoginForm />
          </Suspense>

          <div style={{ marginTop: 16, fontSize: 13, color: "var(--muted)" }}>
            還沒有帳號？
            <Link href="/register" style={{ color: "var(--accent)", marginLeft: 6 }}>
              立即註冊
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
