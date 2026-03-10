"use client";

/**
 * ui.tsx — 與 HTML 設計稿 class 名稱完全一致的元件庫
 *
 * 所有元件使用 className（對應 globals.css），不再用 inline style objects。
 * 確保在 app/admin/layout.tsx 引入 globals.css 後就能正確顯示。
 */

import { ReactNode, CSSProperties } from "react";

// ─── Badge ────────────────────────────────────────────────────────────────────

type BadgeVariant = "active" | "draft" | "inactive" | "pending" | "paid" | "shipped" | "done" | "new" | "warning" | "danger";

const BADGE_CLASS: Record<BadgeVariant, string> = {
  active:   "badge b-on",
  done:     "badge b-done",
  paid:     "badge b-paid",
  new:      "badge b-new",
  shipped:  "badge b-ship",
  pending:  "badge b-pend",
  warning:  "badge b-warn",
  draft:    "badge b-draft",
  inactive: "badge b-off",
  danger:   "badge b-err",
};

const BADGE_DOT: Record<BadgeVariant, boolean> = {
  active: true, done: false, paid: true, new: true, shipped: true,
  pending: true, warning: true, draft: true, inactive: true, danger: true,
};

export function Badge({ variant, children }: { variant: BadgeVariant; children: ReactNode }) {
  return (
    <span className={BADGE_CLASS[variant]}>
      {BADGE_DOT[variant] && <span className="bdot" />}
      {children}
    </span>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────

type ButtonVariant = "primary" | "outline" | "danger" | "success";
type ButtonSize    = "sm" | "md" | "xs";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
}

export function Button({ variant = "primary", size = "md", icon, loading, children, disabled, style, className, ...rest }: ButtonProps) {
  const cls = [
    "btn",
    `btn-${variant}`,
    size !== "md" ? `btn-${size}` : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  return (
    <button disabled={disabled || loading} className={cls}
      style={{ opacity: (disabled || loading) ? 0.6 : 1, cursor: (disabled || loading) ? "not-allowed" : "pointer", ...style }}
      {...rest}>
      {loading
        ? <svg viewBox="0 0 24 24" fill="none" style={{ width: 13, height: 13, animation: "spin .7s linear infinite" }}>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity=".3"/>
            <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
          </svg>
        : icon}
      {children}
    </button>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

export function Card({ children, style, className }: { children: ReactNode; style?: CSSProperties; className?: string }) {
  return <div className={`card${className ? " " + className : ""}`} style={style}>{children}</div>;
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="card-header">
      <div>
        <div className="card-title">{title}</div>
        {subtitle && <div className="card-sub">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

// ─── Table primitives ────────────────────────────────────────────────────────

export function TableWrap({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div className="tbl-wrap" style={style}>{children}</div>;
}

export function TableHead({ title, subtitle, action }: { title?: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="tbl-head">
      <div>
        {title && <div className="tbl-head-title">{title}</div>}
        {subtitle && <div className="tbl-head-sub">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

export function TableToolbar({ children }: { children: ReactNode }) {
  return <div className="tbl-toolbar">{children}</div>;
}

export function SearchInput({ placeholder, value, onChange }: {
  placeholder?: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="search-box">
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--text3)" strokeWidth={2} style={{ width: 13, height: 13, flexShrink: 0 }}>
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function FilterSelect({ value, onChange, children }: {
  value: string; onChange: (v: string) => void; children: ReactNode;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="flt">
      {children}
    </select>
  );
}

export function TableCount({ total }: { total?: number }) {
  return <span className="tbl-count">共 {total ?? "—"} 筆</span>;
}

export function TablePager({ page, pageSize, total, onPageChange }: {
  page: number; pageSize: number; total: number; onPageChange: (p: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, total);
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1);

  return (
    <div className="tbl-pager">
      <span className="page-info">第 {from}–{to} 筆，共 {total} 筆</span>
      <div className="page-btns">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>‹</Button>
        {pages.map((p) => (
          <Button key={p} variant={p === page ? "primary" : "outline"} size="sm" onClick={() => onPageChange(p)}>{p}</Button>
        ))}
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>›</Button>
      </div>
    </div>
  );
}

// ─── Form inputs ──────────────────────────────────────────────────────────────

export function FormGroup({ label, required, hint, style, children }: {
  label?: string; required?: boolean; hint?: string; style?: CSSProperties; children: ReactNode;
}) {
  return (
    <div className="form-group" style={style}>
      {label && <label className={`form-label${required ? " req" : ""}`}>{label}</label>}
      {children}
      {hint && <span className="form-hint">{hint}</span>}
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return <input className={`fi${className ? " " + className : ""}`} {...rest} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea className={`fi${className ? " " + className : ""}`} {...rest} />;
}

export function NativeSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, ...rest } = props;
  return <select className={`fi fi-sel${className ? " " + className : ""}`} {...rest} />;
}

// ─── Section title ────────────────────────────────────────────────────────────

export function SectionTitle({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div className="fsect-title" style={style}>{children}</div>;
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => onChange(!checked)}>
      <div className={`toggle${checked ? " on" : ""}`}>
        <div style={{
          position: "absolute", top: 3,
          left: checked ? 21 : 3,
          width: 16, height: 16, borderRadius: "50%",
          background: "#fff", transition: "left .2s",
        }} />
      </div>
      {label && <span style={{ fontSize: 13, color: "var(--text2)" }}>{label}</span>}
    </div>
  );
}

// ─── Alert ────────────────────────────────────────────────────────────────────

export function Alert({ type, children }: { type: "info" | "warning" | "danger"; children: ReactNode }) {
  const cls = { info: "a-info", warning: "a-warn", danger: "a-danger" }[type];
  return <div className={cls}>{children}</div>;
}

// ─── Feedback ─────────────────────────────────────────────────────────────────

export function Spinner({ size = 24, color = "var(--primary)" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ width: size, height: size, animation: "spin .7s linear infinite" }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <circle cx="12" cy="12" r="10" stroke={color} strokeWidth="3" strokeOpacity=".2"/>
      <path d="M12 2a10 10 0 0 1 10 10" stroke={color} strokeWidth="3" strokeLinecap="round"/>
    </svg>
  );
}

export function LoadingState() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 60, gap: 12, color: "var(--text3)" }}>
      <Spinner /><span style={{ fontSize: 14 }}>載入中...</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 60, gap: 12 }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth={2} style={{ width: 32, height: 32 }}>
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <p style={{ fontSize: 14, margin: 0, color: "var(--danger)" }}>{message}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>重試</Button>}
    </div>
  );
}

export function EmptyState({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 60, gap: 12, color: "var(--text3)" }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 40, height: 40 }}>
        <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>
      </svg>
      <p style={{ fontSize: 14, margin: 0 }}>尚無{label}資料</p>
    </div>
  );
}

// ─── Upload zone ──────────────────────────────────────────────────────────────

export function UploadZone({ hint = "PNG、JPG，最大 5MB", onClick }: { hint?: string; onClick?: () => void }) {
  return (
    <div className="upload-zone" onClick={onClick}>
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--text3)" strokeWidth={1.5} style={{ width: 28, height: 28, margin: "0 auto 8px" }}>
        <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
      </svg>
      <p>拖曳至此或<span>點擊上傳</span></p>
      <p style={{ fontSize: 10, marginTop: 4 }}>{hint}</p>
    </div>
  );
}

// ─── RTE (Rich text editor placeholder) ──────────────────────────────────────

export function RichTextEditor({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const tools = ["B", "I", "U", "H2", "H3", "• List", "1. List", "Link", "Image"];
  return (
    <div>
      <div className="rte-bar">
        {tools.map((t) => <button key={t} className="rte-btn" type="button">{t}</button>)}
      </div>
      <textarea className="fi rte-body" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} style={{ borderRadius: "0 0 var(--rsm) var(--rsm)", minHeight: 200, resize: "vertical" }} />
    </div>
  );
}

// ─── Stock bar ────────────────────────────────────────────────────────────────

export function StockBar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="stock-bar">
      <div className="stock-fill" style={{ width: `${Math.min(100, pct)}%`, background: color }} />
    </div>
  );
}

// ─── Tag ──────────────────────────────────────────────────────────────────────

export function Tag({ children, onRemove }: { children: ReactNode; onRemove?: () => void }) {
  return (
    <span className="tag">
      {children}
      {onRemove && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} onClick={onRemove}>
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      )}
    </span>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export function Modal({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,.4)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
    }}>
      <div className="card" style={{ width: 440, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div className="card-title">{title}</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--text3)", lineHeight: 1 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
