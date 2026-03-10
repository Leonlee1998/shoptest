"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

const AUTH_TOKEN_KEY = "admin_jwt";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = useMemo(() => searchParams.get("next") ?? "/admin", [searchParams]);

  const [email, setEmail] = useState("admin@test.com");
  const [password, setPassword] = useState("Admin1234!");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      // Step 1: Authenticate and get token
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "登入失敗");
      if (data.user?.role !== "ADMIN") throw new Error("此帳號沒有後台管理權限");

      // Step 2: Store in localStorage for React-Admin authProvider
      localStorage.setItem(AUTH_TOKEN_KEY, data.token);
      localStorage.setItem("admin_user", JSON.stringify(data.user));

      // Step 3: Store in httpOnly cookie so middleware can verify
      await fetch("/api/admin/auth/set-cookie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: data.token })
      });

      router.replace(nextPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "登入失敗";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 12, color: "#50566a" }}>Email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="username"
          style={{
            border: "1px solid #d9dcea",
            borderRadius: 8,
            padding: "10px 12px",
            fontSize: 14
          }}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 12, color: "#50566a" }}>密碼</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          style={{
            border: "1px solid #d9dcea",
            borderRadius: 8,
            padding: "10px 12px",
            fontSize: 14
          }}
        />
      </label>

      {error && (
        <div
          style={{
            fontSize: 13,
            color: "#b42318",
            background: "#fef3f2",
            border: "1px solid #fecdca",
            borderRadius: 8,
            padding: "8px 10px"
          }}
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        style={{
          border: "none",
          borderRadius: 10,
          padding: "11px 14px",
          background: loading ? "#93aaf9" : "#4a6cf7",
          color: "#fff",
          fontWeight: 600,
          fontSize: 15,
          cursor: loading ? "not-allowed" : "pointer"
        }}
      >
        {loading ? "登入中..." : "登入後台"}
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "linear-gradient(120deg, #f3f6ff, #f7f8fc)"
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#fff",
          border: "1px solid #e6e8ef",
          borderRadius: 14,
          boxShadow: "0 16px 40px rgba(56, 86, 173, 0.08)",
          padding: 28
        }}
      >
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>後台管理登入</h1>
        <p style={{ color: "#6a7288", fontSize: 13, marginBottom: 20 }}>
          登入後可管理商品、訂單、行銷與 CMS 內容
        </p>

        <Suspense fallback={<div style={{ fontSize: 13, color: "#6a7288" }}>載入中...</div>}>
          <AdminLoginForm />
        </Suspense>

        <div style={{ marginTop: 20, fontSize: 12, color: "#6a7288" }}>
          <Link href="/" style={{ color: "#4a6cf7" }}>
            ← 返回前台首頁
          </Link>
        </div>
      </div>
    </main>
  );
}
