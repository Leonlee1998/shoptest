"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CircularProgress } from "@mui/material";
import styles from "./Dashboard.module.css";

const AUTH_TOKEN_KEY = "admin_jwt";

type Period = 7 | 30 | 90;

function token() {
  return typeof window !== "undefined" ? localStorage.getItem(AUTH_TOKEN_KEY) : null;
}

interface Overview {
  orders: {
    total: number;
    thisMonth: number;
    changePercent: number | null;
    byStatus: Record<string, number>;
  };
  revenue: {
    totalCents: number;
    thisMonthCents: number;
    changePercent: number | null;
  };
  customers: { total: number; thisMonth: number };
  averageOrderValueCents: number;
}

interface InventorySummary {
  outOfStock: number;
  lowStock: number;
  totalVariants: number;
  healthy: number;
}

interface RevenueChartItem {
  day: string;
  revenueCents: number;
  orders: number;
}

const FALLBACK_OVERVIEW: Overview = {
  orders: { total: 0, thisMonth: 0, changePercent: null, byStatus: {} },
  revenue: { totalCents: 0, thisMonthCents: 0, changePercent: null },
  customers: { total: 0, thisMonth: 0 },
  averageOrderValueCents: 0
};

function fmtCurrency(cents: number, currency = "TWD") {
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(cents / 100);
}

function fmtInt(value: number) {
  return new Intl.NumberFormat("zh-TW").format(value);
}

function fmtShortMoney(cents: number) {
  if (cents >= 100_000_000) return `${(cents / 100_000_000).toFixed(1)}億`;
  if (cents >= 10_000_00) return `${(cents / 10_000_00).toFixed(1)}萬`;
  return fmtCurrency(cents);
}

function percent(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

function TrendBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) {
    return <span className={`${styles.trend} ${styles.trendMute}`}>無比較數據</span>;
  }

  if (value >= 0) {
    return <span className={`${styles.trend} ${styles.trendUp}`}>↑ {Math.abs(value)}%</span>;
  }

  return <span className={`${styles.trend} ${styles.trendDown}`}>↓ {Math.abs(value)}%</span>;
}

function StatCard({
  label,
  value,
  change,
  accent,
  icon,
  iconBg
}: {
  label: string;
  value: string;
  change?: number | null;
  accent: string;
  icon: ReactNode;
  iconBg: string;
}) {
  return (
    <section className={`${styles.card} ${styles.statCard}`}>
      <div className={styles.statAccent} style={{ background: accent }} />
      <div className={styles.statHead}>
        <div className={styles.statLabel}>{label}</div>
        <div className={styles.statIcon} style={{ color: accent, background: iconBg }}>
          {icon}
        </div>
      </div>
      <div className={styles.statValue}>{value}</div>
      <TrendBadge value={change} />
    </section>
  );
}

const periods: Array<{ value: Period; label: string }> = [
  { value: 7, label: "7天" },
  { value: 30, label: "30天" },
  { value: 90, label: "90天" }
];

const statusMeta: Array<{ key: string; label: string; color: string }> = [
  { key: "PENDING", label: "待處理", color: "#d97706" },
  { key: "PAID", label: "已付款", color: "#2563eb" },
  { key: "SHIPPED", label: "已出貨", color: "#7c3aed" },
  { key: "COMPLETED", label: "已完成", color: "#059669" },
  { key: "CANCELED", label: "已取消", color: "#dc2626" }
];

export default function Dashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [inventory, setInventory] = useState<InventorySummary | null>(null);
  const [revenueChart, setRevenueChart] = useState<RevenueChartItem[]>([]);
  const [period, setPeriod] = useState<Period>(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const jwt = token();
    const headers = jwt ? { Authorization: `Bearer ${jwt}` } : undefined;
    let isCancelled = false;

    const run = async () => {
      const [overviewResult, revenueResult] = await Promise.allSettled([
        fetch("/api/admin/analytics?type=overview", { headers }),
        fetch(`/api/admin/analytics?type=revenue&period=${period}`, { headers })
      ]);

      if (isCancelled) return;

      let nextOverview: Overview = FALLBACK_OVERVIEW;
      let nextInventory: InventorySummary | null = null;
      let nextChart: RevenueChartItem[] = [];
      const warnings: string[] = [];

      if (overviewResult.status === "fulfilled") {
        if (overviewResult.value.ok) {
          const data = await overviewResult.value.json();
          nextOverview = data.overview ?? FALLBACK_OVERVIEW;
          nextInventory = data.inventory ?? null;
        } else if (overviewResult.value.status === 401 || overviewResult.value.status === 403) {
          warnings.push("登入狀態異常，部分資料可能無法讀取");
        } else {
          warnings.push("總覽資料載入失敗，已使用預設值");
        }
      } else {
        warnings.push("總覽資料載入超時，已使用預設值");
      }

      if (revenueResult.status === "fulfilled") {
        if (revenueResult.value.ok) {
          const data = await revenueResult.value.json();
          nextChart = data.chart ?? [];
        } else {
          warnings.push("營收圖表載入失敗");
        }
      } else {
        warnings.push("營收圖表載入超時");
      }

      setOverview(nextOverview);
      setInventory(nextInventory);
      setRevenueChart(nextChart);
      setError(warnings.length ? warnings.join("；") : null);
      setLoading(false);
    };

    void run();
    return () => {
      isCancelled = true;
    };
  }, [period, retryCount]);

  const maxRevenueCents = useMemo(
    () => revenueChart.reduce((max, item) => Math.max(max, item.revenueCents), 1),
    [revenueChart]
  );

  const totalStatusCount = useMemo(() => {
    if (!overview) return 0;
    return Object.values(overview.orders.byStatus).reduce((sum, count) => sum + count, 0);
  }, [overview]);

  const statusItems = useMemo(() => {
    if (!overview) return [];
    return statusMeta
      .map((meta) => {
        const count = overview.orders.byStatus[meta.key] ?? 0;
        return {
          ...meta,
          count,
          rate: percent(count, totalStatusCount)
        };
      })
      .filter((item) => item.count > 0 || item.key === "PENDING");
  }, [overview, totalStatusCount]);

  if (loading) {
    return (
      <div className={styles.stateWrap}>
        <CircularProgress size={28} />
        <div className={styles.panelSub}>載入儀表板資料中...</div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className={styles.stateWrap}>
        <div style={{ color: "#dc2626", fontWeight: 800, fontSize: 18 }}>無法載入 Dashboard</div>
        <div className={styles.panelSub}>資料格式異常</div>
        <button className={styles.retryBtn} onClick={() => setRetryCount((v) => v + 1)}>
          重新載入
        </button>
      </div>
    );
  }

  return (
    <div className={styles.daRoot}>
      {error ? (
        <div className={styles.warnBar}>
          {error}
          <button className={styles.warnBtn} onClick={() => setRetryCount((v) => v + 1)}>
            重新載入
          </button>
        </div>
      ) : null}

      <section className={styles.sectionBlock}>
        <span className={styles.sectionTag}>01</span>
        <span className={styles.sectionTitle}>儀表板 Dashboard</span>
        <span className={styles.sectionDesc}>即時數據 · 銷售圖表 · 待辦事項</span>
      </section>

      <section className={styles.statsRow}>
        <StatCard
          label="本月營收"
          value={fmtCurrency(overview.revenue.thisMonthCents)}
          change={overview.revenue.changePercent}
          accent="#4A6CF7"
          iconBg="#EEF2FF"
          icon={<span>NT</span>}
        />
        <StatCard
          label="本月訂單"
          value={`${fmtInt(overview.orders.thisMonth)} 筆`}
          change={overview.orders.changePercent}
          accent="#22C55E"
          iconBg="#F0FDF4"
          icon={<span>訂</span>}
        />
        <StatCard
          label="累積會員"
          value={`${fmtInt(overview.customers.total)} 人`}
          change={null}
          accent="#8B5CF6"
          iconBg="#F3E8FF"
          icon={<span>客</span>}
        />
        <StatCard
          label="平均客單價"
          value={fmtCurrency(overview.averageOrderValueCents)}
          change={null}
          accent="#F59E0B"
          iconBg="#FFFBEB"
          icon={<span>單</span>}
        />
      </section>

      <section className={styles.grid21}>
        <article className={`${styles.card} ${styles.panel}`}>
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.panelTitle}>營收趨勢</h2>
              <p className={styles.panelSub}>最近 {period} 天每日營收</p>
            </div>
            <div className={styles.tabs}>
              {periods.map((item) => (
                <button
                  key={item.value}
                  className={`${styles.tabBtn} ${period === item.value ? styles.tabBtnActive : ""}`}
                  onClick={() => setPeriod(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {revenueChart.length === 0 ? (
            <div className={styles.empty}>尚無此區間的營收資料</div>
          ) : (
            <>
              <div className={styles.chartRow}>
                {revenueChart.map((item, idx) => {
                  const h = Math.max(5, Math.round((item.revenueCents / maxRevenueCents) * 100));
                  const isLast = idx === revenueChart.length - 1;
                  const shortDate = item.day.slice(5).replace("-", "/");
                  return (
                    <div className={styles.chartCol} key={item.day} title={`${item.day} ${fmtCurrency(item.revenueCents)}`}>
                      <div className={styles.chartBarWrap}>
                        <div
                          className={styles.chartBar}
                          style={{
                            height: `${h}%`,
                            background: isLast
                              ? "linear-gradient(180deg, #f59e0b 0%, rgba(245, 158, 11, 0.26) 100%)"
                              : "linear-gradient(180deg, #1d4ed8 0%, rgba(37, 99, 235, 0.28) 100%)"
                          }}
                        />
                      </div>
                      <div className={styles.chartLabel}>{isLast ? "今日" : shortDate}</div>
                    </div>
                  );
                })}
              </div>
              <div className={styles.chartFoot}>
                <span>期間總營收：{fmtShortMoney(revenueChart.reduce((sum, item) => sum + item.revenueCents, 0))}</span>
                <span>總訂單：{fmtInt(revenueChart.reduce((sum, item) => sum + item.orders, 0))}</span>
              </div>
            </>
          )}
        </article>

        <article className={`${styles.card} ${styles.panel}`}>
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.panelTitle}>訂單狀態分佈</h2>
              <p className={styles.panelSub}>依目前訂單狀態統計占比</p>
            </div>
          </div>

          {statusItems.length === 0 ? (
            <div className={styles.empty}>目前沒有訂單資料</div>
          ) : (
            <div className={styles.statusList}>
              {statusItems.map((item) => (
                <div key={item.key} className={styles.statusItem}>
                  <div className={styles.statusTop}>
                    <div className={styles.statusLabel}>{item.label}</div>
                    <div className={styles.statusNum}>
                      {fmtInt(item.count)} 筆 ({item.rate}%)
                    </div>
                  </div>
                  <div className={styles.progress}>
                    <div className={styles.progressBar} style={{ width: `${item.rate}%`, background: item.color }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className={styles.grid21}>
        <article className={`${styles.card} ${styles.panel}`}>
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.panelTitle}>快速入口</h2>
              <p className={styles.panelSub}>常用作業與前台檢視連結</p>
            </div>
          </div>

          <div className={styles.quickGrid}>
            <a href="/admin/products" className={styles.quickBtn}>
              <div className={styles.quickTitle}>商品管理</div>
              <div className={styles.quickDesc}>維護商品資料與上下架</div>
            </a>
            <a href="/admin/orders" className={styles.quickBtn}>
              <div className={styles.quickTitle}>訂單與出貨</div>
              <div className={styles.quickDesc}>檢視付款、出貨、物流狀態</div>
            </a>
            <a href="/admin/inventory" className={styles.quickBtn}>
              <div className={styles.quickTitle}>庫存管理</div>
              <div className={styles.quickDesc}>追蹤低庫存與缺貨品項</div>
            </a>
            <a href="/admin/coupons" className={styles.quickBtn}>
              <div className={styles.quickTitle}>優惠券活動</div>
              <div className={styles.quickDesc}>新增優惠碼與使用條件</div>
            </a>
            <a href="/admin/blog-posts" className={styles.quickBtn}>
              <div className={styles.quickTitle}>內容管理</div>
              <div className={styles.quickDesc}>維護部落格與靜態頁面</div>
            </a>
            <a href="/" target="_blank" rel="noreferrer" className={styles.quickBtn}>
              <div className={styles.quickTitle}>前台預覽</div>
              <div className={styles.quickDesc}>快速檢查商城頁面呈現</div>
            </a>
          </div>
        </article>

        <article className={`${styles.card} ${styles.panel}`}>
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.panelTitle}>庫存健康度</h2>
              <p className={styles.panelSub}>即時商品規格庫存分佈</p>
            </div>
          </div>

          {inventory ? (
            <div className={styles.stockList}>
              <div className={styles.stockItem}>
                <div className={styles.stockLabel}>
                  <span className={styles.dot} style={{ background: "#059669" }} />
                  庫存正常（&gt; 5）
                </div>
                <div className={styles.stockValue} style={{ color: "#059669" }}>
                  {fmtInt(inventory.healthy)}
                </div>
              </div>
              <div className={styles.stockItem}>
                <div className={styles.stockLabel}>
                  <span className={styles.dot} style={{ background: "#d97706" }} />
                  庫存偏低（1-5）
                </div>
                <div className={styles.stockValue} style={{ color: "#d97706" }}>
                  {fmtInt(inventory.lowStock)}
                </div>
              </div>
              <div className={styles.stockItem}>
                <div className={styles.stockLabel}>
                  <span className={styles.dot} style={{ background: "#dc2626" }} />
                  已售完（0）
                </div>
                <div className={styles.stockValue} style={{ color: "#dc2626" }}>
                  {fmtInt(inventory.outOfStock)}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.empty}>無庫存資料</div>
          )}
        </article>
      </section>
    </div>
  );
}
