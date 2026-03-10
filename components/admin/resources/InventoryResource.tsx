"use client";

import {
  List, Datagrid, TextField, NumberField, BooleanField,
  Edit, SimpleForm, NumberInput, SearchInput, SelectInput,
  useRecordContext, FunctionField
} from "react-admin";
import { Chip } from "@mui/material";

const inventoryFilters = [
  <SearchInput key="search" source="search" alwaysOn placeholder="商品名稱" />,
  <SelectInput key="lowStock" source="lowStock" label="庫存狀態" choices={[
    { id: "true", name: "庫存偏低 (≤5)" }
  ]} />
];

export const InventoryList = () => (
  <List
    filters={inventoryFilters}
    perPage={20}
    sort={{ field: "stock", order: "ASC" }}
    resource="inventory"
  >
    <Datagrid rowClick="edit" bulkActionButtons={false}>
      <TextField source="productName" label="商品" />
      <TextField source="variantName" label="規格" />
      <TextField source="sku" label="SKU" />
      <NumberField source="stock" label="庫存" />
      <FunctionField
        label="狀態"
        render={(record: Record<string, unknown>) => {
          if (record.isOutOfStock) return <Chip label="售完" color="error" size="small" />;
          if (record.isLowStock) return <Chip label="偏低" color="warning" size="small" />;
          return <Chip label="正常" color="success" size="small" />;
        }}
      />
      <NumberField source="priceCents" label="售價 (分)" />
    </Datagrid>
  </List>
);

const InventoryTitle = () => {
  const record = useRecordContext();
  return <span>{record?.productName ?? "庫存"} — {record?.variantName ?? ""}</span>;
};

export const InventoryEdit = () => (
  <Edit title={<InventoryTitle />} resource="inventory" mutationMode="pessimistic">
    <SimpleForm>
      <NumberInput source="stock" label="庫存數量" min={0} fullWidth />
    </SimpleForm>
  </Edit>
);
