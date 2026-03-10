"use client";

import { useState, useEffect } from "react";
import AdminPageLayout from "@/components/admin/AdminPageLayout";
import { Card, SectionTitle, LoadingState, ErrorState, FormGroup, Input, Textarea, Toggle, Modal } from "@/components/admin/ui";
import { adminService } from "@/lib/services";
import { useApi } from "@/hooks/useApi";
import { AdminStaff } from "@/types/admin";
import {
    TableContainer, Table, TableHead, TableBody, TableRow, TableCell,
    Paper, Chip, Button, Select, MenuItem, Checkbox, FormControlLabel, Box, Typography,
    Dialog, DialogTitle, DialogContent, DialogActions, TextField, Switch
} from "@mui/material";

const PERMISSIONS_LIST = [
    { value: "MANAGE_PRODUCTS", label: "商品管理 (Products)" },
    { value: "MANAGE_ORDERS", label: "訂單管理 (Orders)" },
    { value: "MANAGE_MEMBERS", label: "會員管理 (Members)" },
    { value: "MANAGE_MARKETING", label: "行銷管理 (Marketing & Promo)" },
    { value: "MANAGE_CONTENT", label: "內容管理 (Blog & Banner)" },
    { value: "MANAGE_STAFF", label: "系統管理 (Staff & Settings)" }
];

export default function StaffManagementPage() {
    const { data: staffList, loading, error, refetch } = useApi<AdminStaff[]>(() => adminService.listStaff(), []);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingStaff, setEditingStaff] = useState<Partial<AdminStaff> | null>(null);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        isActive: true,
        permissions: [] as string[]
    });

    const [isSaving, setIsSaving] = useState(false);

    const openCreateForm = () => {
        setEditingStaff(null);
        setFormData({ name: "", email: "", password: "", isActive: true, permissions: [] });
        setIsFormOpen(true);
    };

    const openEditForm = (staff: AdminStaff) => {
        setEditingStaff(staff);
        setFormData({
            name: staff.name || "",
            email: staff.email,
            password: "",
            isActive: staff.isActive,
            permissions: staff.permissions || []
        });
        setIsFormOpen(true);
    };

    const handleSave = async () => {
        try {
            setIsSaving(true);
            if (editingStaff?.id) {
                // Update
                const payload: any = { ...formData };
                if (!payload.password) delete payload.password; // Don't update password if empty
                await adminService.updateStaff(editingStaff.id, payload);
            } else {
                // Create
                if (!formData.email || !formData.password) {
                    alert("Email and password are required.");
                    return;
                }
                await adminService.createStaff(formData);
            }
            setIsFormOpen(false);
            refetch();
        } catch (err: any) {
            alert(err.message || "Failed to save staff member");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Are you sure you want to remove ${name}?`)) return;
        try {
            await adminService.removeStaff(id);
            refetch();
        } catch (err: any) {
            alert(err.message || "Failed to delete staff member");
        }
    };

    const togglePermission = (perm: string) => {
        setFormData(prev => ({
            ...prev,
            permissions: prev.permissions.includes(perm)
                ? prev.permissions.filter(p => p !== perm)
                : [...prev.permissions, perm]
        }));
    };

    return (
        <AdminPageLayout
            title="權限管理 (Staff)"
            breadcrumb={[{ label: "設定" }, { label: "權限管理" }]}
            actions={
                <Button variant="contained" color="primary" onClick={openCreateForm}>
                    新增管理員
                </Button>
            }
        >
            <Card>
                {loading ? (
                    <LoadingState />
                ) : error ? (
                    <ErrorState message={error} onRetry={refetch} />
                ) : (
                    <TableContainer component={Paper} elevation={0} variant="outlined">
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>姓名</TableCell>
                                    <TableCell>Email</TableCell>
                                    <TableCell>狀態</TableCell>
                                    <TableCell>權限模組</TableCell>
                                    <TableCell align="right">操作</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {staffList && staffList.length > 0 ? (
                                    staffList.map((staff) => (
                                        <TableRow key={staff.id}>
                                            <TableCell>{staff.name || "-"}</TableCell>
                                            <TableCell>{staff.email}</TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={staff.isActive ? "啟用" : "停用"}
                                                    color={staff.isActive ? "success" : "default"}
                                                    size="small"
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                                    {staff.permissions?.length > 0 ? (
                                                        staff.permissions.map(p => {
                                                            const label = PERMISSIONS_LIST.find(pl => pl.value === p)?.label || p;
                                                            // Split logic to just show the short english name for compactness
                                                            const shortLabel = label.split(" ")[0];
                                                            return <Chip key={p} label={shortLabel} size="small" variant="outlined" />;
                                                        })
                                                    ) : (
                                                        <Typography variant="caption" color="text.secondary">無特別授權 (限制存取)</Typography>
                                                    )}
                                                </Box>
                                            </TableCell>
                                            <TableCell align="right">
                                                <Button size="small" onClick={() => openEditForm(staff)}>編輯</Button>
                                                <Button size="small" color="error" onClick={() => handleDelete(staff.id, staff.name || staff.email)}>刪除</Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                                            尚無管理員資料
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Card>

            <Dialog open={isFormOpen} onClose={() => !isSaving && setIsFormOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingStaff ? "編輯管理員權限" : "新增管理員"}</DialogTitle>
                <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField
                        label="姓名"
                        fullWidth
                        size="small"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                    <TextField
                        label="Email"
                        type="email"
                        fullWidth
                        size="small"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        disabled={!!editingStaff}
                    />
                    <TextField
                        label={editingStaff ? "新密碼 (若不修改請留白)" : "密碼"}
                        type="password"
                        fullWidth
                        size="small"
                        required={!editingStaff}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                    <FormControlLabel
                        control={
                            <Switch
                                checked={formData.isActive}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                            />
                        }
                        label="帳號啟用狀態"
                    />

                    <Typography variant="subtitle2" sx={{ mt: 1 }}>指派管理模組權限：</Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                        {PERMISSIONS_LIST.map((perm) => (
                            <FormControlLabel
                                key={perm.value}
                                control={
                                    <Checkbox
                                        checked={formData.permissions.includes(perm.value)}
                                        onChange={() => togglePermission(perm.value)}
                                        size="small"
                                    />
                                }
                                label={<Typography variant="body2">{perm.label}</Typography>}
                            />
                        ))}
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setIsFormOpen(false)} disabled={isSaving}>取消</Button>
                    <Button onClick={handleSave} variant="contained" disabled={isSaving}>
                        {isSaving ? "儲存中..." : "儲存設定"}
                    </Button>
                </DialogActions>
            </Dialog>

        </AdminPageLayout>
    );
}
