"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import AdminLayout from "@/components/admin/AdminPageLayout";
import {
  Button, Card, TableWrap, TableToolbar, TablePager,
  SearchInput, Badge, LoadingState, ErrorState, EmptyState,
  FormGroup, Input, Textarea, NativeSelect, SectionTitle, Toggle,
} from "@/components/admin/ui";
import { useApi, useMutation } from "@/hooks/useApi";
import { productService, categoryService } from "@/lib/services";
import type { Product, Category, BulkDiscount, BackorderMode, BarcodeType } from "@/types/admin";

type View = "list" | "form";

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

// ─── Slug helper ─────────────────────────────────────────────────────────────

function toSlug(s: string) {
  return s
    .toLowerCase()
    .replace(/[\u4e00-\u9fa5]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// ─── Category Combobox ────────────────────────────────────────────────────────

function CategoryCombobox({
  value, onChange, categories, onCreated,
}: {
  value: string;
  onChange: (id: string) => void;
  categories: Category[];
  onCreated: (c: Category) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const { mutate: createCat, loading: catLoading } = useMutation(
    (name: string) => categoryService.create({ name, slug: toSlug(name) || `cat-${Date.now()}` }),
    {
      onSuccess: (res: any) => {
        const c: Category = {
          id: String(res?.data?.id ?? res?.id ?? Date.now()),
          slug: res?.data?.slug ?? "",
          name: newName,
          isActive: true,
        };
        onCreated(c);
        onChange(c.id);
        setNewName("");
        setCreating(false);
        setOpen(false);
      },
    }
  );

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );
  const selected = categories.find((c) => c.id === value);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div
        className="fi"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", userSelect: "none" }}
        onClick={() => setOpen(!open)}
      >
        <span style={{ color: selected ? "var(--text)" : "var(--text3)" }}>
          {selected ? selected.name : "請選擇或新增分類"}
        </span>
        <svg viewBox="0 0 16 16" fill="var(--text3)" style={{ width: 12, height: 12, flexShrink: 0 }}>
          <path d="M7.247 11.14L2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z" />
        </svg>
      </div>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 200,
          background: "#fff", border: "1px solid var(--border)", borderRadius: "var(--r)",
          boxShadow: "var(--shadow-md)", overflow: "hidden",
        }}>
          <div style={{ padding: "8px 10px", borderBottom: "1px solid var(--border-l)" }}>
            <input
              autoFocus
              className="fi"
              style={{ marginBottom: 0 }}
              placeholder="搜尋或輸入新分類名稱..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ maxHeight: 200, overflowY: "auto" }}>
            {filtered.length === 0 && (
              <div style={{ padding: "10px 14px", fontSize: 12, color: "var(--text3)" }}>找不到分類</div>
            )}
            {filtered.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: "9px 14px", fontSize: 13, cursor: "pointer",
                  background: c.id === value ? "var(--primary-bg)" : undefined,
                  color: c.id === value ? "var(--primary)" : "var(--text)",
                }}
                onMouseEnter={(e) => { if (c.id !== value) e.currentTarget.style.background = "#F8F9FC"; }}
                onMouseLeave={(e) => { if (c.id !== value) e.currentTarget.style.background = ""; }}
                onClick={() => { onChange(c.id); setOpen(false); setSearch(""); }}
              >
                {c.name}
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px solid var(--border-l)", padding: "8px 10px" }}>
            {!creating ? (
              <Button
                variant="outline" size="sm"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => { setCreating(true); setNewName(search); }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 12, height: 12 }}>
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                新增分類「{search || "..."}」
              </Button>
            ) : (
              <div style={{ display: "flex", gap: 6 }}>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="分類名稱"
                  style={{ flex: 1, marginBottom: 0 }}
                  autoFocus
                  onKeyDown={(e) => { if (e.key === "Enter" && newName.trim()) createCat(newName.trim()); }}
                />
                <Button variant="primary" size="sm" loading={catLoading}
                  onClick={() => newName.trim() && createCat(newName.trim())}>確認</Button>
                <Button variant="outline" size="sm" onClick={() => setCreating(false)}>取消</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Inline status dropdown ───────────────────────────────────────────────────

function StatusDropdown({ status, onchange }: { status: Product["status"]; onchange: (s: Product["status"]) => void }) {
  const getStatusColor = (s: string) => {
    switch (s) {
      case "active": return "success";
      case "draft": return "warning";
      case "inactive": return "default";
      default: return "default";
    }
  };

  const getStatusLabel = (s: string) => {
    switch (s) {
      case "active": return "上架中";
      case "draft": return "草稿";
      case "inactive": return "下架";
      default: return "";
    }
  };

  return (
    <Select
      size="small"
      value={status}
      onChange={(e) => onchange(e.target.value as Product["status"])}
      sx={{
        "& .MuiSelect-select": { py: 0.5, px: 1, minHeight: "auto", display: "flex", alignItems: "center", gap: 1 },
        "& fieldset": { border: "none" },
        "&:hover fieldset": { border: "none" },
        "&.Mui-focused fieldset": { border: "none" },
        minWidth: 90,
        backgroundColor: "background.default",
        borderRadius: 1
      }}
      renderValue={(selected) => (
        <Chip
          label={getStatusLabel(selected as string)}
          size="small"
          color={getStatusColor(selected as string) as any}
          sx={{ height: 24, fontSize: 12, fontWeight: 500 }}
        />
      )}
    >
      <MenuItem value="active">上架中</MenuItem>
      <MenuItem value="draft">草稿</MenuItem>
      <MenuItem value="inactive">下架</MenuItem>
    </Select>
  );
}

// ─── Copy link button ─────────────────────────────────────────────────────────

function CopyLinkBtn({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const url = `${window.location.origin}/products/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };
  return (
    <Tooltip title="複製商品連結">
      <MuiButton
        variant="outlined"
        size="small"
        onClick={copy}
        color={copied ? "success" : "inherit"}
        startIcon={copied ? null : <ContentCopyIcon fontSize="small" />}
        sx={{ minWidth: 90 }}
      >
        {copied ? "已複製" : "複製連結"}
      </MuiButton>
    </Tooltip>
  );
}

// ─── Bulk discount editor ─────────────────────────────────────────────────────

function BulkDiscountEditor({ discounts, onChange }: { discounts: BulkDiscount[]; onChange: (d: BulkDiscount[]) => void }) {
  const add = () =>
    onChange([...discounts, { minQty: 3, discountType: "PERCENTAGE", discountValue: 5, label: "", isActive: true }]);
  const remove = (i: number) => onChange(discounts.filter((_, idx) => idx !== i));
  const update = (i: number, patch: Partial<BulkDiscount>) =>
    onChange(discounts.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

  return (
    <div>
      {discounts.length === 0 && (
        <p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 10 }}>尚未設定多件優惠</p>
      )}
      {discounts.map((d, i) => (
        <div
          key={i}
          style={{
            display: "grid", gridTemplateColumns: "90px 140px 100px 1fr auto",
            gap: 8, alignItems: "end", marginBottom: 8,
            padding: "12px 12px 8px", background: "var(--bg)", borderRadius: "var(--rsm)",
            border: "1px solid var(--border)",
          }}
        >
          <FormGroup label="最少件數" style={{ marginBottom: 0 }}>
            <Input type="number" min={2} value={d.minQty}
              onChange={(e) => update(i, { minQty: Number(e.target.value) })} />
          </FormGroup>
          <FormGroup label="折扣方式" style={{ marginBottom: 0 }}>
            <NativeSelect value={d.discountType}
              onChange={(e) => update(i, { discountType: e.target.value as BulkDiscount["discountType"] })}>
              <option value="PERCENTAGE">折扣百分比 (%)</option>
              <option value="FIXED_AMOUNT">直接折現 (NT$)</option>
            </NativeSelect>
          </FormGroup>
          <FormGroup label={d.discountType === "PERCENTAGE" ? "折 %" : "折 NT$"} style={{ marginBottom: 0 }}>
            <Input type="number" min={0} value={d.discountValue}
              onChange={(e) => update(i, { discountValue: Number(e.target.value) })} />
          </FormGroup>
          <FormGroup label="顯示標籤（選填）" style={{ marginBottom: 0 }}>
            <Input value={d.label ?? ""}
              placeholder="e.g. 買3件省5%"
              onChange={(e) => update(i, { label: e.target.value })} />
          </FormGroup>
          <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 4 }}>
            <Toggle checked={d.isActive} onChange={(v) => update(i, { isActive: v })} />
            <button
              onClick={() => remove(i)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--danger)", fontSize: 20, lineHeight: 1, padding: "0 4px" }}
            >×</button>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add}
        icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 12, height: 12 }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>}>
        新增優惠規則
      </Button>
    </div>
  );
}

// ─── Product list ─────────────────────────────────────────────────────────────

function ProductList({ onNew, onEdit }: { onNew: () => void; onEdit: (p: Product) => void }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => productService.list({ page, pageSize: 20, search, status, category }),
    [page, search, status, category]
  );
  const { data: cats } = useApi(() => categoryService.list(), []);

  const { mutate: setStatusMutate } = useMutation(
    ({ id, s }: { id: string; s: Product["status"] }) => productService.setStatus(id, s),
    { onSuccess: refetch }
  );

  const { mutate: deleteMutate } = useMutation(
    (id: string) => productService.remove(id),
    { onSuccess: refetch }
  );

  const handleDelete = (id: string, name: string) => {
    if (confirm(`確定要刪除商品「${name}」嗎？此操作無法復原。`)) {
      deleteMutate(id);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <MuiCard sx={{ p: 2, display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <TextField
          size="small"
          placeholder="搜尋商品名稱、SKU..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          sx={{ minWidth: 260 }}
        />
        <Select
          size="small"
          displayEmpty
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">全部分類</MenuItem>
          {(cats ?? []).map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
        </Select>
        <Select
          size="small"
          displayEmpty
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">全部狀態</MenuItem>
          <MenuItem value="active">上架中</MenuItem>
          <MenuItem value="draft">草稿</MenuItem>
          <MenuItem value="inactive">下架</MenuItem>
        </Select>
        <Box sx={{ flexGrow: 1 }} />
        <Typography variant="body2" color="text.secondary">
          共 {data?.total ?? "—"} 件商品
        </Typography>
      </MuiCard>

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Box sx={{ textAlign: "center", py: 10 }}>
          <Typography color="error" gutterBottom>{error}</Typography>
          <MuiButton variant="outlined" onClick={refetch}>重試</MuiButton>
        </Box>
      )}

      {data && data.data.length === 0 && !loading && (
        <MuiCard sx={{ p: 10, textAlign: "center" }}>
          <Typography color="text.secondary">尚無商品資料，或者找不到符合條件的商品。</Typography>
        </MuiCard>
      )}

      {data && data.data.length > 0 && (
        <MuiCard sx={{ p: 0, borderRadius: 2 }}>
          <TableContainer>
            <Table sx={{ minWidth: 1000 }}>
              <TableHead>
                <TableRow>
                  <TableCell>商品名稱</TableCell>
                  <TableCell>分類</TableCell>
                  <TableCell>售價</TableCell>
                  <TableCell>庫存</TableCell>
                  <TableCell>銷售量</TableCell>
                  <TableCell>特殊設定</TableCell>
                  <TableCell>狀態</TableCell>
                  <TableCell align="right">操作</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.data.map((p) => {
                  const stock = p.stock ?? 0;
                  const isOutStock = stock <= 0 && p.variants.length === 0;
                  const isLowStock = stock > 0 && stock <= p.lowStockThreshold;

                  return (
                    <TableRow key={p.id} hover>
                      {/* 商品名稱 */}
                      <TableCell>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                          <Box sx={{
                            width: 48, height: 48, borderRadius: 1.5, bgcolor: "grey.100",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            border: "1px solid", borderColor: "grey.200", overflow: "hidden", flexShrink: 0
                          }}>
                            {p.images[0]
                              ? <img src={p.images[0]} alt="" style={{ width: 48, height: 48, objectFit: "cover" }} />
                              : <Typography variant="caption" color="text.secondary">無圖片</Typography>
                            }
                          </Box>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600} sx={{ lineHeight: 1.2, mb: 0.5 }}>
                              {p.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                              {p.sku || (p.variants.length > 0 ? `${p.variants.length} 個規格` : "—")}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>

                      {/* 分類 */}
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {p.category || "—"}
                        </Typography>
                      </TableCell>

                      {/* 售價 */}
                      <TableCell>
                        <Typography variant="body2" fontFamily="monospace" fontWeight={600}>
                          NT${p.price.toLocaleString()}
                        </Typography>
                        {p.originalPrice ? (
                          <Typography variant="caption" color="text.secondary" sx={{ textDecoration: "line-through", display: "block", fontFamily: "monospace" }}>
                            NT${p.originalPrice.toLocaleString()}
                          </Typography>
                        ) : null}
                      </TableCell>

                      {/* 庫存 */}
                      <TableCell>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          {isOutStock && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "error.main" }} title="無庫存" />}
                          {isLowStock && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "warning.main" }} title="低庫存" />}
                          <Typography
                            variant="body2"
                            fontFamily="monospace"
                            fontWeight={700}
                            color={isOutStock ? "error.main" : isLowStock ? "warning.main" : "text.primary"}
                          >
                            {p.variants.length > 0 ? "多規格" : stock}
                          </Typography>
                        </Box>
                        {p.backorderMode !== "DENY" && (
                          <Typography variant="caption" display="block" color={p.backorderMode === "NOTIFY" ? "warning.main" : "text.secondary"} sx={{ mt: 0.5 }}>
                            {p.backorderMode === "NOTIFY" ? "缺貨通知" : "允許缺貨"}
                          </Typography>
                        )}
                      </TableCell>

                      {/* 銷售量 */}
                      <TableCell>
                        <Typography variant="body2" fontFamily="monospace">{p.salesCount}</Typography>
                      </TableCell>

                      {/* 特殊設定 */}
                      <TableCell>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                          {p.isPreorder && (
                            <Chip size="small" label="預購" color="primary" variant="outlined" sx={{ height: 20, fontSize: 11 }} />
                          )}
                          {p.maxQtyPerOrder !== null && p.maxQtyPerOrder !== undefined && p.maxQtyPerOrder > 0 && (
                            <Chip size="small" label={`限購${p.maxQtyPerOrder}`} color="secondary" variant="outlined" sx={{ height: 20, fontSize: 11 }} />
                          )}
                          {p.bulkDiscounts.length > 0 && (
                            <Chip size="small" label="多件折" color="info" variant="outlined" sx={{ height: 20, fontSize: 11 }} />
                          )}
                          {p.barcodeValue && (
                            <Chip size="small" label={p.barcodeType ?? "條碼"} sx={{ height: 20, fontSize: 11, bgcolor: "grey.100" }} />
                          )}
                        </Box>
                      </TableCell>

                      {/* 狀態 (inline 切換) */}
                      <TableCell>
                        <StatusDropdown
                          status={p.status}
                          onchange={(s) => setStatusMutate({ id: p.id, s })}
                        />
                      </TableCell>

                      {/* 操作 */}
                      <TableCell align="right">
                        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                          <Tooltip title="編輯商品">
                            <IconButton size="small" color="primary" onClick={() => onEdit(p)}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16 }}>
                                <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                              </svg>
                            </IconButton>
                          </Tooltip>
                          <CopyLinkBtn slug={p.slug} />
                          <Tooltip title="刪除商品">
                            <IconButton size="small" color="error" onClick={() => handleDelete(p.id, p.name)}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16 }}>
                                <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6" />
                              </svg>
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={data.total}
            page={page - 1} // MUI uses 0-indexed pagination
            rowsPerPage={20}
            rowsPerPageOptions={[20]}
            onPageChange={(e, p) => setPage(p + 1)}
            labelDisplayedRows={({ from, to, count }) => `第 ${from}–${to} 筆，共 ${count} 筆`}
          />
        </MuiCard>
      )}
    </Box>
  );
}

// ─── Product form ─────────────────────────────────────────────────────────────

function ProductForm({ product, onBack, onSaved }: { product?: Product; onBack: () => void; onSaved: () => void }) {
  const isEdit = !!product;

  const [form, setForm] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    shortDescription: product?.shortDescription ?? "",
    categoryId: product?.categoryId ?? "",
    brand: product?.brand ?? "",
    price: product?.price ?? 0,
    originalPrice: product?.originalPrice ?? 0,
    currency: product?.currency ?? "TWD",
    sku: product?.sku ?? "",
    stock: product?.stock ?? 0,
    isFeatured: product?.isFeatured ?? false,
    status: (product?.status ?? "draft") as Product["status"],
    // Barcode
    barcodeType: (product?.barcodeType ?? "") as BarcodeType | "",
    barcodeValue: product?.barcodeValue ?? "",
    // Inventory
    backorderMode: (product?.backorderMode ?? "DENY") as BackorderMode,
    lowStockThreshold: product?.lowStockThreshold ?? 5,
    safetyStock: product?.safetyStock ?? 0,
    // Purchase limits
    maxQtyPerOrder: product?.maxQtyPerOrder ?? 0,
    // Preorder
    isPreorder: product?.isPreorder ?? false,
    preorderNote: product?.preorderNote ?? "",
    // SEO
    metaTitle: product?.metaTitle ?? "",
    metaDescription: product?.metaDescription ?? "",
    tags: product?.tags.join(", ") ?? "",
    // Bulk discounts
    bulkDiscounts: product?.bulkDiscounts ?? [] as BulkDiscount[],
  });

  const [categories, setCategories] = useState<Category[]>([]);
  const { data: catData } = useApi(() => categoryService.list(), []);
  useEffect(() => { if (catData) setCategories(catData); }, [catData]);

  // Auto slug from name (only on create)
  const prevName = useRef(form.name);
  useEffect(() => {
    if (!isEdit && form.name !== prevName.current) {
      prevName.current = form.name;
      setForm((f) => ({ ...f, slug: toSlug(f.name) }));
    }
  }, [form.name, isEdit]);

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const { mutate: save, loading, error } = useMutation(
    (f: typeof form) => {
      const body = {
        ...f,
        tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
        categoryId: f.categoryId || undefined,
        barcodeType: (f.barcodeType || undefined) as BarcodeType | undefined,
        barcodeValue: f.barcodeValue || undefined,
        maxQtyPerOrder: f.maxQtyPerOrder > 0 ? f.maxQtyPerOrder : undefined,
        preorderNote: f.preorderNote || undefined,
        images: product?.images ?? [],
        variants: product?.variants ?? [],
        stock: f.stock,
        salesCount: product?.salesCount ?? 0,
        createdAt: product?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return isEdit
        ? productService.update(product.id, body)
        : productService.create(body as never);
    },
    { onSuccess: onSaved }
  );

  const backorderOptions: { mode: BackorderMode; icon: string; label: string; hint: string }[] = [
    { mode: "DENY", icon: "❌", label: "不允許", hint: "缺貨時前台顯示無法購買" },
    { mode: "NOTIFY", icon: "⚠️", label: "允許，通知客人", hint: "結帳時提示可能延遲出貨" },
    { mode: "ALLOW", icon: "✅", label: "允許", hint: "不做任何提示，直接讓客人下單" },
  ];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Button variant="outline" size="sm" onClick={onBack}>← 返回列表</Button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{isEdit ? "編輯商品" : "新增商品"}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, alignItems: "start" }}>

        {/* ─── Left column ─── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* 基本資訊 */}
          <Card>
            <SectionTitle>基本資訊</SectionTitle>
            <FormGroup label="商品名稱" required>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="輸入商品名稱" />
            </FormGroup>
            <FormGroup label="URL Slug" hint="留空自動從商品名稱產生">
              <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="product-name" />
            </FormGroup>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <FormGroup label="商品分類" required>
                <CategoryCombobox
                  value={form.categoryId}
                  onChange={(id) => set("categoryId", id)}
                  categories={categories}
                  onCreated={(c) => setCategories((prev) => [...prev, c])}
                />
              </FormGroup>
              <FormGroup label="品牌">
                <Input value={form.brand} onChange={(e) => set("brand", e.target.value)} placeholder="品牌名稱" />
              </FormGroup>
            </div>
            <FormGroup label="簡短描述" hint="顯示在商品列表及搜尋結果">
              <Input
                value={form.shortDescription}
                onChange={(e) => set("shortDescription", e.target.value)}
                placeholder="一句話說明這個商品"
              />
            </FormGroup>
            <FormGroup label="商品描述" style={{ marginBottom: 0 }}>
              <Textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="商品詳細描述..." style={{ minHeight: 120 }}
              />
            </FormGroup>
          </Card>

          {/* 定價與條碼 */}
          <Card>
            <SectionTitle>定價與識別碼</SectionTitle>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
              <FormGroup label="售價（NT$）" required>
                <Input type="number" value={form.price} onChange={(e) => set("price", Number(e.target.value))} placeholder="0" />
              </FormGroup>
              <FormGroup label="原價（NT$）" hint="劃線顯示">
                <Input type="number" value={form.originalPrice} onChange={(e) => set("originalPrice", Number(e.target.value))} placeholder="0" />
              </FormGroup>
              <FormGroup label="SKU">
                <Input value={form.sku} onChange={(e) => set("sku", e.target.value)} placeholder="PROD-001" />
              </FormGroup>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "150px 1fr", gap: 12 }}>
              <FormGroup label="條碼類型">
                <NativeSelect value={form.barcodeType} onChange={(e) => set("barcodeType", e.target.value as BarcodeType | "")}>
                  <option value="">— 不設定 —</option>
                  <option value="GTIN">GTIN</option>
                  <option value="UPC">UPC</option>
                  <option value="ISBN">ISBN</option>
                  <option value="EAN">EAN</option>
                  <option value="OTHER">其他</option>
                </NativeSelect>
              </FormGroup>
              <FormGroup label="條碼值" hint="GTIN / UPC / ISBN 等條碼數值" style={{ marginBottom: 0 }}>
                <Input
                  value={form.barcodeValue}
                  onChange={(e) => set("barcodeValue", e.target.value)}
                  placeholder="例：4901234567890"
                  disabled={!form.barcodeType}
                  style={{ opacity: form.barcodeType ? 1 : 0.5 }}
                />
              </FormGroup>
            </div>
          </Card>

          {/* 庫存設定 */}
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <SectionTitle style={{ marginBottom: 0 }}>庫存設定</SectionTitle>
              <Link href="/admin/inventory" style={{ fontSize: 13, color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>
                進入庫存管理 →
              </Link>
            </div>

            <FormGroup label="目前庫存數量" required style={{ marginBottom: 20 }}>
              <Input
                type="number"
                value={form.stock}
                onChange={(e) => set("stock", Number(e.target.value))}
                placeholder="0"
                style={{ maxWidth: 200 }}
              />
              <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 6 }}>
                若此商品有多種規格，庫存總數將會由規格庫存自動加總。
              </div>
            </FormGroup>

            <FormGroup label="無庫存下單政策" required style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {backorderOptions.map(({ mode, icon, label, hint }) => (
                  <label
                    key={mode}
                    style={{
                      display: "flex", alignItems: "flex-start", gap: 10,
                      padding: "9px 12px", borderRadius: "var(--rsm)", cursor: "pointer",
                      background: form.backorderMode === mode ? "var(--primary-bg)" : "var(--bg)",
                      border: `1.5px solid ${form.backorderMode === mode ? "var(--primary)" : "var(--border)"}`,
                      transition: "all .15s",
                    }}
                  >
                    <input
                      type="radio" name="backorderMode" value={mode}
                      checked={form.backorderMode === mode}
                      onChange={() => set("backorderMode", mode)}
                      style={{ marginTop: 2, accentColor: "var(--primary)", flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: form.backorderMode === mode ? "var(--primary)" : "var(--text)" }}>
                        {icon} {label}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{hint}</div>
                    </div>
                  </label>
                ))}
              </div>
            </FormGroup>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <FormGroup label="低庫存警示門檻" hint="低於此數量顯示警示" style={{ marginBottom: 0 }}>
                <Input
                  type="number" min={0} value={form.lowStockThreshold}
                  onChange={(e) => set("lowStockThreshold", Number(e.target.value))} placeholder="5"
                />
              </FormGroup>
              <FormGroup label="安全庫存" hint="同步至庫存管理的安全水位" style={{ marginBottom: 0 }}>
                <Input
                  type="number" min={0} value={form.safetyStock}
                  onChange={(e) => set("safetyStock", Number(e.target.value))} placeholder="0"
                />
              </FormGroup>
            </div>
          </Card>

          {/* 限購 / 預購 */}
          <Card>
            <SectionTitle>限購 / 預購設定</SectionTitle>
            <FormGroup label="每單限購數量" hint="設為 0 表示不限制">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Input
                  type="number" min={0} value={form.maxQtyPerOrder}
                  onChange={(e) => set("maxQtyPerOrder", Number(e.target.value))}
                  placeholder="0（不限制）" style={{ maxWidth: 160 }}
                />
                {form.maxQtyPerOrder > 0 && (
                  <span className="badge b-draft">限購 {form.maxQtyPerOrder} 件／單</span>
                )}
              </div>
            </FormGroup>
            <div style={{ marginBottom: form.isPreorder ? 12 : 0 }}>
              <Toggle checked={form.isPreorder} onChange={(v) => set("isPreorder", v)} label="開啟預購模式" />
            </div>
            {form.isPreorder && (
              <FormGroup label="預購說明" hint="顯示在商品頁，提醒客人出貨時程" style={{ marginBottom: 0, marginTop: 12 }}>
                <Input
                  value={form.preorderNote}
                  onChange={(e) => set("preorderNote", e.target.value)}
                  placeholder="例：預計 30 個工作天出貨，下單後不可取消"
                />
              </FormGroup>
            )}
          </Card>

          {/* 多件優惠 */}
          <Card>
            <SectionTitle>多件優惠</SectionTitle>
            <BulkDiscountEditor
              discounts={form.bulkDiscounts}
              onChange={(d) => set("bulkDiscounts", d)}
            />
          </Card>

          {/* SEO */}
          <Card>
            <SectionTitle>SEO 設定</SectionTitle>
            <FormGroup label="Meta Title">
              <Input value={form.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} placeholder="商品名稱 | 品牌名稱" />
            </FormGroup>
            <FormGroup label="Meta Description" style={{ marginBottom: 0 }}>
              <Textarea
                value={form.metaDescription}
                onChange={(e) => set("metaDescription", e.target.value)}
                placeholder="150–160 字元描述" style={{ minHeight: 80 }}
              />
            </FormGroup>
          </Card>
        </div>

        {/* ─── Right column ─── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* 圖片 */}
          <Card>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>商品圖片</div>
            <div style={{
              border: "2px dashed var(--border)", borderRadius: 12, padding: 24,
              textAlign: "center", cursor: "pointer", background: "var(--bg)",
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="var(--text3)" strokeWidth={1.5} style={{ width: 28, height: 28, marginBottom: 8 }}>
                <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
              </svg>
              <p style={{ fontSize: 12, color: "var(--text3)", margin: 0 }}>
                拖曳至此或<span style={{ color: "var(--primary)", fontWeight: 600 }}>點擊上傳</span>
              </p>
              <p style={{ fontSize: 10, color: "var(--text3)", margin: "4px 0 0" }}>PNG、JPG，最大 5MB</p>
            </div>
          </Card>

          {/* 標籤 & 精選 */}
          <Card>
            <FormGroup label="商品標籤" hint="以逗號分隔">
              <Input value={form.tags} onChange={(e) => set("tags", e.target.value)} placeholder="春夏, 棉質, 休閒" />
            </FormGroup>
            <Toggle checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} label="精選商品" />
          </Card>

          {/* 狀態 & 儲存 */}
          <Card>
            <FormGroup label="商品狀態" style={{ marginBottom: 16 }}>
              <NativeSelect value={form.status} onChange={(e) => set("status", e.target.value as Product["status"])}>
                <option value="active">上架中</option>
                <option value="draft">草稿</option>
                <option value="inactive">下架</option>
              </NativeSelect>
            </FormGroup>
            {error && <p style={{ fontSize: 12, color: "var(--danger)", marginBottom: 8 }}>{error}</p>}
            <Button
              variant="primary" loading={loading} onClick={() => save(form)}
              style={{ width: "100%", justifyContent: "center", marginBottom: 8 }}
            >
              {isEdit ? "儲存變更" : "發布上架"}
            </Button>
            <Button variant="outline" onClick={onBack} style={{ width: "100%", justifyContent: "center" }}>取消</Button>
          </Card>

          {/* 快速資訊（編輯時顯示） */}
          {isEdit && (
            <Card>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 10, color: "var(--text2)" }}>商品資訊</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { label: "商品 ID", value: product.id.slice(0, 8) + "…" },
                  { label: "建立時間", value: new Date(product.createdAt).toLocaleDateString("zh-TW") },
                  { label: "更新時間", value: new Date(product.updatedAt).toLocaleDateString("zh-TW") },
                  {
                    label: "規格數",
                    value: product.variants.length > 0 ? `${product.variants.length} 個規格` : "單一規格",
                  },
                ].map(({ label, value }) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                    <span style={{ color: "var(--text3)" }}>{label}</span>
                    <span style={{ color: "var(--text2)", fontFamily: "monospace" }}>{value}</span>
                  </div>
                ))}
                <div style={{ marginTop: 6, paddingTop: 10, borderTop: "1px solid var(--border-l)" }}>
                  <CopyLinkBtn slug={product.slug} />
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const [view, setView] = useState<View>("list");
  const [editing, setEditing] = useState<Product | undefined>();

  const goList = () => { setView("list"); setEditing(undefined); };
  const goNew = () => { setEditing(undefined); setView("form"); };
  const goEdit = (p: Product) => { setEditing(p); setView("form"); };

  return (
    <AdminLayout
      title="商品管理"
      subtitle="管理所有商品，包含上下架、規格、庫存設定"
      actions={view === "list" ? (
        <>
          <Button variant="outline" icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          }>匯入 CSV</Button>
          <Button variant="primary" onClick={goNew} icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          }>新增商品</Button>
        </>
      ) : undefined}
    >
      {view === "list"
        ? <ProductList onNew={goNew} onEdit={goEdit} />
        : <ProductForm product={editing} onBack={goList} onSaved={goList} />
      }
    </AdminLayout>
  );
}
