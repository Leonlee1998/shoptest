import type { DataProvider, GetListParams, GetOneParams, CreateParams, UpdateParams, DeleteParams } from "react-admin";

const AUTH_TOKEN_KEY = "admin_jwt";

// Maps react-admin resource name → { basePath, listKey, itemKey }
const RESOURCE_MAP: Record<string, { path: string; listKey: string; itemKey: string }> = {
  products:     { path: "/api/admin/products",              listKey: "data",       itemKey: "data"      },
  orders:       { path: "/api/admin/orders",                listKey: "data",       itemKey: "data"      },
  inventory:    { path: "/api/admin/inventory",             listKey: "data",       itemKey: "data"      },
  coupons:      { path: "/api/admin/marketing/coupons",     listKey: "coupons",    itemKey: "coupon"    },
  promotions:   { path: "/api/admin/marketing/promotions",  listKey: "promotions", itemKey: "promotion" },
  "blog-posts": { path: "/api/admin/cms/blog-posts",        listKey: "posts",      itemKey: "post"      },
  banners:      { path: "/api/admin/cms/banners",           listKey: "banners",    itemKey: "banner"    },
  pages:        { path: "/api/admin/cms/pages",             listKey: "pages",      itemKey: "page"      }
};

function authHeaders() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

function getConfig(resource: string) {
  const cfg = RESOURCE_MAP[resource];
  if (!cfg) throw new Error(`Unknown resource: ${resource}`);
  return cfg;
}

async function apiFetch(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, headers: { ...authHeaders(), ...(init?.headers ?? {}) } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? "Request failed");
  }
  return res.json();
}

const dataProvider: DataProvider = {
  async getList<RecordType extends import("react-admin").RaRecord = any>(
    resource: string,
    params: GetListParams
  ): Promise<import("react-admin").GetListResult<RecordType>> {
    const { path, listKey } = getConfig(resource);
    const { page = 1, perPage = 20 } = params.pagination ?? {};
    const { field = "createdAt", order = "DESC" } = params.sort ?? {};
    const filter = params.filter ?? {};

    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(perPage),
      sortField: field,
      sortOrder: order,
      ...Object.fromEntries(
        Object.entries(filter).map(([k, v]) => [k, String(v)])
      )
    });

    const data = await apiFetch(`${path}?${query}`);
    const list: unknown[] = data[listKey] ?? data.data ?? [];
    const total: number = data.total ?? list.length;
    return { data: list as RecordType[], total };
  },

  async getOne<RecordType extends import("react-admin").RaRecord = any>(
    resource: string,
    params: GetOneParams
  ): Promise<import("react-admin").GetOneResult<RecordType>> {
    const { path, itemKey } = getConfig(resource);
    const suffix = resource === "inventory" ? `/variants` : `/${params.id}`;
    const data = await apiFetch(`${path}${suffix}`);
    const item = data[itemKey] ?? data.data ?? data;
    return { data: item as RecordType };
  },

  async getMany<RecordType extends import("react-admin").RaRecord = any>(
    resource: string,
    params: { ids: (string | number)[] }
  ): Promise<import("react-admin").GetManyResult<RecordType>> {
    const { path, itemKey } = getConfig(resource);
    const items = await Promise.all(
      params.ids.map((id) =>
        apiFetch(`${path}/${id}`)
          .then((d) => (d[itemKey] ?? d.data ?? d) as RecordType)
          .catch(() => null)
      )
    );
    return { data: items.filter(Boolean) as RecordType[] };
  },

  async getManyReference<RecordType extends import("react-admin").RaRecord = any>(
    resource: string,
    params: GetListParams & { target: string; id: string | number }
  ): Promise<import("react-admin").GetManyReferenceResult<RecordType>> {
    const { path, listKey } = getConfig(resource);
    const { page = 1, perPage = 20 } = params.pagination ?? {};

    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(perPage),
      [params.target]: String(params.id),
      ...Object.fromEntries(Object.entries(params.filter ?? {}).map(([k, v]) => [k, String(v)]))
    });

    const data = await apiFetch(`${path}?${query}`);
    const list: unknown[] = data[listKey] ?? data.data ?? [];
    return { data: list as RecordType[], total: data.total ?? list.length };
  },

  async create<RecordType extends import("react-admin").RaRecord = any>(
    resource: string,
    params: CreateParams
  ): Promise<import("react-admin").CreateResult<RecordType>> {
    const { path, itemKey } = getConfig(resource);
    const data = await apiFetch(path, { method: "POST", body: JSON.stringify(params.data) });
    const item = data[itemKey] ?? data.data ?? data;
    return { data: item as RecordType };
  },

  async update<RecordType extends import("react-admin").RaRecord = any>(
    resource: string,
    params: UpdateParams
  ): Promise<import("react-admin").UpdateResult<RecordType>> {
    const { path, itemKey } = getConfig(resource);
    const url = `${path}/${params.id}`;
    const method = "PUT";
    const data = await apiFetch(url, { method, body: JSON.stringify(params.data) });
    const item = data[itemKey] ?? data.data ?? data;
    return { data: item as RecordType };
  },

  async updateMany(
    resource: string,
    params: { ids: (string | number)[]; data: Record<string, unknown> }
  ): Promise<import("react-admin").UpdateManyResult> {
    const results = await Promise.all(
      params.ids.map((id) =>
        dataProvider.update(resource, { id, data: params.data, previousData: {} } as UpdateParams)
      )
    );
    return { data: results.map((r) => r.data.id as string | number) };
  },

  async delete<RecordType extends import("react-admin").RaRecord = any>(
    resource: string,
    params: DeleteParams
  ): Promise<import("react-admin").DeleteResult<RecordType>> {
    const { path, itemKey } = getConfig(resource);
    const data = await apiFetch(`${path}/${params.id}`, { method: "DELETE" });
    const item = data[itemKey] ?? data.data ?? params.previousData ?? { id: params.id };
    return { data: item as RecordType };
  },

  async deleteMany(
    resource: string,
    params: { ids: (string | number)[] }
  ): Promise<import("react-admin").DeleteManyResult> {
    await Promise.all(
      params.ids.map((id) =>
        dataProvider.delete(resource, { id, previousData: {} } as DeleteParams)
      )
    );
    return { data: params.ids };
  }
};

export default dataProvider;
