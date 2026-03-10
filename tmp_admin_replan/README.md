# 後台 Next.js 架構說明

## 檔案結構

```
src/
├── app/
│   └── admin/
│       ├── page.tsx                  ← Dashboard 頁面
│       ├── products/page.tsx         ← 商品管理
│       ├── orders/page.tsx           ← 訂單管理      （從 pages-all.tsx 拆出）
│       ├── inventory/page.tsx        ← 庫存管理      （同上）
│       ├── coupons/page.tsx          ← 優惠碼        （同上）
│       ├── promotions/page.tsx       ← 促銷活動      （同上）
│       ├── blog/page.tsx             ← 部落格文章    （同上）
│       ├── banners/page.tsx          ← 橫幅 Banner   （同上）
│       ├── pages/page.tsx            ← 靜態頁面      （同上）
│       └── globals.css               ← CSS 變數
│
├── components/
│   └── admin/
│       ├── AdminLayout.tsx           ← Sidebar + Topbar + 頁面 Header
│       └── ui.tsx                    ← Badge, Button, Card, Table, Form...
│
├── hooks/
│   └── useApi.ts                     ← useApi() + useMutation()
│
├── lib/
│   ├── api.ts                        ← fetch wrapper (token injection, 401 redirect)
│   └── services.ts                   ← 所有 API service 函式
│
└── types/
    └── index.ts                      ← 全部 TypeScript 型別定義
```

---

## 如何把 pages-all.tsx 拆成獨立頁面

每個頁面只需要兩個步驟：

### 1. 建立 `app/admin/orders/page.tsx`

```tsx
"use client";
export { OrdersPage as default } from "@/app/admin/pages-all";
```

### 2. 其他頁面同理

| 路由 | 匯出名稱 |
|------|---------|
| `/admin/orders`     | `OrdersPage` |
| `/admin/inventory`  | `InventoryPage` |
| `/admin/coupons`    | `CouponsPage` |
| `/admin/promotions` | `PromotionsPage` |
| `/admin/blog`       | `BlogPage` |
| `/admin/banners`    | `BannersPage` |
| `/admin/pages`      | `StaticPagesPage` |

---

## 接 API 的方法

### 最簡單的情況：直接讀資料

```tsx
const { data, loading, error, refetch } = useApi(
  () => productService.list({ page, search }),
  [page, search]   // 這些值變動時自動重新 fetch
);
```

### 寫入操作（POST / PUT / DELETE）

```tsx
const { mutate, loading, error } = useMutation(
  (body) => productService.create(body),
  {
    onSuccess: () => refetch(),   // 成功後重新載入列表
    onError: (msg) => alert(msg)
  }
);
```

### 修改 API 路徑

全部在 `lib/services.ts`，每個函式都有對應的 endpoint 註解：

```ts
// GET /admin/products?page=1&pageSize=20&search=&status=&category=
list: (params) => apiClient.get(`/admin/products${buildQuery(params)}`),
```

換成你的真實路徑即可。

---

## 環境變數

在 `.env.local`：

```bash
# 你的後端 API base URL
NEXT_PUBLIC_API_URL=https://api.yourshop.com/v1
```

若不設定，預設走 Next.js 自己的 `/api` routes。

---

## Token 流程

1. 登入後 `localStorage.setItem("admin_jwt", token)`（你現有的 `page.tsx` 已有）
2. `lib/api.ts` 的 `getToken()` 自動讀取並加到 `Authorization: Bearer ...`
3. 收到 401 → 自動清除 session 並跳轉 `/admin/login`

---

## 新增一個自訂元件

從 `components/admin/ui.tsx` 匯入現成元件：

```tsx
import { Button, Card, Badge, TableWrap, LoadingState } from "@/components/admin/ui";
```

目前可用元件：
- **Badge** — active / draft / inactive / pending / paid / shipped / done / new / warning / danger
- **Button** — primary / outline / danger / success，size sm/md，支援 loading 狀態
- **Card / CardHeader**
- **TableWrap / TableToolbar / SearchInput / Select / DataTable / TablePager**
- **FormGroup / Input / Textarea / NativeSelect**
- **Toggle**
- **Spinner / LoadingState / ErrorState / EmptyState**
- **Alert** — info / warning / danger
- **SectionTitle**
