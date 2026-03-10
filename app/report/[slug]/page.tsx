"use client";

/**
 * /report/[slug]  — KOL 公開銷售報表頁
 *
 * 流程：
 * 1. 訪客輸入報表密碼 → POST /report/:slug/verify → 取得 token
 * 2. 用 token 拉 GET /report/:slug?token=... → 顯示報表
 * 3. 可依日期篩選、匯出 Excel（帶 token）
 *
 * 完全不需要後台登入，適合直接傳連結給 KOL。
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { publicReportService } from "@/lib/services";
import type { ShopReportSummary } from "@/types/admin";

// ─── tiny inline UI (不依賴後台 globals.css) ────────────────────────────────

const css = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --primary: #4A6CF7; --success: #22C55E; --warning: #F59E0B;
    --danger: #EF4444; --purple: #8B5CF6;
    --bg: #F1F3F8; --card: #fff; --border: #E4E7EF;
    --text: #1A2035; --text2: #4A5270; --text3: #8A93B2;
    --r: 12px; --shadow: 0 2px 16px rgba(74,108,247,.1);
  }
  body { font-family: 'Noto Sans TC', 'Inter', sans-serif; background: var(--bg); color: var(--text); font-size: 14px; }
  .card { background: #fff; border: 1px solid var(--border); border-radius: var(--r); padding: 20px; box-shadow: var(--shadow); }
  .btn { padding: 9px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; transition: all .15s; display: inline-flex; align-items: center; gap: 6px; font-family: inherit; }
  .btn-primary { background: var(--primary); color: #fff; }
  .btn-primary:hover { background: #3D5CE8; }
  .btn-outline { background: #fff; color: var(--text2); border: 1px solid var(--border); }
  .btn-outline:hover { border-color: var(--primary); color: var(--primary); }
  .btn-success { background: var(--success); color: #fff; }
  .fi { border: 1.5px solid var(--border); border-radius: 8px; padding: 10px 14px; font-size: 14px; color: var(--text); outline: none; transition: border-color .15s; font-family: inherit; width: 100%; }
  .fi:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(74,108,247,.1); }
  .badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
  .b-on { background: #F0FDF4; color: #22C55E; }
  .b-ship { background: #EFF6FF; color: #3B82F6; }
  .b-pend { background: #FFFBEB; color: #F59E0B; }
  .progress-track { height: 6px; background: var(--bg); border-radius: 3px; overflow: hidden; }
  .progress-fill { height: 100%; border-radius: 3px; }
  .mono { font-family: 'Inter', monospace; }
  table { width: 100%; border-collapse: collapse; }
  thead th { padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 600; color: var(--text3); background: #F8F9FC; border-bottom: 1px solid var(--border); text-transform: uppercase; letter-spacing: .5px; }
  tbody td { padding: 12px 14px; border-bottom: 1px solid #F0F2F8; font-size: 13px; vertical-align: middle; }
  tbody tr:last-child td { border-bottom: none; }
  tbody tr:hover td { background: #FAFBFF; }
`;

// ─── Countdown ───────────────────────────────────────────────────────────────

function Countdown({ endAt }: { endAt?: string }) {
  const [remain, setRemain] = useState("");
  useEffect(() => {
    if (!endAt) return;
    const calc = () => {
      const diff = new Date(endAt).getTime() - Date.now();
      if (diff <= 0) { setRemain("已結束"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemain(d > 0 ? `${d} 天 ${h} 時 ${m} 分` : `${h} 時 ${m} 分 ${s} 秒`);
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [endAt]);
  return remain ? (
    <span style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--danger)" }}>{remain}</span>
  ) : null;
}

// ─── Password gate ────────────────────────────────────────────────────────────

function PasswordGate({ slug, onVerified }: { slug: string; onVerified: (token: string) => void }) {
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const verify = async () => {
    if (!pw.trim()) { setErr("請輸入密碼"); return; }
    setLoading(true); setErr("");
    try {
      const { token } = await publicReportService.verify(slug, pw);
      if (token) { onVerified(token); }
      else setErr("密碼錯誤，請重試");
    } catch {
      setErr("密碼錯誤，請重試");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", padding: 24 }}>
      <style>{css}</style>
      <div className="card" style={{ width: "100%", maxWidth: 380, textAlign: "center" }}>
        {/* Lock icon */}
        <div style={{ width: 56, height: 56, background: "var(--primary)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} style={{ width: 26, height: 26 }}>
            <rect x="3" y="11" width="18" height="11" rx="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>查看銷售報表</h2>
        <p style={{ fontSize: 13, color: "var(--text3)", marginBottom: 24 }}>請輸入報表密碼以繼續</p>

        <input
          className="fi"
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && verify()}
          placeholder="輸入報表密碼"
          style={{ marginBottom: 10, textAlign: "center", letterSpacing: 4, fontSize: 18 }}
          autoFocus
        />
        {err && <p style={{ fontSize: 12, color: "var(--danger)", marginBottom: 10 }}>{err}</p>}

        <button
          className="btn btn-primary"
          onClick={verify}
          disabled={loading}
          style={{ width: "100%", justifyContent: "center", opacity: loading ? .7 : 1 }}
        >
          {loading ? "驗證中..." : "進入報表"}
        </button>
      </div>
    </div>
  );
}

// ─── Report view ──────────────────────────────────────────────────────────────

type ReportData = ShopReportSummary & {
  shopName: string;
  kolName?: string;
  endAt?: string;
};

function ReportView({ slug, token }: { slug: string; token: string }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await publicReportService.get(slug, token, from || undefined, to || undefined);
      setData(res as ReportData);
    } catch {
      setError("載入報表失敗，請重新整理");
    } finally {
      setLoading(false);
    }
  }, [from, slug, to, token]);

  useEffect(() => { load(); }, [load]);

  const exportExcel = async () => {
    const blob = await publicReportService.exportReport(slug, token, from || undefined, to || undefined);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report-${slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusBadge = (status: string) => {
    if (status === "completed") return <span className="badge b-on">已完成</span>;
    if (status === "shipped")   return <span className="badge b-ship">已出貨</span>;
    return <span className="badge b-pend">備貨中</span>;
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <style>{css}</style>

      {/* Header */}
      <header style={{ background: "#fff", borderBottom: "1px solid var(--border)", padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: "0 1px 4px rgba(0,0,0,.04)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 30, height: 30, background: "var(--primary)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} style={{ width: 16, height: 16 }}>
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>{data?.shopName ?? "銷售報表"}</div>
            {data?.kolName && <div style={{ fontSize: 11, color: "var(--text3)" }}>合作夥伴：{data.kolName}</div>}
          </div>
        </div>
        {data?.endAt && (
          <div style={{ fontSize: 12, color: "var(--text3)", display: "flex", alignItems: "center", gap: 6 }}>
            活動倒數：<Countdown endAt={data.endAt} />
          </div>
        )}
        <button className="btn btn-success" onClick={exportExcel} style={{ fontSize: 12 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          匯出 Excel
        </button>
      </header>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 20px" }}>

        {/* Date filter */}
        <div className="card" style={{ marginBottom: 20, display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text3)", marginBottom: 5 }}>開始日期</div>
            <input className="fi" type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 160 }} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text3)", marginBottom: 5 }}>結束日期</div>
            <input className="fi" type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 160 }} />
          </div>
          <button className="btn btn-outline" onClick={load}>套用篩選</button>
          {(from || to) && (
            <button className="btn btn-outline" onClick={() => { setFrom(""); setTo(""); setTimeout(load, 0); }}>清除</button>
          )}
          <div style={{ marginLeft: "auto", fontSize: 12, color: "var(--text3)" }}>
            {from && to ? `${from} ～ ${to}` : from ? `${from} 之後` : to ? `${to} 之前` : "全部時間"}
          </div>
        </div>

        {loading && (
          <div style={{ padding: 60, textAlign: "center", color: "var(--text3)" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>⏳</div>載入報表中...
          </div>
        )}
        {error && (
          <div style={{ padding: 40, textAlign: "center", color: "var(--danger)" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>⚠️</div>{error}
            <br /><button className="btn btn-outline" style={{ marginTop: 12 }} onClick={load}>重試</button>
          </div>
        )}

        {data && (
          <>
            {/* KPI */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 20 }}>
              {[
                { label: "總訂單數", value: data.orderCount.toLocaleString(), sub: "筆訂單", color: "var(--primary)" },
                { label: "總營收 GMV", value: `NT$${data.gmv.toLocaleString()}`, sub: "含稅含運", color: "var(--success)" },
                { label: "平均客單價", value: `NT$${data.avgOrderValue.toLocaleString()}`, sub: "每筆平均", color: "var(--warning)" },
              ].map(({ label, value, sub, color }) => (
                <div key={label} className="card" style={{ borderTop: `3px solid ${color}`, textAlign: "center" }}>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>{label}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "monospace", color }}>{value}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4 }}>{sub}</div>
                </div>
              ))}
            </div>

            {/* Chart + Top products */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20, marginBottom: 20 }}>

              {/* Bar chart */}
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 4 }}>每日銷售趨勢</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16 }}>訂單數 & 營收</div>
                {data.dailySales.length === 0 ? (
                  <div style={{ padding: "24px 0", textAlign: "center", color: "var(--text3)", fontSize: 13 }}>暫無銷售資料</div>
                ) : (
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 140, paddingBottom: 24 }}>
                    {data.dailySales.map((d) => {
                      const max = Math.max(...data.dailySales.map((x) => x.revenue), 1);
                      const pct = Math.max(4, Math.round((d.revenue / max) * 100));
                      return (
                        <div key={d.date} title={`NT$${d.revenue.toLocaleString()}\n${d.orders} 筆訂單`}
                          style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end", cursor: "default" }}>
                          <div style={{ fontSize: 9, color: "var(--primary)", marginBottom: 2, fontWeight: 600 }}>{d.orders > 0 ? d.orders : ""}</div>
                          <div style={{
                            width: "100%", height: `${pct}%`,
                            background: "linear-gradient(180deg, var(--primary) 0%, rgba(74,108,247,.25) 100%)",
                            borderRadius: "4px 4px 0 0", minHeight: 4,
                            transition: "height .3s",
                          }} />
                          <div style={{ fontSize: 8, color: "var(--text3)", marginTop: 5, transform: "rotate(-35deg)", whiteSpace: "nowrap" }}>{d.date.slice(5)}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Top products */}
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16 }}>商品排行榜</div>
                {data.topProducts.length === 0 ? (
                  <div style={{ padding: "16px 0", textAlign: "center", color: "var(--text3)", fontSize: 13 }}>暫無資料</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {data.topProducts.slice(0, 5).map((p, i) => {
                      const maxRev = Math.max(...data.topProducts.map((x) => x.revenue), 1);
                      const pct = Math.round((p.revenue / maxRev) * 100);
                      const rankColors = ["var(--warning)", "var(--text3)", "var(--orange, #F97316)", "var(--primary)", "var(--primary)"];
                      return (
                        <div key={p.productName}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 5 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: rankColors[i] ?? "var(--text3)", minWidth: 16 }}>#{i + 1}</span>
                            <span style={{ fontSize: 12, fontWeight: 600, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.productName}</span>
                            <span className="mono" style={{ fontSize: 12, fontWeight: 700, flexShrink: 0 }}>NT${p.revenue.toLocaleString()}</span>
                          </div>
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${pct}%`, background: "var(--primary)" }} />
                          </div>
                          <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 3 }}>售出 {p.quantity} 件</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Orders table */}
            <div className="card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>訂單明細</div>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>共 {data.orders.length} 筆</div>
                </div>
              </div>
              {data.orders.length === 0 ? (
                <div style={{ padding: "24px 0", textAlign: "center", color: "var(--text3)", fontSize: 13 }}>此期間無訂單</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        {["訂單編號", "會員", "商品內容", "金額", "狀態", "下單時間"].map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.orders.map((o) => (
                        <tr key={o.orderNo}>
                          <td><span className="mono" style={{ color: "var(--primary)", fontWeight: 700, fontSize: 12 }}>{o.orderNo}</span></td>
                          <td style={{ fontWeight: 500 }}>{o.memberName}</td>
                          <td style={{ fontSize: 12, color: "var(--text2)", maxWidth: 240 }}>{o.items}</td>
                          <td><span className="mono" style={{ fontWeight: 700 }}>NT${o.total.toLocaleString()}</span></td>
                          <td>{statusBadge(o.status)}</td>
                          <td style={{ fontSize: 12, color: "var(--text3)", whiteSpace: "nowrap" }}>{new Date(o.createdAt).toLocaleString("zh-TW")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{ marginTop: 24, textAlign: "center", fontSize: 11, color: "var(--text3)" }}>
              此報表由商店後台自動生成 · 資料每小時更新 · {new Date().toLocaleString("zh-TW")}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Entry point ──────────────────────────────────────────────────────────────

export default function ReportPage() {
  const params = useParams();
  const slug = typeof params?.slug === "string" ? params.slug : "";
  const [token, setToken] = useState<string | null>(null);

  // Cache token in sessionStorage so refresh doesn't re-prompt
  useEffect(() => {
    if (!slug) return;
    const cached = sessionStorage.getItem(`report_token_${slug}`);
    if (cached) setToken(cached);
  }, [slug]);

  const handleVerified = (t: string) => {
    sessionStorage.setItem(`report_token_${slug}`, t);
    setToken(t);
  };

  if (!token) return <PasswordGate slug={slug} onVerified={handleVerified} />;
  return <ReportView slug={slug} token={token} />;
}
