"use client";

import {
  List, Datagrid, TextField, NumberField, DateField, ChipField,
  Show, SimpleShowLayout,
  Edit, SimpleForm, SelectInput, SearchInput,
  useRecordContext, useUpdate, useNotify, useRefresh
} from "react-admin";
import { Box, Button, Chip, Divider, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import CancelIcon from "@mui/icons-material/Cancel";

const orderFilters = [
  <SearchInput key="search" source="search" alwaysOn placeholder="訂單號 / Email" />,
  <SelectInput key="status" source="status" label="訂單狀態" choices={[
    { id: "PENDING", name: "待確認" },
    { id: "CONFIRMED", name: "已確認" },
    { id: "PROCESSING", name: "處理中" },
    { id: "SHIPPED", name: "已出貨" },
    { id: "DELIVERED", name: "已送達" },
    { id: "CANCELLED", name: "已取消" },
    { id: "REFUNDED", name: "已退款" }
  ]} />,
  <SelectInput key="paymentStatus" source="paymentStatus" label="付款狀態" choices={[
    { id: "UNPAID", name: "未付款" },
    { id: "PAID", name: "已付款" },
    { id: "FULLY_REFUNDED", name: "全額退款" }
  ]} />
];

export const OrderList = () => (
  <List filters={orderFilters} perPage={20} sort={{ field: "createdAt", order: "DESC" }}>
    <Datagrid rowClick="show" bulkActionButtons={false}>
      <TextField source="orderNumber" label="訂單號" />
      <TextField source="user.email" label="客戶 Email" />
      <NumberField source="totalCents" label="金額 (分)" />
      <ChipField source="status" label="訂單狀態" />
      <ChipField source="paymentStatus" label="付款狀態" />
      <DateField source="createdAt" label="下單時間" showTime />
    </Datagrid>
  </List>
);

const STATUS_COLOR: Record<string, "default" | "warning" | "info" | "primary" | "success" | "error"> = {
  PENDING: "warning",
  CONFIRMED: "info",
  PROCESSING: "primary",
  SHIPPED: "primary",
  DELIVERED: "success",
  CANCELLED: "error",
  REFUNDED: "default"
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "待確認",
  CONFIRMED: "已確認",
  PROCESSING: "處理中",
  SHIPPED: "已出貨",
  DELIVERED: "已送達",
  CANCELLED: "已取消",
  REFUNDED: "已退款"
};

function fmtTWD(cents: number) {
  return new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(cents);
}

function QuickStatusActions() {
  const record = useRecordContext();
  const [update, { isPending }] = useUpdate();
  const notify = useNotify();
  const refresh = useRefresh();

  if (!record) return null;

  const handleStatus = async (status: string) => {
    await update(
      "orders",
      { id: record.id, data: { status }, previousData: record },
      {
        onSuccess: () => { notify(`訂單已更新為：${STATUS_LABEL[status]}`); refresh(); },
        onError: () => notify("更新失敗，請重試", { type: "error" })
      }
    );
  };

  type ActionColor = "success" | "primary" | "error" | "info";
  const actions: Array<{ label: string; status: string; icon: React.ReactNode; color: ActionColor }> = [
    { label: "確認訂單", status: "CONFIRMED", icon: <CheckCircleIcon fontSize="small" />, color: "info" as const },
    { label: "標記出貨", status: "SHIPPED", icon: <LocalShippingIcon fontSize="small" />, color: "primary" as const },
    { label: "標記送達", status: "DELIVERED", icon: <DoneAllIcon fontSize="small" />, color: "success" as const },
    { label: "取消訂單", status: "CANCELLED", icon: <CancelIcon fontSize="small" />, color: "error" as const }
  ].filter((a) => a.status !== record.status);

  return (
    <Box display="flex" gap={1.5} flexWrap="wrap" mb={3}>
      {actions.map((a) => (
        <Button
          key={a.status}
          variant="contained"
          color={a.color}
          startIcon={a.icon}
          onClick={() => handleStatus(a.status)}
          disabled={isPending}
          size="small"
          sx={{ textTransform: "none" }}
        >
          {a.label}
        </Button>
      ))}
    </Box>
  );
}

function OrderSummaryPanel() {
  const record = useRecordContext();
  if (!record) return null;

  return (
    <Box>
      {/* Quick actions */}
      <Typography variant="subtitle2" fontWeight="bold" mb={1.5}>快速操作</Typography>
      <QuickStatusActions />
      <Divider sx={{ mb: 3 }} />

      {/* Status badges */}
      <Box display="flex" gap={2} mb={3} flexWrap="wrap">
        <Box>
          <Typography variant="caption" color="text.secondary">訂單狀態</Typography>
          <Box mt={0.5}>
            <Chip
              label={STATUS_LABEL[record.status] ?? record.status}
              color={STATUS_COLOR[record.status] ?? "default"}
              size="small"
            />
          </Box>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">付款狀態</Typography>
          <Box mt={0.5}>
            <Chip
              label={record.paymentStatus === "PAID" ? "已付款" : record.paymentStatus === "UNPAID" ? "未付款" : "已退款"}
              color={record.paymentStatus === "PAID" ? "success" : record.paymentStatus === "UNPAID" ? "warning" : "default"}
              size="small"
            />
          </Box>
        </Box>
      </Box>

      {/* Amount summary */}
      <Box sx={{ background: "#F9FAFB", borderRadius: 2, p: 2, mb: 3 }}>
        <Typography variant="subtitle2" fontWeight="bold" mb={1.5}>金額明細</Typography>
        {[
          { label: "小計", value: fmtTWD(record.subtotalCents ?? 0) },
          { label: "折扣", value: `-${fmtTWD(record.discountCents ?? 0)}`, color: "#059669" },
          { label: "運費", value: fmtTWD(record.shippingCents ?? 0) },
          { label: "稅金", value: fmtTWD(record.taxCents ?? 0) }
        ].map(({ label, value, color }) => (
          <Box key={label} display="flex" justifyContent="space-between" mb={0.75}>
            <Typography variant="body2" color="text.secondary">{label}</Typography>
            <Typography variant="body2" color={color ?? "text.primary"}>{value}</Typography>
          </Box>
        ))}
        <Divider sx={{ my: 1 }} />
        <Box display="flex" justifyContent="space-between">
          <Typography variant="body2" fontWeight="bold">總計</Typography>
          <Typography variant="body2" fontWeight="bold" color="primary">{fmtTWD(record.totalCents ?? 0)}</Typography>
        </Box>
      </Box>
    </Box>
  );
}

const OrderTitle = () => {
  const record = useRecordContext();
  return <span>訂單 {record?.orderNumber ?? ""}</span>;
};

export const OrderShow = () => (
  <Show title={<OrderTitle />}>
    <SimpleShowLayout>
      <OrderSummaryPanel />
      <Divider />
      <TextField source="orderNumber" label="訂單號" />
      <TextField source="user.email" label="客戶 Email" />
      <TextField source="user.name" label="客戶姓名" />
      <TextField source="notes" label="備註" />
      <DateField source="createdAt" label="下單時間" showTime />
      <DateField source="shippedAt" label="出貨時間" showTime />
      <DateField source="deliveredAt" label="送達時間" showTime />
    </SimpleShowLayout>
  </Show>
);

export const OrderEdit = () => (
  <Edit title={<OrderTitle />}>
    <SimpleForm>
      <SelectInput source="status" label="訂單狀態" choices={[
        { id: "PENDING", name: "待確認" },
        { id: "CONFIRMED", name: "已確認" },
        { id: "PROCESSING", name: "處理中" },
        { id: "SHIPPED", name: "已出貨" },
        { id: "DELIVERED", name: "已送達" },
        { id: "CANCELLED", name: "已取消" },
        { id: "REFUNDED", name: "已退款" }
      ]} />
      <SelectInput source="paymentStatus" label="付款狀態" choices={[
        { id: "UNPAID", name: "未付款" },
        { id: "PAID", name: "已付款" },
        { id: "FULLY_REFUNDED", name: "全額退款" }
      ]} />
    </SimpleForm>
  </Edit>
);
