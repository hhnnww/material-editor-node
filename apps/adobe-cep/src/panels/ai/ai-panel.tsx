import CropFreeOutlinedIcon from "@mui/icons-material/CropFreeOutlined";
import ExitToAppOutlinedIcon from "@mui/icons-material/ExitToAppOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import { Box, Button, FormControlLabel, Stack, Switch, TextField, Typography } from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { evalHostMethod } from "../../cep/cs-interface";
import type { AiArtboardResultData, AiDocumentInfo, AiExportResultData, PanelLogEntry } from "../../cep/types";
import { createLogEntry, PanelShell } from "../../shared/panel-shell";

const AI_NS = "$._MATERIAL_CEP_AI";

export function AiPanel() {
	const [busy, setBusy] = useState(false);
	const [minShortestEdge, setMinShortestEdge] = useState(1500);
	const [convertEpsToAi, setConvertEpsToAi] = useState(true);
	const [docSummary, setDocSummary] = useState("点击右上角刷新以读取当前 AI 文档");
	const [logs, setLogs] = useState<PanelLogEntry[]>([]);

	const appendLog = useCallback((entry: PanelLogEntry) => {
		setLogs((prev) => [entry, ...prev].slice(0, 30));
	}, []);

	const refreshDoc = useCallback(async () => {
		const res = await evalHostMethod<AiDocumentInfo>(AI_NS, "getDocumentInfo");
		if (!res.ok) {
			setDocSummary(res.message);
			return;
		}
		if (!res.data || !res.data.hasDocument) {
			setDocSummary("当前未打开 Illustrator 文档");
			return;
		}
		const { name, artboardCount, selectionCount, colorSpace, saved } = res.data;
		setDocSummary(
			`${name} · ${artboardCount} 画板 · 已选 ${selectionCount} 项 · ${colorSpace}${saved ? "" : "（未保存）"}`,
		);
	}, []);

	useEffect(() => {
		void refreshDoc();
	}, [refreshDoc]);

	const runAddArtboard = async () => {
		setBusy(true);
		try {
			const res = await evalHostMethod<AiArtboardResultData>(AI_NS, "addArtboardFromSelection");
			appendLog(createLogEntry(res.ok ? "success" : "error", res.message));
			await refreshDoc();
		} finally {
			setBusy(false);
		}
	};

	const runExportArtboards = async (closeAfterExport: boolean) => {
		setBusy(true);
		try {
			const safeMinEdge = Number.isFinite(minShortestEdge) && minShortestEdge > 0 ? Math.round(minShortestEdge) : 1500;
			const res = await evalHostMethod<AiExportResultData>(AI_NS, "exportArtboardsPng", [
				safeMinEdge,
				convertEpsToAi,
				closeAfterExport,
			]);
			appendLog(createLogEntry(res.ok ? "success" : "error", res.message, res.data?.files));
			await refreshDoc();
		} finally {
			setBusy(false);
		}
	};

	return (
		<PanelShell
			title="小夕素材助手"
			hostBadge="AI"
			docSummary={docSummary}
			busy={busy}
			logs={logs}
			onRefreshDoc={() => void refreshDoc()}
			onClearLogs={() => setLogs([])}
		>
			{/* Quick Artboard Action */}
			<Button
				variant="contained"
				fullWidth
				disabled={busy}
				startIcon={<CropFreeOutlinedIcon />}
				onClick={() => void runAddArtboard()}
			>
				选中对象创建画板
			</Button>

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
					画板导出参数
				</Typography>
				<Stack spacing={1}>
					<TextField
						label="最短边下限 (px)"
						type="number"
						size="small"
						fullWidth
						value={minShortestEdge}
						disabled={busy}
						onChange={(e) => setMinShortestEdge(Number(e.target.value))}
					/>
					<FormControlLabel
						control={
							<Switch
								size="small"
								checked={convertEpsToAi}
								disabled={busy}
								onChange={(e) => setConvertEpsToAi(e.target.checked)}
							/>
						}
						label={<Typography variant="caption">EPS 自动另存为 AI 并删除原文件</Typography>}
					/>
				</Stack>
			</Box>

			{/* Export Actions */}
			<Button
				variant="contained"
				color="secondary"
				fullWidth
				disabled={busy}
				startIcon={<ExitToAppOutlinedIcon />}
				onClick={() => void runExportArtboards(true)}
			>
				导出全部画板 PNG 并关闭
			</Button>

			<Button
				variant="outlined"
				fullWidth
				disabled={busy}
				startIcon={<ImageOutlinedIcon />}
				onClick={() => void runExportArtboards(false)}
			>
				导出全部画板 PNG（保留文档）
			</Button>
		</PanelShell>
	);
}
