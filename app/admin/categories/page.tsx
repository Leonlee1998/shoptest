"use client";

import { useEffect, useState } from "react";
import {
    Box,
    Button,
    Card,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    MenuItem,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AdminLayout from "@/components/admin/AdminPageLayout";
import { categoryService } from "@/lib/services";
import { Category } from "@/types/admin";
import { useApi, useMutation } from "@/hooks/useApi";

export default function CategoriesPage() {
    const { data, loading: isLoading, refetch } = useApi(() => categoryService.list());
    const categories = data || [];
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    const [formData, setFormData] = useState({
        name: "",
        slug: "",
        parentId: "",
        isActive: true,
        sortOrder: 0,
    });

    const { mutate: createCategory, loading: isCreating } = useMutation(categoryService.create, { onSuccess: () => { setModalOpen(false); refetch(); } });
    const { mutate: updateCategory, loading: isUpdating } = useMutation((args: { id: string, body: any }) => categoryService.update(args.id, args.body), { onSuccess: () => { setModalOpen(false); refetch(); } });
    const { mutate: deleteCategory, loading: isDeleting } = useMutation(categoryService.delete, { onSuccess: () => refetch() });

    useEffect(() => {
        if (editingCategory) {
            setFormData({
                name: editingCategory.name,
                slug: editingCategory.slug,
                parentId: editingCategory.parentId || "",
                isActive: editingCategory.isActive,
                sortOrder: editingCategory.sortOrder || 0,
            });
        } else {
            setFormData({ name: "", slug: "", parentId: "", isActive: true, sortOrder: 0 });
        }
    }, [editingCategory]);

    const handleOpenNew = () => {
        setEditingCategory(null);
        setModalOpen(true);
    };

    const handleOpenEdit = (c: Category) => {
        setEditingCategory(c);
        setModalOpen(true);
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`確定要刪除分類「${name}」嗎？`)) return;
        await deleteCategory(id);
    };

    const handleSave = async () => {
        if (!formData.name || !formData.slug) {
            alert("名稱與縮寫代碼為必填");
            return;
        }

        if (editingCategory) {
            await updateCategory({
                id: editingCategory.id,
                body: {
                    name: formData.name,
                    slug: formData.slug,
                    parentId: formData.parentId || null,
                    isActive: formData.isActive,
                    sortOrder: Number(formData.sortOrder),
                }
            });
        } else {
            await createCategory({
                name: formData.name,
                slug: formData.slug,
                parentId: formData.parentId || undefined,
                isActive: formData.isActive,
            });
        }
    };

    // 生成樹狀結構以供選擇父分類（避免選擇自己）
    const categoryOptions = categories.filter(c => c.id !== editingCategory?.id);

    return (
        <AdminLayout
            title="商品分類管理"
            subtitle="管理您的商品分類階層與狀態"
            breadcrumb={[{ label: "首頁", href: "/admin" }, { label: "商品分類" }]}
            actions={
                <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenNew} disableElevation>
                    新增分類
                </Button>
            }
        >
            <Card sx={{ p: 0, borderRadius: 2 }}>
                <TableContainer>
                    <Table sx={{ minWidth: 600 }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>排序</TableCell>
                                <TableCell>分類名稱</TableCell>
                                <TableCell>代碼 (Slug)</TableCell>
                                <TableCell>狀態</TableCell>
                                <TableCell align="right">操作</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                                        <CircularProgress size={30} />
                                    </TableCell>
                                </TableRow>
                            ) : categories.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 6, color: "text.secondary" }}>
                                        目前沒有任何分類，點擊上方按鈕新增。
                                    </TableCell>
                                </TableRow>
                            ) : (
                                categories.map((c) => (
                                    <TableRow key={c.id} hover>
                                        <TableCell sx={{ minWidth: 80 }}>{c.sortOrder ?? 0}</TableCell>
                                        <TableCell sx={{ fontWeight: 500 }}>
                                            {categories.find(p => p.id === c.parentId)?.name ? (
                                                <Typography variant="body2" color="text.secondary" component="span">
                                                    {categories.find(p => p.id === c.parentId)?.name} &gt;{" "}
                                                </Typography>
                                            ) : null}
                                            {c.name}
                                        </TableCell>
                                        <TableCell sx={{ color: "text.secondary", fontFamily: "monospace" }}>{c.slug}</TableCell>
                                        <TableCell>
                                            <Switch
                                                size="small"
                                                checked={c.isActive}
                                                onChange={(e) => updateCategory({ id: c.id, body: { isActive: e.target.checked } })}
                                            />
                                        </TableCell>
                                        <TableCell align="right">
                                            <IconButton title="編輯" onClick={() => handleOpenEdit(c)} size="small" sx={{ mr: 1, color: "primary.main" }}>
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                            <IconButton title="刪除" onClick={() => handleDelete(c.id, c.name)} size="small" sx={{ color: "error.main" }} disabled={isDeleting}>
                                                <DeleteOutlineIcon fontSize="small" />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Card>

            <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingCategory ? "編輯分類" : "新增分類"}</DialogTitle>
                <DialogContent dividers>
                    <Box display="flex" flexDirection="column" gap={3} pt={1}>
                        <TextField
                            label="分類名稱"
                            fullWidth
                            value={formData.name}
                            onChange={(e) => {
                                const val = e.target.value;
                                setFormData(prev => ({
                                    ...prev,
                                    name: val,
                                    slug: !editingCategory ? val.toLowerCase().replace(/[\u4e00-\u9fa5]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : prev.slug
                                }));
                            }}
                            required
                        />
                        <TextField
                            label="代碼 (Slug)"
                            fullWidth
                            value={formData.slug}
                            onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                            helperText="用於網址路徑，請僅使用英文、數字與減號"
                            required
                        />
                        <TextField
                            select
                            label="上層分類"
                            fullWidth
                            value={formData.parentId}
                            onChange={(e) => setFormData(prev => ({ ...prev, parentId: e.target.value }))}
                            helperText="不選擇表示此為最上層主分類"
                        >
                            <MenuItem value="">-- 無（設為主分類） --</MenuItem>
                            {categoryOptions.map((opt) => (
                                <MenuItem key={opt.id} value={opt.id}>{opt.name}</MenuItem>
                            ))}
                        </TextField>
                        <Box display="flex" gap={2}>
                            <TextField
                                type="number"
                                label="排序權重"
                                value={formData.sortOrder}
                                onChange={(e) => setFormData(prev => ({ ...prev, sortOrder: Number(e.target.value) }))}
                                helperText="數字越小越靠前"
                                sx={{ flex: 1 }}
                            />
                            <Box display="flex" alignItems="center" gap={1} flex={1}>
                                <Typography variant="body2">狀態：</Typography>
                                <Switch
                                    checked={formData.isActive}
                                    onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                                />
                                <Typography variant="body2" color="text.secondary">
                                    {formData.isActive ? "上架中" : "已停用"}
                                </Typography>
                            </Box>
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setModalOpen(false)} color="inherit">取消</Button>
                    <Button onClick={handleSave} variant="contained" disableElevation disabled={isCreating || isUpdating}>
                        儲存
                    </Button>
                </DialogActions>
            </Dialog>
        </AdminLayout>
    );
}
