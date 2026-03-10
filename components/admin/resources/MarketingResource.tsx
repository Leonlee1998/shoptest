"use client";

import {
  List, Datagrid, TextField, NumberField, BooleanField, DateField, ChipField,
  Edit, Create, SimpleForm, TextInput, NumberInput, BooleanInput,
  SelectInput, DateTimeInput, SearchInput,
  useRecordContext, required
} from "react-admin";
import { Stack } from "@mui/material";

// ── Coupons ───────────────────────────────────────────────────────────────────

const couponFilters = [
  <SearchInput key="search" source="search" alwaysOn placeholder="優惠碼" />,
  <SelectInput key="discountType" source="discountType" label="折扣類型" choices={[
    { id: "PERCENTAGE", name: "百分比" },
    { id: "FIXED_AMOUNT", name: "固定金額" }
  ]} />
];

export const CouponList = () => (
  <List filters={couponFilters} perPage={20} sort={{ field: "createdAt", order: "DESC" }} resource="coupons">
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <TextField source="code" label="優惠碼" />
      <ChipField source="discountType" label="類型" />
      <NumberField source="discountValue" label="折扣值" />
      <NumberField source="usageLimit" label="使用上限" />
      <NumberField source="usedCount" label="已使用" />
      <BooleanField source="isActive" label="啟用" />
      <DateField source="expiresAt" label="到期日" />
    </Datagrid>
  </List>
);

const CouponTitle = () => {
  const record = useRecordContext();
  return <span>優惠碼：{record?.code ?? ""}</span>;
};

const couponFormInputs = (
  <Stack spacing={2} sx={{ maxWidth: 600 }}>
    <TextInput source="code" label="優惠碼" validate={required()} fullWidth />
    <SelectInput source="discountType" label="折扣類型" validate={required()} choices={[
      { id: "PERCENTAGE", name: "百分比（%）" },
      { id: "FIXED_AMOUNT", name: "固定金額" }
    ]} fullWidth />
    <NumberInput source="discountValue" label="折扣值" validate={required()} fullWidth />
    <NumberInput source="minOrderCents" label="最低訂單金額 (分)" fullWidth />
    <NumberInput source="usageLimit" label="全站使用上限" fullWidth />
    <NumberInput source="perUserLimit" label="每人使用上限" fullWidth />
    <DateTimeInput source="startsAt" label="開始時間" fullWidth />
    <DateTimeInput source="expiresAt" label="到期時間" fullWidth />
    <BooleanInput source="isActive" label="啟用" defaultValue={true} />
  </Stack>
);

export const CouponEdit = () => (
  <Edit title={<CouponTitle />} resource="coupons" mutationMode="pessimistic">
    <SimpleForm>{couponFormInputs}</SimpleForm>
  </Edit>
);

export const CouponCreate = () => (
  <Create resource="coupons">
    <SimpleForm>{couponFormInputs}</SimpleForm>
  </Create>
);

// ── Promotions ────────────────────────────────────────────────────────────────

export const PromotionList = () => (
  <List perPage={20} sort={{ field: "createdAt", order: "DESC" }} resource="promotions">
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <TextField source="name" label="活動名稱" />
      <ChipField source="type" label="類型" />
      <NumberField source="discountValue" label="折扣值" />
      <BooleanField source="isActive" label="啟用" />
      <DateField source="startsAt" label="開始" />
      <DateField source="endsAt" label="結束" />
    </Datagrid>
  </List>
);

const PromotionTitle = () => {
  const record = useRecordContext();
  return <span>促銷：{record?.name ?? ""}</span>;
};

const promotionFormInputs = (
  <Stack spacing={2} sx={{ maxWidth: 600 }}>
    <TextInput source="name" label="活動名稱" validate={required()} fullWidth />
    <TextInput source="description" label="描述" multiline rows={3} fullWidth />
    <SelectInput source="type" label="類型" validate={required()} choices={[
      { id: "PERCENTAGE_DISCOUNT", name: "百分比折扣" },
      { id: "FIXED_DISCOUNT", name: "固定折扣" },
      { id: "BUY_X_GET_Y", name: "買 X 送 Y" },
      { id: "FREE_SHIPPING", name: "免運費" }
    ]} fullWidth />
    <NumberInput source="discountValue" label="折扣值" fullWidth />
    <NumberInput source="minOrderCents" label="最低訂單金額 (分)" fullWidth />
    <DateTimeInput source="startsAt" label="開始時間" fullWidth />
    <DateTimeInput source="endsAt" label="結束時間" fullWidth />
    <BooleanInput source="isActive" label="啟用" defaultValue={true} />
  </Stack>
);

export const PromotionEdit = () => (
  <Edit title={<PromotionTitle />} resource="promotions" mutationMode="pessimistic">
    <SimpleForm>{promotionFormInputs}</SimpleForm>
  </Edit>
);

export const PromotionCreate = () => (
  <Create resource="promotions">
    <SimpleForm>{promotionFormInputs}</SimpleForm>
  </Create>
);
