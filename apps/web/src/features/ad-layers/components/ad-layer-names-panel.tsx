import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PlaylistAddOutlinedIcon from "@mui/icons-material/PlaylistAddOutlined";
import {
	Alert,
	Button,
	Checkbox,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	LinearProgress,
	Paper,
	Stack,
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
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useToast } from "#/components/mui/toast-provider";
import { orpc } from "#/lib/orpc-client";

export function AdLayerNamesPanel() {
	const queryClient = useQueryClient();
	const { toast } = useToast();

	const [newName, setNewName] = useState("");
	const [keyword, setKeyword] = useState("");
	const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
	const [editingId, setEditingId] = useState<number | null>(null);
	const [editingName, setEditingName] = useState("");
	const [batchOpen, setBatchOpen] = useState(false);
	const [batchText, setBatchText] = useState("");

	const listQuery = useQuery(orpc.adRules.listLayerNames.queryOptions());
	const rows = listQuery.data ?? [];

	const filteredRows = useMemo(() => {
		const q = keyword.trim().toLowerCase();
		if (!q) return rows;
		return rows.filter((row) => row.name.toLowerCase().includes(q));
	}, [rows, keyword]);

	const enabledCount = useMemo(() => rows.filter((row) => row.enabled).length, [rows]);

	const refreshList = async () => {
		await queryClient.invalidateQueries({ queryKey: orpc.adRules.listLayerNames.key() });
	};

	const showError = (title: string, err: unknown) => {
		toast({
			severity: "error",
			title,
			description: err instanceof Error ? err.message : "操作失败，请重试",
		});
	};

	const createMutation = useMutation(
		orpc.adRules.createLayerName.mutationOptions({
			onSuccess: async (created) => {
				setNewName("");
				await refreshList();
				toast({ severity: "success", title: `已添加广告图层「${created.name}」` });
			},
			onError: (err) => showError("添加失败", err),
		}),
	);

	const batchCreateMutation = useMutation(
		orpc.adRules.batchCreateLayerNames.mutationOptions({
			onSuccess: async (res) => {
				setBatchText("");
				setBatchOpen(false);
				await refreshList();
				toast({
					severity: "success",
					title: `批量导入完成：新增 ${res.insertedCount} 条，跳过重复 ${res.skippedCount} 条`,
				});
			},
			onError: (err) => showError("批量导入失败", err),
		}),
	);

	const updateMutation = useMutation(
		orpc.adRules.updateLayerName.mutationOptions({
			onSuccess: async () => {
				setEditingId(null);
				setEditingName("");
				await refreshList();
				toast({ severity: "success", title: "已更新广告图层规则" });
			},
			onError: (err) => showError("更新失败", err),
		}),
	);

	const deleteMutation = useMutation(
		orpc.adRules.deleteLayerNames.mutationOptions({
			onSuccess: async (res, variables) => {
				setSelectedIds((prev) => {
					const next = new Set(prev);
					for (const id of variables.ids) next.delete(id);
					return next;
				});
				await refreshList();
				toast({ severity: "success", title: `已删除 ${res.deletedCount} 条广告图层规则` });
			},
			onError: (err) => showError("删除失败", err),
		}),
	);

	const handleAddSingle = () => {
		const trimmed = newName.trim();
		if (!trimmed) return;
		createMutation.mutate({ name: trimmed });
	};

	const handleBatchImport = () => {
		const names = batchText
			.split(/[\r\n,，]+/)
			.map((item) => item.trim())
			.filter(Boolean);
		if (names.length === 0) return;
		batchCreateMutation.mutate({ names });
	};

	const startEdit = (id: number, name: string) => {
		setEditingId(id);
		setEditingName(name);
	};

	const cancelEdit = () => {
		setEditingId(null);
		setEditingName("");
	};

	const saveEdit = (id: number) => {
		const trimmed = editingName.trim();
		if (!trimmed) return;
		updateMutation.mutate({ id, name: trimmed });
	};

	const visibleIds = filteredRows.map((row) => row.id);
	const selectedVisibleCount = visibleIds.filter((id) => selectedIds.has(id)).length;
	const allVisibleSelected = visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
	const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

	const toggleSelectAll = (checked: boolean) => {
		setSelectedIds((prev) => {
			const next = new Set(prev);
			for (const id of visibleIds) {
				if (checked) next.add(id);
				else next.delete(id);
			}
			return next;
		});
	};

	const toggleSelectRow = (id: number) => {
		setSelectedIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	return (
		<Stack spacing={2.5}>
			<Paper sx={{ p: 2.5 }}>
				<Stack spacing={2}>
					<Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", alignItems: "center", rowGap: 1 }}>
						<Chip label={`共 ${rows.length} 条`} size="small" />
						<Chip label={`已启用 ${enabledCount} 条`} color="success" size="small" />
						<TextField
							size="small"
							placeholder="搜索图层名..."
							value={keyword}
							onChange={(e) => setKeyword(e.target.value)}
							sx={{ minWidth: 220, ml: "auto" }}
						/>
						<Button
							variant="outlined"
							size="small"
							startIcon={<PlaylistAddOutlinedIcon fontSize="small" />}
							onClick={() => setBatchOpen(true)}
						>
							批量导入
						</Button>
						<Button
							variant="outlined"
							color="error"
							size="small"
							disabled={selectedIds.size === 0}
							loading={deleteMutation.isPending}
							startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
							onClick={() => deleteMutation.mutate({ ids: Array.from(selectedIds) })}
						>
							批量删除 ({selectedIds.size})
						</Button>
					</Stack>

					<Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
						<TextField
							size="small"
							fullWidth
							label="新增广告图层名"
							placeholder="输入需要删除的广告图层名称，回车快速添加"
							value={newName}
							onChange={(e) => setNewName(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									e.preventDefault();
									handleAddSingle();
								}
							}}
						/>
						<Button
							variant="contained"
							disabled={!newName.trim()}
							loading={createMutation.isPending}
							startIcon={<AddOutlinedIcon fontSize="small" />}
							onClick={handleAddSingle}
							sx={{ flexShrink: 0 }}
						>
							添加
						</Button>
					</Stack>
				</Stack>
			</Paper>

			{listQuery.isError && (
				<Alert severity="error">
					加载广告图层黑名单失败：{listQuery.error instanceof Error ? listQuery.error.message : "未知错误"}
				</Alert>
			)}

			<TableContainer component={Paper}>
				{listQuery.isLoading && <LinearProgress />}
				<Table size="small">
					<TableHead>
						<TableRow>
							<TableCell padding="checkbox">
								<Checkbox
									checked={allVisibleSelected}
									indeterminate={someVisibleSelected}
									onChange={(e) => toggleSelectAll(e.target.checked)}
									slotProps={{ input: { "aria-label": "全选图层名" } }}
								/>
							</TableCell>
							<TableCell>图层名</TableCell>
							<TableCell width={110}>启用状态</TableCell>
							<TableCell width={180}>更新时间</TableCell>
							<TableCell width={120} align="right">
								操作
							</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{!listQuery.isLoading && filteredRows.length === 0 ? (
							<TableRow>
								<TableCell colSpan={5} align="center" sx={{ py: 5 }}>
									<Typography variant="body2" color="text.secondary">
										{rows.length === 0 ? "暂无广告图层黑名单，请在上方添加或批量导入" : "没有匹配的图层名"}
									</Typography>
								</TableCell>
							</TableRow>
						) : (
							filteredRows.map((row) => {
								const isEditing = editingId === row.id;
								return (
									<TableRow key={row.id} hover selected={selectedIds.has(row.id)}>
										<TableCell padding="checkbox">
											<Checkbox
												checked={selectedIds.has(row.id)}
												onChange={() => toggleSelectRow(row.id)}
												slotProps={{ input: { "aria-label": `选择 ${row.name}` } }}
											/>
										</TableCell>
										<TableCell>
											{isEditing ? (
												<TextField
													size="small"
													fullWidth
													autoFocus
													value={editingName}
													onChange={(e) => setEditingName(e.target.value)}
													onKeyDown={(e) => {
														if (e.key === "Enter") saveEdit(row.id);
														if (e.key === "Escape") cancelEdit();
													}}
												/>
											) : (
												<Typography variant="body2">{row.name}</Typography>
											)}
										</TableCell>
										<TableCell>
											<Switch
												size="small"
												checked={row.enabled}
												disabled={updateMutation.isPending}
												onChange={(_e, checked) => updateMutation.mutate({ id: row.id, enabled: checked })}
											/>
										</TableCell>
										<TableCell>
											<Typography variant="caption" color="text.secondary">
												{row.updatedAt}
											</Typography>
										</TableCell>
										<TableCell align="right">
											{isEditing ? (
												<Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end" }}>
													<IconButton
														size="small"
														color="primary"
														aria-label="保存"
														disabled={!editingName.trim() || updateMutation.isPending}
														onClick={() => saveEdit(row.id)}
													>
														<CheckOutlinedIcon fontSize="small" />
													</IconButton>
													<IconButton size="small" aria-label="取消" onClick={cancelEdit}>
														<CloseOutlinedIcon fontSize="small" />
													</IconButton>
												</Stack>
											) : (
												<Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end" }}>
													<IconButton size="small" aria-label="编辑" onClick={() => startEdit(row.id, row.name)}>
														<EditOutlinedIcon fontSize="small" />
													</IconButton>
													<IconButton
														size="small"
														color="error"
														aria-label="删除"
														disabled={deleteMutation.isPending}
														onClick={() => deleteMutation.mutate({ ids: [row.id] })}
													>
														<DeleteOutlineOutlinedIcon fontSize="small" />
													</IconButton>
												</Stack>
											)}
										</TableCell>
									</TableRow>
								);
							})
						)}
					</TableBody>
				</Table>
			</TableContainer>

			<Dialog open={batchOpen} onClose={() => setBatchOpen(false)} fullWidth maxWidth="sm">
				<DialogTitle>批量导入广告图层名</DialogTitle>
				<DialogContent>
					<TextField
						autoFocus
						margin="dense"
						fullWidth
						multiline
						rows={8}
						label="图层名列表"
						placeholder="每行一个图层名，或用中英文逗号分隔；已存在的名称会自动跳过"
						value={batchText}
						onChange={(e) => setBatchText(e.target.value)}
					/>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setBatchOpen(false)}>取消</Button>
					<Button
						variant="contained"
						disabled={!batchText.trim()}
						loading={batchCreateMutation.isPending}
						onClick={handleBatchImport}
					>
						导入
					</Button>
				</DialogActions>
			</Dialog>
		</Stack>
	);
}
