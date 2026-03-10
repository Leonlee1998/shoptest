/**
 * components/admin/ui.tsx
 *
 * Lightweight shared UI primitives — no external UI library needed.
 * All styled with inline styles using CSS custom properties from globals.css.
 */

import { ReactNode, CSSProperties } from "react";

// ─── Badge ────────────────────────────────────────────────────────────────────

type BadgeVariant = "active" | "draft" | "inactive" | "pending" | "paid" | "shipped" | "done" | "new" | "warning" | "danger";

const BADGE_STYLES: Record<BadgeVariant, CSSProperties> = {
  active:   { background: "#F0FDF4", color: "#22C55E" },
  done:     { background: "#F0FDF4", color: "#22C55E" },
  paid:     { background: "#F0FDF4", color: "#22C55E" },
  new:      { background: "#EEF2FF", color: "#4A6CF7" },
  shipped:  { background: "#EFF6FF", color: "#3B82F6" },
  pending:  { background: "#FFFBEB", color: "#F59E0B" },
  warning:  { background: "#FFFBEB", color: "#F59E0B" },
  draft:    { background: "#F1F3F8", color: "#8A93B2" },
  inactive: { background: "#FEF2F2", color: "#EF4444" },
  danger:   { background: "#FEF2F2", color: "#EF4444" },
};

const DOT_COLORS: Record<BadgeVariant, string> = {
  active: "#22C55E", done: "#22C55E", paid: "#22C55E",
  new: "#4A6CF7", shipped: "#3B82F6",
  pending: "#F59E0B", warning: "#F59E0B",
  draft: "#8A93B2",
  inactive: "#EF4444", danger: "#EF4444",
};

export function Badge({ variant, children }: { variant: BadgeVariant; children: ReactNode }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "3px 10px", borderRadius: 20,
      fontSize: 11, fontWeight: 600, whiteSpace: "nowrap",
      ...BADGE_STYLES[variant],
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: DOT_COLORS[variant], flexShrink: 0 }} />
      {children}
    </span>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────

type ButtonVariant = "primary" | "outline" | "danger" | "success";
type ButtonSize = "sm" | "md";

const BTN_BASE: CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 5,
  borderRadius: 6, fontWeight: 600, cursor: "pointer",
  border: "none", fontFamily: "inherit", whiteSpace: "nowrap",
  textDecoration: "none", transition: "opacity .15s",
};

const BTN_VARIANT: Record<ButtonVariant, CSSProperties> = {
  primary: { background: "#4A6CF7", color: "#fff" },
  outline: { background: "#fff", color: "#4A5270", border: "1px solid #E4E7EF" },
  danger:  { background: "#EF4444", color: "#fff" },
  success: { background: "#22C55E", color: "#fff" },
};

const BTN_SIZE: Record<ButtonSize, CSSProperties> = {
  md: { padding: "7px 16px", fontSize: 12 },
  sm: { padding: "5px 12px", fontSize: 11 },
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  icon,
  loading,
  children,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      style={{
        ...BTN_BASE,
        ...BTN_VARIANT[variant],
        ...BTN_SIZE[size],
        opacity: disabled || loading ? 0.6 : 1,
        cursor: disabled || loading ? "not-allowed" : "pointer",
        ...style,
      }}
      {...rest}
    >
      {loading ? <Spinner size={12} color="currentColor" /> : icon}
      {children}
    </button>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

export function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #E4E7EF",
      borderRadius: 12,
      padding: 20,
      boxShadow: "0 1px 4px rgba(74,108,247,.06)",
      ...style,
    }}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: "#8A93B2", marginTop: 2 }}>{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

// ─── Table ────────────────────────────────────────────────────────────────────

export function TableWrap({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #E4E7EF",
      borderRadius: 12,
      overflow: "hidden",
      boxShadow: "0 1px 4px rgba(74,108,247,.06)",
      ...style,
    }}>
      {children}
    </div>
  );
}

export function TableToolbar({ children }: { children: ReactNode }) {
  return (
    <div style={{
      padding: "10px 16px",
      borderBottom: "1px solid #E4E7EF",
      display: "flex", alignItems: "center", gap: 10,
      background: "#fff", flexWrap: "wrap",
    }}>
      {children}
    </div>
  );
}

export function SearchInput({ placeholder, value, onChange }: {
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      background: "#F1F3F8", border: "1px solid #E4E7EF",
      borderRadius: 6, padding: "7px 12px", minWidth: 220,
    }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="#8A93B2" strokeWidth={2} style={{ width: 13, height: 13, flexShrink: 0 }}>
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ border: "none", background: "transparent", outline: "none", fontSize: 12, width: "100%", fontFamily: "inherit" }}
      />
    </div>
  );
}

export function Select({ value, onChange, children, style }: {
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        background: "#fff", border: "1px solid #E4E7EF", borderRadius: 6,
        padding: "7px 10px", fontSize: 12, color: "#4A5270",
        outline: "none", cursor: "pointer", fontFamily: "inherit",
        ...style,
      }}
    >
      {children}
    </select>
  );
}

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  style?: CSSProperties;
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  onRowClick,
  selectedId,
  keyExtractor,
}: {
  columns: Column<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
  selectedId?: string;
  keyExtractor: (row: T) => string;
}) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={{
                padding: "10px 16px", textAlign: "left",
                fontSize: 11, fontWeight: 600, color: "#8A93B2",
                background: "#F8F9FC", borderBottom: "1px solid #E4E7EF",
                textTransform: "uppercase", letterSpacing: ".5px",
                whiteSpace: "nowrap", ...col.style,
              }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const id = keyExtractor(row);
            return (
              <tr
                key={id}
                onClick={() => onRowClick?.(row)}
                style={{
                  cursor: onRowClick ? "pointer" : "default",
                  background: selectedId === id ? "#FAFBFF" : undefined,
                }}
                onMouseEnter={(e) => {
                  if (selectedId !== id) (e.currentTarget as HTMLTableRowElement).style.background = "#FAFBFF";
                }}
                onMouseLeave={(e) => {
                  if (selectedId !== id) (e.currentTarget as HTMLTableRowElement).style.background = "";
                }}
              >
                {columns.map((col) => (
                  <td key={col.key} style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid #F0F2F8",
                    fontSize: 13, verticalAlign: "middle",
                    ...col.style,
                  }}>
                    {col.render ? col.render(row) : String(row[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TablePager({
  page, pageSize, total, onPageChange,
}: {
  page: number; pageSize: number; total: number;
  onPageChange: (p: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div style={{
      padding: "12px 16px", borderTop: "1px solid #E4E7EF",
      display: "flex", alignItems: "center", gap: 8, background: "#fff",
    }}>
      <span style={{ fontSize: 12, color: "#8A93B2" }}>第 {from}–{to} 筆，共 {total} 筆</span>
      <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>上一頁</Button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
          <Button key={p} variant={p === page ? "primary" : "outline"} size="sm" onClick={() => onPageChange(p)}>{p}</Button>
        ))}
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>下一頁</Button>
      </div>
    </div>
  );
}

// ─── Form inputs ──────────────────────────────────────────────────────────────

export function FormGroup({ label, required, hint, children }: {
  label?: string; required?: boolean; hint?: string; children: ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
      {label && (
        <label style={{ fontSize: 12, fontWeight: 600, color: "#4A5270" }}>
          {label}{required && <span style={{ color: "#EF4444" }}> *</span>}
        </label>
      )}
      {children}
      {hint && <span style={{ fontSize: 11, color: "#8A93B2" }}>{hint}</span>}
    </div>
  );
}

export const inputStyle: CSSProperties = {
  border: "1.5px solid #E4E7EF", borderRadius: 6, padding: "9px 12px",
  fontSize: 13, color: "#1A2035", background: "#fff", outline: "none",
  width: "100%", fontFamily: "inherit", boxSizing: "border-box",
};

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ ...inputStyle, ...props.style }} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      style={{ ...inputStyle, resize: "vertical", minHeight: 80, ...props.style }}
    />
  );
}

export function NativeSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      style={{
        ...inputStyle,
        appearance: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%238A93B2' viewBox='0 0 16 16'%3E%3Cpath d='M7.247 11.14L2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 12px center",
        paddingRight: 32,
        cursor: "pointer",
        ...props.style,
      }}
    />
  );
}

// ─── Feedback ─────────────────────────────────────────────────────────────────

export function Spinner({ size = 24, color = "#4A6CF7" }: { size?: number; color?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      style={{ width: size, height: size, animation: "spin .7s linear infinite" }}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg); }}`}</style>
      <circle cx="12" cy="12" r="10" stroke={color} strokeWidth="3" strokeOpacity=".2" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke={color} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function LoadingState() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 60, gap: 12, color: "#8A93B2" }}>
      <Spinner />
      <span style={{ fontSize: 14 }}>載入中...</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: 60, gap: 12, color: "#EF4444",
    }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 32, height: 32 }}>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <p style={{ fontSize: 14, margin: 0 }}>{message}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>重試</Button>}
    </div>
  );
}

export function EmptyState({ label }: { label: string }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: 60, gap: 12, color: "#8A93B2",
    }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 40, height: 40 }}>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
      <p style={{ fontSize: 14, margin: 0 }}>尚無{label}資料</p>
    </div>
  );
}

export function Alert({ type, children }: { type: "info" | "warning" | "danger"; children: ReactNode }) {
  const map = {
    info:    { bg: "#EEF2FF", color: "#1E40AF", border: "#BFDBFE" },
    warning: { bg: "#FFFBEB", color: "#92400E", border: "#FDE68A" },
    danger:  { bg: "#FEF2F2", color: "#991B1B", border: "#FECACA" },
  };
  const s = map[type];
  return (
    <div style={{
      display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px",
      borderRadius: 8, fontSize: 13, background: s.bg, color: s.color,
      border: `1px solid ${s.border}`, marginBottom: 16,
    }}>
      {children}
    </div>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => onChange(!checked)}>
      <div style={{
        width: 40, height: 22, borderRadius: 11,
        background: checked ? "#4A6CF7" : "#E4E7EF",
        position: "relative", transition: "background .2s", flexShrink: 0,
      }}>
        <div style={{
          position: "absolute", top: 3,
          left: checked ? 21 : 3,
          width: 16, height: 16, borderRadius: "50%",
          background: "#fff", transition: "left .2s",
        }} />
      </div>
      {label && <span style={{ fontSize: 13, color: "#4A5270" }}>{label}</span>}
    </div>
  );
}

// ─── Section title ────────────────────────────────────────────────────────────

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div style={{
      fontSize: 14, fontWeight: 700, color: "#1A2035",
      marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid #E4E7EF",
    }}>
      {children}
    </div>
  );
}
