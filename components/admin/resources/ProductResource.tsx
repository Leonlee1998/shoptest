"use client";

import {
  List, Datagrid, TextField, NumberField, BooleanField, DateField,
  Edit, Create, SimpleForm, TextInput, NumberInput, BooleanInput,
  Show, SimpleShowLayout, useRecordContext, ImageField, FunctionField,
  FilterForm, SearchInput, SelectInput, required
} from "react-admin";
import { Stack } from "@mui/material";

const productFilters = [
  <SearchInput key="search" source="search" alwaysOn />,
  <SelectInput key="isActive" source="isActive" label="狀態" choices={[
    { id: "true", name: "上架" }, { id: "false", name: "下架" }
  ]} />,
  <SelectInput key="isFeatured" source="isFeatured" label="精選" choices={[
    { id: "true", name: "是" }, { id: "false", name: "否" }
  ]} />
];

export const ProductList = () => (
  <List filters={productFilters} perPage={20} sort={{ field: "createdAt", order: "DESC" }}>
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <TextField source="name" label="商品名稱" />
      <TextField source="sku" label="SKU" />
      <NumberField source="basePriceCents" label="定價 (分)" />
      <BooleanField source="isActive" label="上架" />
      <BooleanField source="isFeatured" label="精選" />
      <TextField source="category.name" label="分類" />
      <FunctionField
        label="前台"
        render={(record: { slug?: string }) =>
          record.slug ? (
            <a href={`/products/${record.slug}`} target="_blank" rel="noreferrer">
              查看頁面
            </a>
          ) : (
            "—"
          )
        }
      />
      <DateField source="createdAt" label="建立時間" showTime />
    </Datagrid>
  </List>
);

const ProductTitle = () => {
  const record = useRecordContext();
  return <span>{record?.name ?? "商品"}</span>;
};

const productFormInputs = (
  <Stack spacing={2}>
    <TextInput source="name" label="商品名稱" validate={required()} fullWidth />
    <TextInput source="slug" label="網址 slug（選填，自動產生）" fullWidth />
    <TextInput source="description" label="商品描述" multiline rows={4} fullWidth />
    <TextInput source="shortDesc" label="簡短描述" multiline rows={2} fullWidth />
    <NumberInput source="basePriceCents" label="定價 (分)" validate={required()} fullWidth />
    <TextInput source="currency" label="貨幣" defaultValue="TWD" fullWidth />
    <TextInput source="sku" label="SKU" fullWidth />
    <BooleanInput source="isActive" label="上架" defaultValue={true} />
    <BooleanInput source="isFeatured" label="精選" defaultValue={false} />
    <TextInput source="metaTitle" label="Meta Title" fullWidth />
    <TextInput source="metaDescription" label="Meta Description" multiline rows={2} fullWidth />
  </Stack>
);

export const ProductEdit = () => (
  <Edit title={<ProductTitle />}>
    <SimpleForm>{productFormInputs}</SimpleForm>
  </Edit>
);

export const ProductCreate = () => (
  <Create>
    <SimpleForm>{productFormInputs}</SimpleForm>
  </Create>
);

export const ProductShow = () => (
  <Show title={<ProductTitle />}>
    <SimpleShowLayout>
      <TextField source="id" />
      <TextField source="name" label="商品名稱" />
      <TextField source="slug" />
      <FunctionField
        label="前台網址"
        render={(record: { slug?: string }) =>
          record.slug ? (
            <a href={`/products/${record.slug}`} target="_blank" rel="noreferrer">
              /products/{record.slug}
            </a>
          ) : (
            "—"
          )
        }
      />
      <NumberField source="basePriceCents" label="定價 (分)" />
      <TextField source="currency" />
      <BooleanField source="isActive" />
      <BooleanField source="isFeatured" />
      <ImageField source="imageUrls.0" label="主圖" />
      <DateField source="createdAt" showTime />
      <DateField source="updatedAt" showTime />
    </SimpleShowLayout>
  </Show>
);
