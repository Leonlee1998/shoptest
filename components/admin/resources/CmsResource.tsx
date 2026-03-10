"use client";

import {
  List, Datagrid, TextField, BooleanField, DateField, ChipField,
  Edit, Create, SimpleForm, TextInput, BooleanInput,
  SelectInput, DateTimeInput, SearchInput,
  Show, SimpleShowLayout, useRecordContext, required, FunctionField
} from "react-admin";
import { Stack } from "@mui/material";

// ── Blog Posts ────────────────────────────────────────────────────────────────

const blogFilters = [
  <SearchInput key="search" source="search" alwaysOn placeholder="標題、作者" />,
  <SelectInput key="status" source="status" label="狀態" choices={[
    { id: "DRAFT", name: "草稿" },
    { id: "PUBLISHED", name: "已發布" },
    { id: "ARCHIVED", name: "已封存" }
  ]} />,
  <SelectInput key="featured" source="featured" label="精選" choices={[
    { id: "true", name: "是" }, { id: "false", name: "否" }
  ]} />
];

export const BlogPostList = () => (
  <List filters={blogFilters} perPage={20} sort={{ field: "createdAt", order: "DESC" }} resource="blog-posts">
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <TextField source="title" label="標題" />
      <TextField source="slug" label="Slug" />
      <ChipField source="status" label="狀態" />
      <BooleanField source="featured" label="精選" />
      <TextField source="authorName" label="作者" />
      <TextField source="category" label="分類" />
      <FunctionField
        label="前台"
        render={(record: { slug?: string }) =>
          record.slug ? (
            <a href={`/blog/${record.slug}`} target="_blank" rel="noreferrer">
              查看文章
            </a>
          ) : (
            "—"
          )
        }
      />
      <DateField source="publishedAt" label="發布日" />
      <DateField source="createdAt" label="建立" />
    </Datagrid>
  </List>
);

const BlogPostTitle = () => {
  const record = useRecordContext();
  return <span>{record?.title ?? "文章"}</span>;
};

const blogFormInputs = (
  <Stack spacing={2} sx={{ maxWidth: 800 }}>
    <TextInput source="title" label="標題" validate={required()} fullWidth />
    <TextInput source="slug" label="Slug（選填，自動產生）" fullWidth />
    <SelectInput source="status" label="狀態" choices={[
      { id: "DRAFT", name: "草稿" },
      { id: "PUBLISHED", name: "發布" },
      { id: "ARCHIVED", name: "封存" }
    ]} fullWidth />
    <TextInput source="excerpt" label="摘要" multiline rows={2} fullWidth />
    <TextInput source="content" label="內容" multiline rows={10} fullWidth />
    <TextInput source="authorName" label="作者" fullWidth />
    <TextInput source="coverImageUrl" label="封面圖片 URL" fullWidth />
    <TextInput source="category" label="分類" fullWidth />
    <DateTimeInput source="publishedAt" label="發布時間" fullWidth />
    <BooleanInput source="featured" label="精選" />
    <TextInput source="metaTitle" label="Meta Title" fullWidth />
    <TextInput source="metaDescription" label="Meta Description" fullWidth />
  </Stack>
);

export const BlogPostEdit = () => (
  <Edit title={<BlogPostTitle />} resource="blog-posts" mutationMode="pessimistic">
    <SimpleForm>{blogFormInputs}</SimpleForm>
  </Edit>
);

export const BlogPostCreate = () => (
  <Create resource="blog-posts">
    <SimpleForm>{blogFormInputs}</SimpleForm>
  </Create>
);

// ── Banners ───────────────────────────────────────────────────────────────────

export const BannerList = () => (
  <List perPage={50} sort={{ field: "sortOrder", order: "ASC" }} resource="banners">
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <TextField source="title" label="標題" />
      <ChipField source="position" label="位置" />
      <BooleanField source="isActive" label="啟用" />
      <TextField source="sortOrder" label="排序" />
      <FunctionField
        label="前台連結"
        render={(record: { linkUrl?: string | null }) =>
          record.linkUrl ? (
            <a href={record.linkUrl} target="_blank" rel="noreferrer">
              開啟連結
            </a>
          ) : (
            "—"
          )
        }
      />
      <DateField source="startsAt" label="開始" />
      <DateField source="expiresAt" label="到期" />
    </Datagrid>
  </List>
);

const BannerTitle = () => {
  const record = useRecordContext();
  return <span>Banner：{record?.title ?? ""}</span>;
};

const bannerFormInputs = (
  <Stack spacing={2} sx={{ maxWidth: 600 }}>
    <TextInput source="title" label="標題" validate={required()} fullWidth />
    <TextInput source="subtitle" label="副標題" fullWidth />
    <TextInput source="imageUrl" label="圖片 URL" validate={required()} fullWidth />
    <TextInput source="mobileImageUrl" label="手機圖片 URL" fullWidth />
    <TextInput source="linkUrl" label="連結 URL" fullWidth />
    <TextInput source="altText" label="圖片 Alt 文字" fullWidth />
    <SelectInput source="position" label="顯示位置" choices={[
      { id: "HOMEPAGE_HERO", name: "首頁主視覺" },
      { id: "HOMEPAGE_SECONDARY", name: "首頁次要" },
      { id: "PRODUCT_LIST", name: "商品列表" },
      { id: "ANNOUNCEMENT", name: "公告欄" }
    ]} fullWidth />
    <TextInput source="sortOrder" label="排序" fullWidth />
    <BooleanInput source="isActive" label="啟用" defaultValue={true} />
    <BooleanInput source="openInNewTab" label="另開新視窗" />
    <DateTimeInput source="startsAt" label="開始時間" fullWidth />
    <DateTimeInput source="expiresAt" label="到期時間" fullWidth />
  </Stack>
);

export const BannerEdit = () => (
  <Edit title={<BannerTitle />} resource="banners" mutationMode="pessimistic">
    <SimpleForm>{bannerFormInputs}</SimpleForm>
  </Edit>
);

export const BannerCreate = () => (
  <Create resource="banners">
    <SimpleForm>{bannerFormInputs}</SimpleForm>
  </Create>
);

// ── Static Pages ──────────────────────────────────────────────────────────────

const pageFilters = [
  <SearchInput key="search" source="search" alwaysOn placeholder="標題、slug" />,
  <SelectInput key="status" source="status" label="狀態" choices={[
    { id: "DRAFT", name: "草稿" },
    { id: "PUBLISHED", name: "已發布" },
    { id: "ARCHIVED", name: "已封存" }
  ]} />
];

export const PageList = () => (
  <List filters={pageFilters} perPage={20} sort={{ field: "createdAt", order: "DESC" }} resource="pages">
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <TextField source="title" label="標題" />
      <TextField source="slug" label="Slug" />
      <ChipField source="status" label="狀態" />
      <FunctionField
        label="前台"
        render={(record: { slug?: string }) =>
          record.slug ? (
            <a href={`/pages/${record.slug}`} target="_blank" rel="noreferrer">
              查看頁面
            </a>
          ) : (
            "—"
          )
        }
      />
      <DateField source="publishedAt" label="發布日" />
      <DateField source="updatedAt" label="最後更新" />
    </Datagrid>
  </List>
);

const PageTitle = () => {
  const record = useRecordContext();
  return <span>頁面：{record?.title ?? ""}</span>;
};

const pageFormInputs = (
  <Stack spacing={2} sx={{ maxWidth: 800 }}>
    <TextInput source="title" label="標題" validate={required()} fullWidth />
    <TextInput source="slug" label="Slug（選填，自動產生）" fullWidth />
    <SelectInput source="status" label="狀態" choices={[
      { id: "DRAFT", name: "草稿" },
      { id: "PUBLISHED", name: "發布" },
      { id: "ARCHIVED", name: "封存" }
    ]} fullWidth />
    <TextInput source="content" label="頁面內容" multiline rows={12} fullWidth />
    <TextInput source="metaTitle" label="Meta Title" fullWidth />
    <TextInput source="metaDescription" label="Meta Description" multiline rows={2} fullWidth />
  </Stack>
);

export const PageEdit = () => (
  <Edit title={<PageTitle />} resource="pages" mutationMode="pessimistic">
    <SimpleForm>{pageFormInputs}</SimpleForm>
  </Edit>
);

export const PageCreate = () => (
  <Create resource="pages">
    <SimpleForm>{pageFormInputs}</SimpleForm>
  </Create>
);
