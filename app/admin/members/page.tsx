"use client";

import { useState, useEffect, useRef } from "react";
import AdminLayout from "@/components/admin/AdminPageLayout";
import {
  Button, Card, TableWrap, TableToolbar, TablePager,
  SearchInput, Badge, LoadingState, ErrorState, EmptyState,
  FormGroup, Input, Textarea, NativeSelect, SectionTitle, Toggle, Modal,
} from "@/components/admin/ui";
import { useApi, useMutation } from "@/hooks/useApi";
import { memberService, tierService } from "@/lib/services";
import type {
  Member, MemberTier, PointLedgerEntry, MemberOrderSummary,
  TierBenefitType, TierResetPeriodUnit, TierPeriodUnit,
} from "@/types/admin";

import {
  Button as MuiButton,
  Card as MuiCard,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  Box,
  Tooltip
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";


// ─── Small helpers ─────────────────────────────────────────────────────────

const fmtNT = (cents: number) => `NT$${Math.round(cents / 1).toLocaleString()}`;
const fmtDate = (s?: string) => s ? new Date(s).toLocaleDateString("zh-TW") : "—";
const fmtDateTime = (s?: string) => s ? new Date(s).toLocaleString("zh-TW", { dateStyle: "short", timeStyle: "short" }) : "—";

function Avatar({ name, color, size = 36 }: { name?: string; color?: string; size?: number }) {
  const letter = (name ?? "?")[0]?.toUpperCase();
  const bg = color ?? "#8A93B2";
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: bg + "28", border: `2px solid ${bg}40`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.38, fontWeight: 700, color: bg, flexShrink: 0,
    }}>{letter}</div>
  );
}

function TierBadge({ name, color }: { name?: string; color?: string }) {
  if (!name) return <span style={{ fontSize: 12, color: "var(--text3)" }}>—</span>;
  const c = color ?? "#8A93B2";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700,
      background: c + "18", color: c, border: `1px solid ${c}40`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: c, flexShrink: 0 }} />
      {name}
    </span>
  );
}

function PointDelta({ delta }: { delta: number }) {
  const positive = delta > 0;
  return (
    <span style={{ fontFamily: "monospace", fontWeight: 700, color: positive ? "var(--success)" : "var(--danger)" }}>
      {positive ? "+" : ""}{delta.toLocaleString()}
    </span>
  );
}

const POINT_TYPE_LABEL: Record<string, { label: string; color: string }> = {
  EARN_ORDER: { label: "消費獲得", color: "var(--success)" },
  EARN_MANUAL: { label: "手動新增", color: "var(--primary)" },
  EARN_EVENT: { label: "活動獲得", color: "var(--purple)" },
  REDEEM: { label: "點數折抵", color: "var(--warning)" },
  DEDUCT_MANUAL: { label: "手動扣除", color: "var(--danger)" },
  DEDUCT_EXPIRE: { label: "點數到期", color: "var(--text3)" },
  ADJUST: { label: "管理員調整", color: "var(--info)" },
};

const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "待確認", CONFIRMED: "已確認", PROCESSING: "處理中",
  SHIPPED: "已出貨", DELIVERED: "已完成", CANCELLED: "已取消", REFUNDED: "已退款",
};
const PAYMENT_STATUS_LABEL: Record<string, string> = {
  UNPAID: "未付款", PAID: "已付款", PARTIALLY_REFUNDED: "部分退款", FULLY_REFUNDED: "全額退款",
};

// ─── Point adjustment modal ────────────────────────────────────────────────

function PointAdjustModal({
  member, onClose, onDone,
}: { member: Member; onClose: () => void; onDone: () => void }) {
  const [delta, setDelta] = useState(0);
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<"add" | "deduct">("add");

  const { mutate, loading, error } = useMutation(
    ({ delta, note }: { delta: number; note: string }) =>
      memberService.adjustPoints(member.id, delta, note),
    { onSuccess: () => { onDone(); onClose(); } }
  );

  const finalDelta = mode === "add" ? Math.abs(delta) : -Math.abs(delta);
  const preview = member.pointBalance + finalDelta;

  return (
    <Modal title="點數調整" onClose={onClose}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <Avatar name={member.name ?? member.email} color="#4A6CF7" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{member.name ?? "—"}</div>
            <div style={{ fontSize: 11, color: "var(--text3)" }}>{member.email}</div>
          </div>
          <div style={{ marginLeft: "auto", textAlign: "right" }}>
            <div style={{ fontSize: 10, color: "var(--text3)" }}>目前點數</div>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "var(--primary)" }}>
              {member.pointBalance.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Mode tabs */}
        <div style={{ display: "flex", gap: 0, marginBottom: 14, border: "1px solid var(--border)", borderRadius: "var(--rsm)", overflow: "hidden" }}>
          {(["add", "deduct"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              style={{
                flex: 1, padding: "8px 0", fontSize: 12, fontWeight: 700, border: "none", cursor: "pointer", fontFamily: "inherit",
                background: mode === m ? (m === "add" ? "var(--success)" : "var(--danger)") : "var(--bg)",
                color: mode === m ? "#fff" : "var(--text2)",
                transition: "all .15s",
              }}>
              {m === "add" ? "＋ 新增點數" : "－ 扣除點數"}
            </button>
          ))}
        </div>

        <FormGroup label="數量" required>
          <Input
            type="number" min={1} value={delta || ""}
            onChange={(e) => setDelta(Math.max(0, Number(e.target.value)))}
            placeholder="輸入點數數量"
          />
        </FormGroup>
        <FormGroup label="備注" hint="會記錄在點數流水帳">
          <Textarea
            value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="例：生日禮金、客訴補償、錯誤扣點修正..."
            style={{ minHeight: 70 }}
          />
        </FormGroup>

        {delta > 0 && (
          <div style={{ padding: "10px 14px", borderRadius: "var(--rsm)", background: "var(--bg)", border: "1px solid var(--border)", marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span style={{ color: "var(--text3)" }}>操作後點數</span>
              <span style={{
                fontWeight: 800, fontFamily: "monospace", fontSize: 16,
                color: preview < 0 ? "var(--danger)" : "var(--primary)",
              }}>
                {preview < 0 ? "⚠ " : ""}{preview.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {preview < 0 && (
          <div className="a-warn" style={{ marginBottom: 12, fontSize: 12 }}>扣除後點數將為負數，請確認是否繼續。</div>
        )}
        {error && <div className="a-danger" style={{ marginBottom: 12, fontSize: 12 }}>{error}</div>}
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <Button variant={mode === "add" ? "success" : "danger"} loading={loading}
          disabled={delta <= 0}
          onClick={() => mutate({ delta: finalDelta, note })}
          style={{ flex: 1, justifyContent: "center" }}>
          確認{mode === "add" ? "新增" : "扣除"} {delta > 0 ? delta.toLocaleString() : ""} 點
        </Button>
        <Button variant="outline" onClick={onClose}>取消</Button>
      </div>
    </Modal>
  );
}

// ─── Member Drawer ─────────────────────────────────────────────────────────

function MemberDrawer({
  member: initMember, tiers, onClose, onUpdated,
}: {
  member: Member;
  tiers: MemberTier[];
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [tab, setTab] = useState<"overview" | "orders" | "points">("overview");
  const [member, setMember] = useState(initMember);
  const [showPointModal, setShowPointModal] = useState(false);
  const [editNote, setEditNote] = useState(false);
  const [noteVal, setNoteVal] = useState(member.adminNote ?? "");
  const [orderPage, setOrderPage] = useState(1);
  const [pointPage, setPointPage] = useState(1);

  const { data: orders, loading: oLoad } = useApi(
    () => memberService.getOrders(member.id, orderPage),
    [member.id, orderPage, tab === "orders"]
  );
  const { data: points, loading: pLoad, refetch: refetchPoints } = useApi(
    () => memberService.getPointLedger(member.id, pointPage),
    [member.id, pointPage, tab === "points"]
  );

  const { mutate: saveNote, loading: noteSaving } = useMutation(
    (note: string) => memberService.update(member.id, { adminNote: note }),
    { onSuccess: (m: any) => { setMember(mapRaw(m)); setEditNote(false); onUpdated(); } }
  );
  const { mutate: updateTier } = useMutation(
    ({ tierId, mode }: { tierId?: string; mode: "AUTO" | "MANUAL" }) =>
      memberService.update(member.id, { tierId, tierAssignMode: mode }),
    { onSuccess: (m: any) => { setMember(mapRaw(m)); onUpdated(); } }
  );
  const { mutate: toggleActive } = useMutation(
    (v: boolean) => memberService.setStatus(member.id, v),
    { onSuccess: (m: any) => { setMember(mapRaw(m)); onUpdated(); } }
  );

  function mapRaw(res: any): Member {
    return res?.id ? res : member;
  }

  const TABS = [
    { key: "overview", label: "資料 & 等級" },
    { key: "orders", label: `訂單 (${member.orderCount})` },
    { key: "points", label: "點數紀錄" },
  ] as const;

  return (
    <>
      {/* Overlay */}
      <div
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 400 }}
        onClick={onClose}
      />
      {/* Drawer */}
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0, width: 540,
        background: "#fff", zIndex: 401, display: "flex", flexDirection: "column",
        boxShadow: "-4px 0 32px rgba(74,108,247,.12)",
        animation: "slideIn .2s ease-out",
      }}>
        <style>{`@keyframes slideIn{from{transform:translateX(60px);opacity:0}to{transform:none;opacity:1}}`}</style>

        {/* Header */}
        <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <Avatar name={member.name ?? member.email} color={member.tierColor} size={44} />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{member.name ?? "（未設定）"}</span>
                <TierBadge name={member.tierName} color={member.tierColor} />
                {!member.isActive && <Badge variant="inactive">停用</Badge>}
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{member.email}</div>
              {member.phone && <div style={{ fontSize: 12, color: "var(--text3)" }}>{member.phone}</div>}
            </div>
            <button onClick={onClose}
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 22, color: "var(--text3)", lineHeight: 1, padding: "0 4px" }}>×</button>
          </div>

          {/* KPI row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8 }}>
            {[
              { label: "可用點數", value: member.pointBalance.toLocaleString(), color: "var(--primary)" },
              { label: "累積消費", value: fmtNT(member.totalSpentCents), color: "var(--text)" },
              { label: "訂單數", value: member.orderCount, color: "var(--text)" },
              { label: "加入日期", value: fmtDate(member.createdAt), color: "var(--text3)" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ textAlign: "center", padding: "8px 4px", background: "var(--bg)", borderRadius: "var(--rsm)" }}>
                <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 3 }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{
                padding: "11px 16px", fontSize: 13, fontWeight: tab === t.key ? 700 : 500,
                border: "none", background: "none", cursor: "pointer", color: tab === t.key ? "var(--primary)" : "var(--text2)",
                borderBottom: tab === t.key ? "2px solid var(--primary)" : "2px solid transparent",
                fontFamily: "inherit", transition: "all .15s",
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>

          {/* ── Tab: Overview ── */}
          {tab === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {/* 等級卡 */}
              <Card>
                <SectionTitle>會員等級</SectionTitle>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                  <FormGroup label="當前等級" style={{ marginBottom: 0 }}>
                    <NativeSelect
                      value={member.tierId ?? ""}
                      onChange={(e) => {
                        const id = e.target.value || undefined;
                        updateTier({ tierId: id, mode: "MANUAL" });
                      }}
                    >
                      <option value="">— 無等級 —</option>
                      {tiers.filter((t) => t.isActive).sort((a, b) => a.sortOrder - b.sortOrder).map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </NativeSelect>
                  </FormGroup>
                  <FormGroup label="指派方式" style={{ marginBottom: 0 }}>
                    <NativeSelect
                      value={member.tierAssignMode}
                      onChange={(e) => updateTier({ tierId: member.tierId, mode: e.target.value as "AUTO" | "MANUAL" })}
                    >
                      <option value="AUTO">🤖 系統自動</option>
                      <option value="MANUAL">✏️ 手動指定</option>
                    </NativeSelect>
                  </FormGroup>
                </div>
                {member.tierAssignMode === "MANUAL" && (
                  <div className="a-warn" style={{ fontSize: 12 }}>
                    手動模式下，系統不會根據消費自動異動等級。
                  </div>
                )}
                {member.tierAssignedAt && (
                  <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 6 }}>
                    最後等級異動：{fmtDateTime(member.tierAssignedAt)}
                  </div>
                )}
              </Card>

              {/* 消費統計卡 */}
              <Card>
                <SectionTitle>消費統計</SectionTitle>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { label: "歷史累積消費", value: fmtNT(member.totalSpentCents) },
                    { label: "當期累積消費", value: fmtNT(member.periodSpentCents) },
                    { label: "累積點數（生涯）", value: `${member.pointLifetime.toLocaleString()} 點` },
                    { label: "上次下單", value: fmtDateTime(member.lastOrderAt) },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-l)", paddingBottom: 8 }}>
                      <span style={{ fontSize: 12, color: "var(--text3)" }}>{label}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, fontFamily: "monospace" }}>{value}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* 帳號狀態卡 */}
              <Card>
                <SectionTitle>帳號設定</SectionTitle>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>帳號狀態</div>
                    <div style={{ fontSize: 11, color: "var(--text3)" }}>停用後無法登入前台</div>
                  </div>
                  <Toggle checked={member.isActive} onChange={(v) => toggleActive(v)} label={member.isActive ? "啟用中" : "已停用"} />
                </div>
                <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4 }}>
                  會員 ID：<span style={{ fontFamily: "monospace" }}>{member.id.slice(0, 12)}…</span>
                </div>
              </Card>

              {/* 後台備注 */}
              <Card>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <SectionTitle style={{ marginBottom: 0, borderBottom: "none", paddingBottom: 0 }}>後台備注</SectionTitle>
                  <Button variant="outline" size="sm" onClick={() => setEditNote(!editNote)}>
                    {editNote ? "取消" : "編輯"}
                  </Button>
                </div>
                {editNote ? (
                  <>
                    <Textarea value={noteVal} onChange={(e) => setNoteVal(e.target.value)}
                      placeholder="僅後台可見的備注，例如：特殊客戶、需要特別注意..." style={{ minHeight: 80 }} />
                    <Button variant="primary" size="sm" loading={noteSaving}
                      onClick={() => saveNote(noteVal)} style={{ marginTop: 8 }}>儲存備注</Button>
                  </>
                ) : (
                  <div style={{ fontSize: 13, color: member.adminNote ? "var(--text)" : "var(--text3)", lineHeight: 1.6, minHeight: 40 }}>
                    {member.adminNote || "尚無備注"}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* ── Tab: Orders ── */}
          {tab === "orders" && (
            <div>
              {oLoad && <LoadingState />}
              {!oLoad && orders && (
                <>
                  {orders.data.length === 0 ? (
                    <EmptyState label="訂單" />
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {orders.data.map((o) => (
                        <div key={o.id} style={{ padding: "12px 14px", border: "1px solid var(--border)", borderRadius: "var(--rsm)", background: "#fff" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                            <span style={{ fontFamily: "monospace", fontWeight: 700, fontSize: 13 }}>{o.orderNumber}</span>
                            <span style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--primary)" }}>
                              {fmtNT(o.totalCents)}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <span className="badge b-pend" style={{ fontSize: 10 }}>
                              {ORDER_STATUS_LABEL[o.status] ?? o.status}
                            </span>
                            <span className={`badge ${o.paymentStatus === "PAID" ? "b-paid" : "b-warn"}`} style={{ fontSize: 10 }}>
                              {PAYMENT_STATUS_LABEL[o.paymentStatus] ?? o.paymentStatus}
                            </span>
                            <span style={{ fontSize: 11, color: "var(--text3)", marginLeft: "auto" }}>{fmtDateTime(o.createdAt)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {orders.total > 10 && (
                    <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 14 }}>
                      <Button variant="outline" size="sm" disabled={orderPage <= 1} onClick={() => setOrderPage((p) => p - 1)}>‹</Button>
                      <span style={{ fontSize: 12, color: "var(--text3)", lineHeight: "28px" }}>第 {orderPage} 頁</span>
                      <Button variant="outline" size="sm" disabled={orderPage * 10 >= orders.total} onClick={() => setOrderPage((p) => p + 1)}>›</Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── Tab: Points ── */}
          {tab === "points" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ display: "flex", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 10, color: "var(--text3)" }}>可用點數</div>
                    <div style={{ fontSize: 22, fontWeight: 800, fontFamily: "monospace", color: "var(--primary)" }}>
                      {member.pointBalance.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: "var(--text3)" }}>生涯累積</div>
                    <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "monospace", color: "var(--text2)" }}>
                      {member.pointLifetime.toLocaleString()}
                    </div>
                  </div>
                </div>
                <Button variant="primary" size="sm" onClick={() => setShowPointModal(true)}
                  icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 12, height: 12 }}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>}>
                  調整點數
                </Button>
              </div>

              {pLoad && <LoadingState />}
              {!pLoad && points && (
                <>
                  {points.data.length === 0 ? (
                    <EmptyState label="點數紀錄" />
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                      {points.data.map((e, i) => {
                        const meta = POINT_TYPE_LABEL[e.type] ?? { label: e.type, color: "var(--text3)" };
                        return (
                          <div key={e.id} style={{
                            display: "grid", gridTemplateColumns: "1fr auto",
                            padding: "10px 12px", background: i % 2 === 0 ? "#fff" : "var(--bg)",
                            borderRadius: i === 0 ? "var(--rsm) var(--rsm) 0 0" : i === points.data.length - 1 ? "0 0 var(--rsm) var(--rsm)" : 0,
                            border: "1px solid var(--border-l)",
                          }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 10, background: meta.color + "15", color: meta.color }}>
                                  {meta.label}
                                </span>
                                {e.note && <span style={{ fontSize: 11, color: "var(--text2)" }}>{e.note}</span>}
                              </div>
                              <div style={{ fontSize: 11, color: "var(--text3)" }}>{fmtDateTime(e.createdAt)}</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <PointDelta delta={e.delta} />
                              <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>
                                餘 {e.balanceAfter.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {points.total > 20 && (
                    <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 14 }}>
                      <Button variant="outline" size="sm" disabled={pointPage <= 1} onClick={() => setPointPage((p) => p - 1)}>‹</Button>
                      <span style={{ fontSize: 12, color: "var(--text3)", lineHeight: "28px" }}>第 {pointPage} 頁</span>
                      <Button variant="outline" size="sm" disabled={pointPage * 20 >= points.total} onClick={() => setPointPage((p) => p + 1)}>›</Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {showPointModal && (
        <PointAdjustModal
          member={member}
          onClose={() => setShowPointModal(false)}
          onDone={() => { refetchPoints(); onUpdated(); }}
        />
      )}
    </>
  );
}

// ─── Member List ───────────────────────────────────────────────────────────

function MemberList({ tiers }: { tiers: MemberTier[] }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [tierId, setTierId] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<Member | null>(null);

  const { data, loading, error, refetch } = useApi(
    () => memberService.list({ page, pageSize: 20, search, tierId, status }),
    [page, search, tierId, status]
  );

  return (
    <>
      <Box sx={{ bgcolor: "background.paper", borderRadius: 2, border: 1, borderColor: "divider", overflow: "hidden" }}>
        <TableToolbar>
          <SearchInput placeholder="搜尋姓名、Email、手機..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
          <select value={tierId} onChange={(e) => { setTierId(e.target.value); setPage(1); }} className="flt">
            <option value="">全部等級</option>
            {tiers.sort((a, b) => a.sortOrder - b.sortOrder).map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="flt">
            <option value="">全部狀態</option>
            <option value="active">啟用中</option>
            <option value="inactive">已停用</option>
          </select>
          <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text3)" }}>
            共 {data?.total ?? "—"} 位會員
          </span>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data && data.data.length === 0 && <EmptyState label="會員" />}

        {data && data.data.length > 0 && (
          <>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: "grey.50" }}>
                  <TableRow>
                    {["會員", "等級", "可用點數", "累積消費", "訂單數", "最後下單", "狀態", "操作"].map((h) => (
                      <TableCell key={h} sx={{ fontWeight: 600, color: "text.secondary", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.data.map((m) => (
                    <TableRow key={m.id} hover onClick={() => setSelected(m)} sx={{ cursor: "pointer" }}>
                      {/* 會員 */}
                      <TableCell>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <Avatar name={m.name ?? m.email} color={m.tierColor} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{m.name ?? "（未設定）"}</div>
                            <div style={{ fontSize: 11, color: "var(--text3)" }}>{m.email}</div>
                            {m.phone && <div style={{ fontSize: 11, color: "var(--text3)" }}>{m.phone}</div>}
                          </div>
                        </div>
                      </TableCell>
                      {/* 等級 */}
                      <TableCell>
                        <TierBadge name={m.tierName} color={m.tierColor} />
                        {m.tierAssignMode === "MANUAL" && (
                          <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 3 }}>手動指定</div>
                        )}
                      </TableCell>
                      {/* 點數 */}
                      <TableCell sx={{ fontFamily: "monospace", fontWeight: 700, color: "primary.main" }}>
                        {m.pointBalance.toLocaleString()}
                      </TableCell>
                      {/* 消費 */}
                      <TableCell sx={{ fontFamily: "monospace", fontWeight: 600 }}>
                        {fmtNT(m.totalSpentCents)}
                      </TableCell>
                      {/* 訂單數 */}
                      <TableCell sx={{ fontFamily: "monospace" }}>{m.orderCount}</TableCell>
                      {/* 最後下單 */}
                      <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>{fmtDate(m.lastOrderAt)}</TableCell>
                      {/* 狀態 */}
                      <TableCell>
                        {m.isActive
                          ? <Chip size="small" color="success" label="啟用中" />
                          : <Chip size="small" color="default" label="已停用" />}
                      </TableCell>
                      {/* 操作 */}
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <MuiButton variant="outlined" size="small" onClick={() => setSelected(m)}>查看</MuiButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ borderTop: 1, borderColor: "divider" }}>
              <TablePagination
                component="div"
                count={data.total}
                page={page - 1}
                onPageChange={(e, p) => setPage(p + 1)}
                rowsPerPage={20}
                rowsPerPageOptions={[20]}
              />
            </Box>
          </>
        )}
      </Box>

      {selected && (
        <MemberDrawer
          member={selected}
          tiers={tiers}
          onClose={() => setSelected(null)}
          onUpdated={refetch}
        />
      )}
    </>
  );
}

// ─── Tier Form ─────────────────────────────────────────────────────────────

const PRESET_COLORS = ["#8A93B2", "#F59E0B", "#EF4444", "#6366F1", "#14B8A6", "#EC4899", "#10B981", "#F97316"];

function TierForm({
  tier, onBack, onSaved,
}: { tier?: MemberTier; onBack: () => void; onSaved: () => void }) {
  const isEdit = !!tier;
  const [form, setForm] = useState({
    code: tier?.code ?? "",
    name: tier?.name ?? "",
    color: tier?.color ?? "#8A93B2",
    sortOrder: tier?.sortOrder ?? 0,
    isActive: tier?.isActive ?? true,
    description: tier?.description ?? "",
    // Thresholds
    spendThreshold: tier?.spendThresholdCents ? tier.spendThresholdCents / 100 : 0,
    orderCountThreshold: tier?.orderCountThreshold ?? 0,
    requireBoth: tier?.requireBoth ?? false,
    // Reset
    resetPeriodValue: tier?.resetPeriodValue ?? 0,
    resetPeriodUnit: (tier?.resetPeriodUnit ?? "MONTH") as TierResetPeriodUnit,
    // Benefit
    benefitType: (tier?.benefitType ?? "NONE") as TierBenefitType,
    discountPct: tier?.discountPct ?? 0,
    cashbackCents: tier?.cashbackCents ? tier.cashbackCents / 100 : 0,
    cashbackPeriodValue: tier?.cashbackPeriodValue ?? 6,
    cashbackPeriodUnit: (tier?.cashbackPeriodUnit ?? "MONTH") as TierPeriodUnit,
    benefitNote: tier?.benefitNote ?? "",
    adminRule: tier?.adminRule ?? "",
  });

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const { mutate: save, loading, error } = useMutation(
    (f: typeof form) => {
      const body: Partial<MemberTier> = {
        code: f.code,
        name: f.name,
        color: f.color,
        sortOrder: f.sortOrder,
        isActive: f.isActive,
        description: f.description || undefined,
        spendThresholdCents: f.spendThreshold > 0 ? Math.round(f.spendThreshold * 100) : undefined,
        orderCountThreshold: f.orderCountThreshold > 0 ? f.orderCountThreshold : undefined,
        requireBoth: f.requireBoth,
        resetPeriodValue: f.resetPeriodValue > 0 ? f.resetPeriodValue : undefined,
        resetPeriodUnit: f.resetPeriodValue > 0 ? f.resetPeriodUnit : undefined,
        benefitType: f.benefitType,
        discountPct: f.benefitType === "PERMANENT_DISCOUNT" ? f.discountPct : undefined,
        cashbackCents: f.benefitType === "PERIODIC_CASHBACK" ? Math.round(f.cashbackCents * 100) : undefined,
        cashbackPeriodValue: f.benefitType === "PERIODIC_CASHBACK" ? f.cashbackPeriodValue : undefined,
        cashbackPeriodUnit: f.benefitType === "PERIODIC_CASHBACK" ? f.cashbackPeriodUnit : undefined,
        benefitNote: f.benefitNote || undefined,
        adminRule: f.adminRule || undefined,
      };
      return isEdit ? tierService.update(tier.id, body) : tierService.create(body);
    },
    { onSuccess: onSaved }
  );

  const benefitOptions: { type: TierBenefitType; icon: string; label: string; hint: string }[] = [
    { type: "NONE", icon: "🏅", label: "無折扣", hint: "僅有等級標示，無實質折扣" },
    { type: "PERMANENT_DISCOUNT", icon: "💸", label: "永久折扣", hint: "下單時自動套用折扣百分比" },
    { type: "PERIODIC_CASHBACK", icon: "🎁", label: "定期消費金", hint: "每隔一段時間發放消費金至帳戶" },
  ];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Button variant="outline" size="sm" onClick={onBack}>← 返回等級列表</Button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{isEdit ? `編輯：${tier.name}` : "新增等級"}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* 基本設定 */}
          <Card>
            <SectionTitle>基本設定</SectionTitle>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <FormGroup label="等級名稱" required>
                <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="例：銀卡會員" />
              </FormGroup>
              <FormGroup label="程式代碼" required hint="英數字，唯一識別碼">
                <Input value={form.code} onChange={(e) => set("code", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} placeholder="例：silver" />
              </FormGroup>
            </div>
            <FormGroup label="等級描述">
              <Input value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="對外顯示的等級說明" />
            </FormGroup>
            <FormGroup label="等級顏色">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {PRESET_COLORS.map((c) => (
                  <div key={c} onClick={() => set("color", c)}
                    style={{
                      width: 28, height: 28, borderRadius: "50%", background: c, cursor: "pointer",
                      border: form.color === c ? `3px solid ${c}` : "2px solid transparent",
                      outline: form.color === c ? `2px solid ${c}40` : "none",
                      transition: "all .15s",
                    }} />
                ))}
                <input type="color" value={form.color} onChange={(e) => set("color", e.target.value)}
                  style={{ width: 32, height: 32, borderRadius: 6, border: "1px solid var(--border)", cursor: "pointer", padding: 2 }} />
                <span style={{ fontSize: 11, color: "var(--text3)" }}>自訂：{form.color}</span>
              </div>
              <div style={{ marginTop: 10 }}>
                <TierBadge name={form.name || "預覽"} color={form.color} />
              </div>
            </FormGroup>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <FormGroup label="排序" hint="數字越小越低階" style={{ marginBottom: 0 }}>
                <Input type="number" min={0} value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} />
              </FormGroup>
              <FormGroup label="狀態" style={{ marginBottom: 0 }}>
                <div style={{ paddingTop: 8 }}>
                  <Toggle checked={form.isActive} onChange={(v) => set("isActive", v)} label={form.isActive ? "啟用" : "停用"} />
                </div>
              </FormGroup>
            </div>
          </Card>

          {/* 升級門檻 */}
          <Card>
            <SectionTitle>升級門檻</SectionTitle>
            <div className="a-info" style={{ fontSize: 12 }}>
              設定後，系統會自動計算符合條件的會員並升級（僅對「系統自動」模式的會員生效）
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>
              <FormGroup label="累積消費門檻（NT$）" hint="0 = 不設條件" style={{ marginBottom: 0 }}>
                <Input type="number" min={0} value={form.spendThreshold}
                  onChange={(e) => set("spendThreshold", Number(e.target.value))} placeholder="0" />
              </FormGroup>
              <FormGroup label="訂單數門檻" hint="0 = 不設條件" style={{ marginBottom: 0 }}>
                <Input type="number" min={0} value={form.orderCountThreshold}
                  onChange={(e) => set("orderCountThreshold", Number(e.target.value))} placeholder="0" />
              </FormGroup>
            </div>
            {form.spendThreshold > 0 && form.orderCountThreshold > 0 && (
              <FormGroup label="門檻計算方式" style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  {[false, true].map((v) => (
                    <label key={String(v)}
                      style={{
                        flex: 1, display: "flex", alignItems: "center", gap: 8,
                        padding: "8px 12px", borderRadius: "var(--rsm)", cursor: "pointer",
                        background: form.requireBoth === v ? "var(--primary-bg)" : "var(--bg)",
                        border: `1.5px solid ${form.requireBoth === v ? "var(--primary)" : "var(--border)"}`,
                      }}>
                      <input type="radio" name="requireBoth" checked={form.requireBoth === v}
                        onChange={() => set("requireBoth", v)} style={{ accentColor: "var(--primary)" }} />
                      <span style={{ fontSize: 12, fontWeight: 600 }}>
                        {v ? "兩者都需達到（AND）" : "達到其中一個即可（OR）"}
                      </span>
                    </label>
                  ))}
                </div>
              </FormGroup>
            )}

            {/* 重置期限 */}
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, marginTop: 4 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", marginBottom: 10 }}>消費累積重置</div>
              <div style={{ display: "grid", gridTemplateColumns: "100px 120px 1fr", gap: 10, alignItems: "end" }}>
                <FormGroup label="每隔" style={{ marginBottom: 0 }}>
                  <Input type="number" min={0} value={form.resetPeriodValue}
                    onChange={(e) => set("resetPeriodValue", Number(e.target.value))}
                    placeholder="0 = 不重置" />
                </FormGroup>
                <FormGroup label="單位" style={{ marginBottom: 0 }}>
                  <NativeSelect value={form.resetPeriodUnit} onChange={(e) => set("resetPeriodUnit", e.target.value as TierResetPeriodUnit)}>
                    <option value="MONTH">個月</option>
                    <option value="YEAR">年</option>
                  </NativeSelect>
                </FormGroup>
                <div style={{ fontSize: 12, color: "var(--text3)", paddingBottom: 10 }}>
                  {form.resetPeriodValue > 0
                    ? `每 ${form.resetPeriodValue} 個${form.resetPeriodUnit === "MONTH" ? "月" : "年"}重算消費累積，未達標則降級`
                    : "設為 0 = 消費永不重置，終身有效"}
                </div>
              </div>
            </div>
          </Card>

          {/* 折扣福利 */}
          <Card>
            <SectionTitle>折扣福利</SectionTitle>
            <FormGroup label="福利類型" required style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {benefitOptions.map(({ type, icon, label, hint }) => (
                  <label key={type}
                    style={{
                      display: "flex", alignItems: "flex-start", gap: 10,
                      padding: "10px 12px", borderRadius: "var(--rsm)", cursor: "pointer",
                      background: form.benefitType === type ? "var(--primary-bg)" : "var(--bg)",
                      border: `1.5px solid ${form.benefitType === type ? "var(--primary)" : "var(--border)"}`,
                    }}>
                    <input type="radio" name="benefitType" value={type}
                      checked={form.benefitType === type}
                      onChange={() => set("benefitType", type)}
                      style={{ marginTop: 2, accentColor: "var(--primary)" }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: form.benefitType === type ? "var(--primary)" : "var(--text)" }}>
                        {icon} {label}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{hint}</div>
                    </div>
                  </label>
                ))}
              </div>
            </FormGroup>

            {/* PERMANENT_DISCOUNT 設定 */}
            {form.benefitType === "PERMANENT_DISCOUNT" && (
              <div style={{ padding: "14px", background: "var(--bg)", borderRadius: "var(--rsm)", border: "1px solid var(--border)", marginBottom: 14 }}>
                <FormGroup label="折扣百分比（%）" hint="例：輸入 20 = 打 8 折；輸入 10 = 打 9 折" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Input type="number" min={0} max={100} value={form.discountPct}
                      onChange={(e) => set("discountPct", Number(e.target.value))}
                      style={{ maxWidth: 100 }} />
                    <span style={{ fontSize: 13, color: "var(--text2)" }}>% 折扣</span>
                    {form.discountPct > 0 && (
                      <span style={{ fontSize: 13, fontWeight: 700, color: "var(--success)" }}>
                        = 打 {((100 - form.discountPct) / 10).toFixed(1)} 折
                      </span>
                    )}
                  </div>
                </FormGroup>
              </div>
            )}

            {/* PERIODIC_CASHBACK 設定 */}
            {form.benefitType === "PERIODIC_CASHBACK" && (
              <div style={{ padding: "14px", background: "var(--bg)", borderRadius: "var(--rsm)", border: "1px solid var(--border)", marginBottom: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 100px", gap: 12, alignItems: "end" }}>
                  <FormGroup label="每次發放消費金（NT$）" style={{ marginBottom: 0 }}>
                    <Input type="number" min={0} value={form.cashbackCents}
                      onChange={(e) => set("cashbackCents", Number(e.target.value))} placeholder="500" />
                  </FormGroup>
                  <FormGroup label="每" style={{ marginBottom: 0 }}>
                    <Input type="number" min={1} value={form.cashbackPeriodValue}
                      onChange={(e) => set("cashbackPeriodValue", Number(e.target.value))} />
                  </FormGroup>
                  <FormGroup label="單位" style={{ marginBottom: 0 }}>
                    <NativeSelect value={form.cashbackPeriodUnit}
                      onChange={(e) => set("cashbackPeriodUnit", e.target.value as TierPeriodUnit)}>
                      <option value="MONTH">個月</option>
                      <option value="YEAR">年</option>
                    </NativeSelect>
                  </FormGroup>
                </div>
                {form.cashbackCents > 0 && (
                  <div style={{ marginTop: 10, fontSize: 12, color: "var(--text2)" }}>
                    每 {form.cashbackPeriodValue} 個{form.cashbackPeriodUnit === "MONTH" ? "月" : "年"}，
                    自動發放 NT${form.cashbackCents.toLocaleString()} 消費金至會員帳戶
                  </div>
                )}
              </div>
            )}

            <FormGroup label="權益說明" hint="顯示在前台會員頁面，向客人說明等級福利" style={{ marginBottom: 0 }}>
              <Textarea value={form.benefitNote} onChange={(e) => set("benefitNote", e.target.value)}
                placeholder="例：享有全年8折優惠、生日雙倍點數、免費升級運費..." style={{ minHeight: 80 }} />
            </FormGroup>
          </Card>

          {/* 後台規則備注 */}
          <Card>
            <SectionTitle>後台規則備注</SectionTitle>
            <FormGroup label="管理規則說明" hint="僅後台可見，記錄此等級的操作規範" style={{ marginBottom: 0 }}>
              <Textarea value={form.adminRule} onChange={(e) => set("adminRule", e.target.value)}
                placeholder="例：手動升級須主管審核、發放消費金需於月底前執行..." style={{ minHeight: 80 }} />
            </FormGroup>
          </Card>
        </div>

        {/* Right: Preview & Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card>
            <SectionTitle>等級預覽</SectionTitle>
            <div style={{
              padding: 16, borderRadius: "var(--rsm)",
              background: form.color + "0C", border: `1.5px solid ${form.color}30`,
              textAlign: "center",
            }}>
              <TierBadge name={form.name || "等級名稱"} color={form.color} />
              <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 8 }}>{form.description || "等級描述"}</div>
              {form.benefitType === "PERMANENT_DISCOUNT" && form.discountPct > 0 && (
                <div style={{ fontSize: 13, fontWeight: 700, color: form.color, marginTop: 8 }}>
                  全館 {100 - form.discountPct}% off
                </div>
              )}
              {form.benefitType === "PERIODIC_CASHBACK" && form.cashbackCents > 0 && (
                <div style={{ fontSize: 13, fontWeight: 700, color: form.color, marginTop: 8 }}>
                  每{form.cashbackPeriodValue}{form.cashbackPeriodUnit === "MONTH" ? "月" : "年"} 送 NT${form.cashbackCents.toLocaleString()}
                </div>
              )}
            </div>

            {/* Upgrade condition summary */}
            <div style={{ marginTop: 14, fontSize: 12 }}>
              {form.spendThreshold > 0 || form.orderCountThreshold > 0 ? (
                <div>
                  <div style={{ fontWeight: 700, color: "var(--text2)", marginBottom: 6 }}>升級條件</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {form.spendThreshold > 0 && (
                      <div style={{ color: "var(--text3)" }}>
                        累積消費 ≥ NT${form.spendThreshold.toLocaleString()}
                      </div>
                    )}
                    {form.orderCountThreshold > 0 && (
                      <div style={{ color: "var(--text3)" }}>
                        訂單數 ≥ {form.orderCountThreshold} 筆
                      </div>
                    )}
                    {form.spendThreshold > 0 && form.orderCountThreshold > 0 && (
                      <div style={{ fontWeight: 700, color: form.requireBoth ? "var(--danger)" : "var(--success)", fontSize: 11 }}>
                        {form.requireBoth ? "兩者皆需達到" : "達到其一即可"}
                      </div>
                    )}
                    {form.resetPeriodValue > 0 && (
                      <div style={{ color: "var(--warning)", marginTop: 4 }}>
                        每 {form.resetPeriodValue} 個{form.resetPeriodUnit === "MONTH" ? "月" : "年"}重算
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ color: "var(--text3)" }}>無消費門檻（所有會員適用）</div>
              )}
            </div>
          </Card>

          <Card>
            {error && <div className="a-danger" style={{ marginBottom: 12, fontSize: 12 }}>{error}</div>}
            <Button variant="primary" loading={loading} onClick={() => save(form)}
              style={{ width: "100%", justifyContent: "center", marginBottom: 8 }}>
              {isEdit ? "儲存變更" : "建立等級"}
            </Button>
            <Button variant="outline" onClick={onBack} style={{ width: "100%", justifyContent: "center" }}>取消</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── Tier Settings (List + Form) ──────────────────────────────────────────

function TierSettings() {
  const [editing, setEditing] = useState<MemberTier | undefined>();
  const [creating, setCreating] = useState(false);

  const { data: tiers, loading, error, refetch } = useApi(() => tierService.list(), []);
  const { mutate: remove } = useMutation(
    (id: string) => tierService.remove(id),
    { onSuccess: refetch }
  );

  if (creating || editing) {
    return (
      <TierForm
        tier={editing}
        onBack={() => { setCreating(false); setEditing(undefined); }}
        onSaved={() => { setCreating(false); setEditing(undefined); refetch(); }}
      />
    );
  }

  const sorted = [...(tiers ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <Button variant="primary" onClick={() => setCreating(true)}
          icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>}>
          新增等級
        </Button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && sorted.length === 0 && (
        <Card style={{ textAlign: "center", padding: 48 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏅</div>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>尚未建立任何會員等級</div>
          <div style={{ fontSize: 13, color: "var(--text3)", marginBottom: 20 }}>建立等級後，系統可根據消費自動升降級</div>
          <Button variant="primary" onClick={() => setCreating(true)}>立即建立第一個等級</Button>
        </Card>
      )}

      {sorted.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {sorted.map((t) => (
            <div key={t.id} style={{
              display: "grid", gridTemplateColumns: "auto 1fr auto auto", alignItems: "center", gap: 16,
              padding: "16px 20px", background: "#fff", borderRadius: "var(--rlg)",
              border: `1.5px solid ${t.isActive ? t.color + "30" : "var(--border)"}`,
              boxShadow: "var(--shadow-sm)", opacity: t.isActive ? 1 : 0.6,
            }}>
              {/* Left: Badge + color bar */}
              <div style={{ width: 6, height: 48, borderRadius: 3, background: t.color, flexShrink: 0 }} />

              {/* Info */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 5 }}>
                  <TierBadge name={t.name} color={t.color} />
                  <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text3)" }}>{t.code}</span>
                  {!t.isActive && <Badge variant="inactive">停用</Badge>}
                  <span style={{ fontSize: 11, color: "var(--text3)", marginLeft: "auto" }}>
                    {t.userCount ?? 0} 位會員
                  </span>
                </div>
                <div style={{ display: "flex", gap: 12, fontSize: 12, color: "var(--text3)", flexWrap: "wrap" }}>
                  {t.spendThresholdCents && (
                    <span>💰 消費 ≥ {fmtNT(t.spendThresholdCents)}</span>
                  )}
                  {t.orderCountThreshold && (
                    <span>📦 訂單 ≥ {t.orderCountThreshold} 筆</span>
                  )}
                  {t.resetPeriodValue && (
                    <span>🔄 每 {t.resetPeriodValue}{t.resetPeriodUnit === "MONTH" ? "月" : "年"}重算</span>
                  )}
                  {t.benefitType === "PERMANENT_DISCOUNT" && t.discountPct && (
                    <span style={{ color: "var(--success)", fontWeight: 700 }}>💸 全館 {100 - t.discountPct}% off</span>
                  )}
                  {t.benefitType === "PERIODIC_CASHBACK" && t.cashbackCents && (
                    <span style={{ color: "var(--primary)", fontWeight: 700 }}>
                      🎁 每{t.cashbackPeriodValue}{t.cashbackPeriodUnit === "MONTH" ? "月" : "年"}送 {fmtNT(t.cashbackCents)}
                    </span>
                  )}
                  {t.benefitType === "NONE" && <span>🏅 無折扣福利</span>}
                </div>
              </div>

              {/* Actions */}
              <Button variant="outline" size="sm" onClick={() => setEditing(t)}>編輯</Button>
              <Button variant="danger" size="sm"
                onClick={() => { if (confirm(`確定刪除「${t.name}」等級？此操作無法復原。`)) remove(t.id); }}>
                刪除
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────

export default function MembersPage() {
  const [tab, setTab] = useState<"members" | "tiers">("members");
  const { data: tiers } = useApi(() => tierService.list(), []);

  return (
    <AdminLayout
      title="會員管理"
      subtitle="管理會員資料、等級、紅利點數與消費統計"
    >
      {/* Tab nav */}
      <div style={{
        display: "flex", gap: 0, marginBottom: 20,
        border: "1px solid var(--border)", borderRadius: "var(--r)",
        overflow: "hidden", background: "#fff", width: "fit-content",
        boxShadow: "var(--shadow-sm)",
      }}>
        {([
          { key: "members", label: "👥 會員列表", icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" },
          { key: "tiers", label: "🏅 等級設定", icon: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" },
        ] as const).map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)}
            style={{
              padding: "10px 22px", fontSize: 13, fontWeight: tab === key ? 700 : 500,
              border: "none", cursor: "pointer", fontFamily: "inherit",
              background: tab === key ? "var(--primary)" : "#fff",
              color: tab === key ? "#fff" : "var(--text2)",
              transition: "all .15s",
            }}>
            {label}
          </button>
        ))}
      </div>

      {tab === "members" && <MemberList tiers={tiers ?? []} />}
      {tab === "tiers" && <TierSettings />}
    </AdminLayout>
  );
}
