"use client";

import AdminLayout from "@/components/admin/AdminPageLayout";
import { Button, Card, CardHeader, TableWrap, Badge, LoadingState, ErrorState } from "@/components/admin/ui";
import { useApi } from "@/hooks/useApi";
import { dashboardService } from "@/lib/services";
import Link from "next/link";
import type { DashboardData } from "@/types/admin";

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label, value, change, changeLabel, accentColor, icon,
}: {
  label: string; value: string; change: number;
  changeLabel?: string; accentColor: string; icon: React.ReactNode;
}) {
  const positive = change >= 0;
  return (
    <Card style={{ borderTop: `3px solid ${accentColor}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: "#8A93B2", fontWeight: 500 }}>{label}</span>
        <div style={{
          width: 36, height: 36, background: `${accentColor}18`,
          borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {icon}
        </div>
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "Inter,sans-serif", marginBottom: 5 }}>{value}</div>
      <div style={{ fontSize: 12, color: positive ? "#22C55E" : "#EF4444", display: "flex", alignItems: "center", gap: 3 }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 11, height: 11 }}>
          {positive
            ? <><line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" /></>
            : <><line x1="12" y1="5" x2="12" y2="19" /><polyline points="19 12 12 19 5 12" /></>
          }
        </svg>
        {positive ? "+" : ""}{change}% {changeLabel ?? "較昨日"}
      </div>
    </Card>
  );
}

// ─── Bar chart (pure CSS) ─────────────────────────────────────────────────────

function SalesChart({ data }: { data: DashboardData["salesTrend"] }) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const last = data[data.length - 1];
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 110, paddingBottom: 20 }}>
      {data.map((d) => {
        const isToday = d === last;
        const pct = Math.round((d.revenue / max) * 100);
        return (
          <div key={d.date} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
            <div style={{
              width: "100%", height: `${pct}%`,
              background: isToday
                ? "linear-gradient(180deg,#F59E0B,rgba(245,158,11,.25))"
                : "linear-gradient(180deg,#4A6CF7,rgba(74,108,247,.25))",
              borderRadius: "4px 4px 0 0",
            }} />
            <div style={{ fontSize: 9, color: isToday ? "#F59E0B" : "#8A93B2", marginTop: 4, fontWeight: isToday ? 700 : 400 }}>
              {isToday ? "今日" : d.date}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Donut chart (SVG) ────────────────────────────────────────────────────────

const DONUT_COLORS = ["#4A6CF7", "#22C55E", "#8B5CF6", "#F59E0B"];

function DonutChart({ data }: { data: DashboardData["orderSources"] }) {
  const r = 28, cx = 40, cy = 40, circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <svg width="80" height="80" viewBox="0 0 80 80" style={{ flexShrink: 0 }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E4E7EF" strokeWidth={14} />
        {data.map((d, i) => {
          const dash = (d.value / 100) * circ;
          const gap = circ - dash;
          const el = (
            <circle key={d.label} cx={cx} cy={cy} r={r}
              fill="none" stroke={DONUT_COLORS[i % DONUT_COLORS.length]} strokeWidth={14}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset + circ / 4}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          );
          offset += dash;
          return el;
        })}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
        {data.map((d, i) => (
          <div key={d.label} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: DONUT_COLORS[i % DONUT_COLORS.length], flexShrink: 0 }} />
            <span style={{ flex: 1, color: "#4A5270" }}>{d.label}</span>
            <span style={{ fontWeight: 700, fontFamily: "Inter,monospace" }}>{d.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data, loading, error, refetch } = useApi(() => dashboardService.getData(), []);

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="歡迎回來，以下是今日數據概覽"
      actions={
        <Button variant="outline" icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
        }>匯出報表</Button>
      }
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}

      {data && (
        <>
          {/* KPI */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 20 }}>
            <KpiCard label="今日營收" value={`NT$${data.stats.todayRevenue.toLocaleString()}`} change={data.stats.todayRevenueChange} accentColor="#4A6CF7"
              icon={<svg viewBox="0 0 24 24" fill="none" stroke="#4A6CF7" strokeWidth={2} style={{ width: 18, height: 18 }}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>}
            />
            <KpiCard label="今日訂單" value={String(data.stats.todayOrders)} change={data.stats.todayOrdersChange} accentColor="#22C55E"
              icon={<svg viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth={2} style={{ width: 18, height: 18 }}><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>}
            />
            <KpiCard label="本月 GMV" value={`NT$${(data.stats.monthlyGMV / 10000).toFixed(1)}萬`} change={data.stats.monthlyGMVChange} changeLabel="較上月" accentColor="#F59E0B"
              icon={<svg viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth={2} style={{ width: 18, height: 18 }}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>}
            />
            <KpiCard label="待出貨訂單" value={String(data.stats.pendingShipments)} change={-3} changeLabel="筆新增待處理" accentColor="#EF4444"
              icon={<svg viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth={2} style={{ width: 18, height: 18 }}><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>}
            />
          </div>

          {/* Charts */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 20 }}>
            <Card>
              <CardHeader title="銷售趨勢" subtitle="近 7 日每日營收（NT$）"
                action={
                  <div style={{ display: "flex", gap: 4 }}>
                    <span style={{ padding: "4px 12px", background: "#4A6CF7", color: "#fff", borderRadius: 5, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>7天</span>
                    <span style={{ padding: "4px 12px", background: "#F1F3F8", color: "#8A93B2", borderRadius: 5, fontSize: 11, cursor: "pointer" }}>30天</span>
                  </div>
                }
              />
              <SalesChart data={data.salesTrend} />
            </Card>
            <Card>
              <CardHeader title="訂單來源" subtitle="各通路比例" />
              <DonutChart data={data.orderSources} />
            </Card>
          </div>

          {/* Bottom tables */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {/* Recent orders */}
            <TableWrap>
              <div style={{ padding: "14px 20px", borderBottom: "1px solid #E4E7EF", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>最新訂單</div>
                  <div style={{ fontSize: 12, color: "#8A93B2", marginTop: 2 }}>今日前 5 筆</div>
                </div>
                <Link href="/admin/orders"><Button variant="outline" size="sm">查看全部</Button></Link>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>{["訂單編號","會員","金額","狀態"].map(h => (
                    <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#8A93B2", background: "#F8F9FC", borderBottom: "1px solid #E4E7EF", textTransform: "uppercase" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {data.recentOrders.slice(0, 5).map((o) => (
                    <tr key={o.id} style={{ borderBottom: "1px solid #F0F2F8" }}>
                      <td style={{ padding: "12px 16px", fontSize: 12, fontFamily: "monospace", color: "#4A6CF7", fontWeight: 600 }}>{o.orderNo}</td>
                      <td style={{ padding: "12px 16px", fontSize: 13 }}>{o.memberName}</td>
                      <td style={{ padding: "12px 16px", fontSize: 13, fontFamily: "monospace", fontWeight: 700 }}>NT${o.total.toLocaleString()}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <Badge variant={o.status === "completed" ? "done" : o.status === "shipped" ? "shipped" : "pending"}>
                          {o.status === "completed" ? "已完成" : o.status === "shipped" ? "已出貨" : "備貨中"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>

            {/* Low stock */}
            <TableWrap>
              <div style={{ padding: "14px 20px", borderBottom: "1px solid #E4E7EF", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>庫存警示</div>
                  <div style={{ fontSize: 12, color: "#EF4444", marginTop: 2 }}>
                    {data.lowStockItems.length} 件 SKU 低於安全庫存
                  </div>
                </div>
                <Link href="/admin/inventory"><Button variant="outline" size="sm">管理庫存</Button></Link>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>{["商品 / SKU","庫存","安全水位","狀態"].map(h => (
                    <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#8A93B2", background: "#F8F9FC", borderBottom: "1px solid #E4E7EF", textTransform: "uppercase" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {data.lowStockItems.map((item) => (
                    <tr key={item.variantId} style={{ borderBottom: "1px solid #F0F2F8" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>{item.productName}</div>
                        <div style={{ fontSize: 10, color: "#8A93B2" }}>{item.sku}</div>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 16, fontFamily: "monospace", fontWeight: 700, color: item.stockLevel === "critical" ? "#EF4444" : "#F59E0B" }}>
                        {item.stock}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 13, fontFamily: "monospace", color: "#8A93B2" }}>{item.safetyStock}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <Badge variant={item.stockLevel === "critical" ? "danger" : "warning"}>
                          {item.stockLevel === "critical" ? "嚴重不足" : "庫存偏低"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </div>
        </>
      )}
    </AdminLayout>
  );
}

