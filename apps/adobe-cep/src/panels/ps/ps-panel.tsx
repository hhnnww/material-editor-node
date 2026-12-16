import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import ExitToAppOutlinedIcon from "@mui/icons-material/ExitToAppOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import { Box, Button, FormControlLabel, Stack, Switch, TextField, Typography } from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { evalHostMethod } from "../../cep/cs-interface";
import type { PanelLogEntry, PsDocumentInfo, PsExportResultData } from "../../cep/types";
import { createLogEntry, PanelShell } from "../../shared/panel-shell";

const PS_NS = "$._MATERIAL_CEP_PS";

export function PsPanel() {
	const [busy, setBusy] = useState(false);
	const [maxEdge, setMaxEdge] = useState(2500);
	const [trimTransparent, setTrimTransparent] = useState(true);
	const [docSummary, setDocSummary] = useState("点击右上角刷新以读取当前 PSD 文档");
	const [logs, setLogs] = useState<PanelLogEntry[]>([]);

	const appendLog = useCallback((entry: PanelLogEntry) => {
		setLogs((prev) => [entry, ...prev].slice(0, 30));
	}, []);

	const refreshDoc = useCallback(async () => {
		const res = await evalHostMethod<PsDocumentInfo>(PS_NS, "getDocumentInfo");
		if (!res.ok) {
			setDocSummary(res.message);
			return;
		}
		if (!res.data || !res.data.hasDocument) {
			setDocSummary("当前未打开 PSD 文档");
			return;
		}
		const { name, width, height, layerCount, saved } = res.data;
		setDocSummary(`${name} · ${width}×${height}px · ${layerCount} 顶层图层${saved ? "" : "（未保存）"}`);
	}, []);

	useEffect(() => {
		void refreshDoc();
	}, [refreshDoc]);

	const runExportPreview = async (overwrite: boolean, closeAfterExport: boolean) => {
		setBusy(true);
		try {
			const safeMaxEdge = Number.isFinite(maxEdge) && maxEdge > 0 ? Math.round(maxEdge) : 2500;
			const res = await evalHostMethod<PsExportResultData>(PS_NS, "exportPreviewPng", [
				safeMaxEdge,
				trimTransparent,
				overwrite,
				closeAfterExport,
			]);
			appendLog(createLogEntry(res.ok ? "success" : "error", res.message, res.data?.files));
			await refreshDoc();
		} finally {
			setBusy(false);
		}
	};

	const runExportRootLayers = async () => {
		setBusy(true);
		try {
			const res = await evalHostMethod<PsExportResultData>(PS_NS, "exportRootLayers");
			appendLog(createLogEntry(res.ok ? "success" : "error", res.message, res.data?.files));
			await refreshDoc();
		} finally {
			setBusy(false);
		}
	};

	return (
		<PanelShell
			title="小夕素材助手"
			hostBadge="PS"
			docSummary={docSummary}
			busy={busy}
			logs={logs}
			onRefreshDoc={() => void refreshDoc()}
			onClearLogs={() => setLogs([])}
		>
			{/* Export Options */}
			<Box
				sx={{
					p: 1.25,
					borderRadius: 1,
					bgcolor: "background.paper",
					border: "1px solid",
					borderColor: "divider",
				}}
			>
				<Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
					导出参数
				</Typography>
				<Stack spacing={1}>
					<TextField
						label="最长边上限 (px)"
						type="number"
						size="small"
						fullWidth
						value={maxEdge}
						disabled={busy}
						onChange={(e) => setMaxEdge(Number(e.target.value))}
					/>
					<FormControlLabel
						control={
							<Switch
								size="small"
								checked={trimTransparent}
								disabled={busy}
								onChange={(e) => setTrimTransparent(e.target.checked)}
							/>
						}
						label={<Typography variant="caption">导出前自动裁切透明边缘</Typography>}
					/>
				</Stack>
			</Box>

			{/* Action Buttons */}
			<Button
				variant="contained"
				fullWidth
				disabled={busy}
				startIcon={<ExitToAppOutlinedIcon />}
				onClick={() => void runExportPreview(true, true)}
			>
				导出预览 PNG 并关闭（覆盖）
			</Button>

			<Button
				variant="outlined"
				fullWidth
				disabled={busy}
				startIcon={<DownloadOutlinedIcon />}
				onClick={() => void runExportPreview(false, false)}
			>
				导出预览 PNG（保留文档/递增编号）
			</Button>

			<Button
				variant="outlined"
				fullWidth
				disabled={busy}
				startIcon={<LayersOutlinedIcon />}
				onClick={() => void runExportRootLayers()}
			>
				导出全部顶层可见图层
			</Button>
		</PanelShell>
	);
}
