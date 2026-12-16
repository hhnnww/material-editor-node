import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
	Alert,
	Button,
	Chip,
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

export function AdTextReplacementsPanel() {
	const queryClient = useQueryClient();
	const { toast } = useToast();

	const [ori, setOri] = useState("");
	const [dst, setDst] = useState("");
	const [keyword, setKeyword] = useState("");
	const [editingId, setEditingId] = useState<number | null>(null);
	const [editingOri, setEditingOri] = useState("");
	const [editingDst, setEditingDst] = useState("");

	const listQuery = useQuery(orpc.adRules.listTextReplacements.queryOptions());
	const rows = listQuery.data ?? [];

	const filteredRows = useMemo(() => {
		const q = keyword.trim().toLowerCase();
		if (!q) return rows;
		return rows.filter((row) => row.ori.toLowerCase().includes(q) || row.dst.toLowerCase().includes(q));
	}, [rows, keyword]);

	const enabledCount = useMemo(() => rows.filter((row) => row.enabled).length, [rows]);

	const refreshList = async () => {
		await queryClient.invalidateQueries({ queryKey: orpc.adRules.listTextReplacements.key() });
	};

	const showError = (title: string, err: unknown) => {
		toast({
			severity: "error",
			title,
			description: err instanceof Error ? err.message : "操作失败，请重试",
		});
	};

	const createMutation = useMutation(
		orpc.adRules.createTextReplacement.mutationOptions({
			onSuccess: async (created) => {
				setOri("");
				setDst("");
				await refreshList();
				toast({ severity: "success", title: `已添加替换规则「${created.ori}」` });
			},
			onError: (err) => showError("添加失败", err),
		}),
	);

	const updateMutation = useMutation(
		orpc.adRules.updateTextReplacement.mutationOptions({
			onSuccess: async () => {
				setEditingId(null);
				setEditingOri("");
				setEditingDst("");
				await refreshList();
				toast({ severity: "success", title: "已更新文字替换规则" });
			},
			onError: (err) => showError("更新失败", err),
		}),
	);

	const deleteMutation = useMutation(
		orpc.adRules.deleteTextReplacement.mutationOptions({
			onSuccess: async () => {
				await refreshList();
				toast({ severity: "success", title: "已删除文字替换规则" });
			},
			onError: (err) => showError("删除失败", err),
		}),
	);

	const handleAdd = () => {
		const trimmedOri = ori.trim();
		if (!trimmedOri) return;
		createMutation.mutate({ ori: trimmedOri, dst: dst.trim() });
	};

	const startEdit = (id: number, currentOri: string, currentDst: string) => {
		setEditingId(id);
		setEditingOri(currentOri);
		setEditingDst(currentDst);
	};

	const cancelEdit = () => {
		setEditingId(null);
		setEditingOri("");
		setEditingDst("");
	};

	const saveEdit = (id: number) => {
		const trimmedOri = editingOri.trim();
		if (!trimmedOri) return;
		updateMutation.mutate({ id, ori: trimmedOri, dst: editingDst.trim() });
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
							placeholder="搜索原关键词或目标文本..."
							value={keyword}
							onChange={(e) => setKeyword(e.target.value)}
							sx={{ minWidth: 240, ml: "auto" }}
						/>
					</Stack>

					<Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
						<TextField
							size="small"
							fullWidth
							label="原关键词"
							placeholder="需要匹配并替换的广告词"
							value={ori}
							onChange={(e) => setOri(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									e.preventDefault();
									handleAdd();
								}
							}}
						/>
						<TextField
							size="small"
							fullWidth
							label="替换为"
							placeholder="留空表示直接删除原关键词"
							value={dst}
							onChange={(e) => setDst(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									e.preventDefault();
									handleAdd();
								}
							}}
						/>
						<Button
							variant="contained"
							disabled={!ori.trim()}
							loading={createMutation.isPending}
							startIcon={<AddOutlinedIcon fontSize="small" />}
							onClick={handleAdd}
							sx={{ flexShrink: 0 }}
						>
							添加规则
						</Button>
					</Stack>
				</Stack>
			</Paper>

			{listQuery.isError && (
				<Alert severity="error">
					加载文字替换规则失败：{listQuery.error instanceof Error ? listQuery.error.message : "未知错误"}
				</Alert>
			)}

			<TableContainer component={Paper}>
				{listQuery.isLoading && <LinearProgress />}
				<Table size="small">
					<TableHead>
						<TableRow>
							<TableCell>原关键词</TableCell>
							<TableCell>替换为</TableCell>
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
										{rows.length === 0 ? "暂无文字关键词替换规则，请在上方添加" : "没有匹配的替换规则"}
									</Typography>
								</TableCell>
							</TableRow>
						) : (
							filteredRows.map((row) => {
								const isEditing = editingId === row.id;
								return (
									<TableRow key={row.id} hover>
										<TableCell>
											{isEditing ? (
												<TextField
													size="small"
													fullWidth
													autoFocus
													value={editingOri}
													onChange={(e) => setEditingOri(e.target.value)}
													onKeyDown={(e) => {
														if (e.key === "Enter") saveEdit(row.id);
														if (e.key === "Escape") cancelEdit();
													}}
												/>
											) : (
												<Typography variant="body2">{row.ori}</Typography>
											)}
										</TableCell>
										<TableCell>
											{isEditing ? (
												<TextField
													size="small"
													fullWidth
													placeholder="留空表示清空"
													value={editingDst}
													onChange={(e) => setEditingDst(e.target.value)}
													onKeyDown={(e) => {
														if (e.key === "Enter") saveEdit(row.id);
														if (e.key === "Escape") cancelEdit();
													}}
												/>
											) : row.dst ? (
												<Typography variant="body2">{row.dst}</Typography>
											) : (
												<Chip label="清空" size="small" variant="outlined" />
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
														disabled={!editingOri.trim() || updateMutation.isPending}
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
													<IconButton
														size="small"
														aria-label="编辑"
														onClick={() => startEdit(row.id, row.ori, row.dst)}
													>
														<EditOutlinedIcon fontSize="small" />
													</IconButton>
													<IconButton
														size="small"
														color="error"
														aria-label="删除"
														disabled={deleteMutation.isPending}
														onClick={() => deleteMutation.mutate({ id: row.id })}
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
		</Stack>
	);
}
