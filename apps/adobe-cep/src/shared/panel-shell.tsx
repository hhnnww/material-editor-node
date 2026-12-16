import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import DeleteSweepOutlinedIcon from "@mui/icons-material/DeleteSweepOutlined";
import ErrorOutlineOutlinedIcon from "@mui/icons-material/ErrorOutlineOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";
import { Box, Chip, CssBaseline, Divider, IconButton, Stack, ThemeProvider, Tooltip, Typography } from "@mui/material";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { getHostThemeInfo, isCepEnvironment, reloadPanel, subscribeHostTheme } from "../cep/cs-interface";
import type { HostThemeInfo, PanelLogEntry } from "../cep/types";
import { createCepTheme } from "./theme";

interface PanelShellProps {
	title: string;
	hostBadge: string;
	docSummary: string;
	busy: boolean;
	logs: PanelLogEntry[];
	onRefreshDoc: () => void;
	onClearLogs: () => void;
	children: ReactNode;
}

export function PanelShell({
	title,
	hostBadge,
	docSummary,
	busy,
	logs,
	onRefreshDoc,
	onClearLogs,
	children,
}: PanelShellProps) {
	const [hostTheme, setHostTheme] = useState<HostThemeInfo>(() => getHostThemeInfo());

	useEffect(() => {
		return subscribeHostTheme(setHostTheme);
	}, []);

	const theme = useMemo(() => createCepTheme(hostTheme), [hostTheme]);
	const isPreview = !isCepEnvironment();

	return (
		<ThemeProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					minHeight: "100vh",
					display: "flex",
					flexDirection: "column",
					p: 1.5,
					gap: 1.5,
					userSelect: "none",
				}}
			>
				{/* Header */}
				<Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
					<Stack direction="row" spacing={0.75} sx={{ alignItems: "center", minWidth: 0 }}>
						<Typography variant="subtitle2" sx={{ fontWeight: "bold", whiteSpace: "nowrap" }}>
							{title}
						</Typography>
						<Chip label={hostBadge} size="small" color="primary" variant="outlined" sx={{ height: 20 }} />
						{isPreview && <Chip label="预览" size="small" variant="outlined" sx={{ height: 20 }} />}
					</Stack>
					<Stack direction="row" spacing={0.25} sx={{ alignItems: "center" }}>
						<Tooltip title="刷新当前文档信息">
							<span>
								<IconButton size="small" onClick={onRefreshDoc} disabled={busy}>
									<RefreshOutlinedIcon fontSize="small" />
								</IconButton>
							</span>
						</Tooltip>
						<Tooltip title="热重载面板 UI（免重启宿主）">
							<span>
								<IconButton size="small" onClick={reloadPanel} disabled={busy}>
									<RestartAltOutlinedIcon fontSize="small" />
								</IconButton>
							</span>
						</Tooltip>
					</Stack>
				</Stack>

				{/* Document Info Bar */}
				<Box
					sx={{
						px: 1.25,
						py: 0.75,
						borderRadius: 1,
						bgcolor: "background.paper",
						border: "1px solid",
						borderColor: "divider",
					}}
				>
					<Typography variant="caption" color="text.secondary" sx={{ display: "block", wordBreak: "break-all" }}>
						{docSummary}
					</Typography>
				</Box>

				{/* Main Actions */}
				<Stack spacing={1.25}>{children}</Stack>

				<Divider sx={{ mt: "auto" }} />

				{/* Execution Log */}
				<Box>
					<Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
						<Typography variant="caption" color="text.secondary">
							执行日志 ({logs.length})
						</Typography>
						{logs.length > 0 && (
							<Tooltip title="清空日志">
								<IconButton size="small" onClick={onClearLogs}>
									<DeleteSweepOutlinedIcon sx={{ fontSize: 16 }} />
								</IconButton>
							</Tooltip>
						)}
					</Stack>
					<Box
						sx={{
							maxHeight: 150,
							overflowY: "auto",
							borderRadius: 1,
							bgcolor: "background.paper",
							border: "1px solid",
							borderColor: "divider",
							p: 1,
							userSelect: "text",
						}}
					>
						{logs.length === 0 ? (
							<Typography variant="caption" color="text.disabled">
								暂无执行记录
							</Typography>
						) : (
							<Stack spacing={0.75}>
								{logs.map((entry) => (
									<Stack key={entry.id} direction="row" spacing={0.75} sx={{ alignItems: "flex-start" }}>
										{entry.level === "success" && (
											<CheckCircleOutlinedIcon color="success" sx={{ fontSize: 15, mt: "2px" }} />
										)}
										{entry.level === "error" && (
											<ErrorOutlineOutlinedIcon color="error" sx={{ fontSize: 15, mt: "2px" }} />
										)}
										{entry.level === "info" && <InfoOutlinedIcon color="info" sx={{ fontSize: 15, mt: "2px" }} />}
										<Box sx={{ minWidth: 0, flex: 1 }}>
											<Typography variant="caption" sx={{ display: "block", wordBreak: "break-word" }}>
												[{entry.time}] {entry.message}
											</Typography>
											{entry.details && entry.details.length > 0 && (
												<Typography
													variant="caption"
													color="text.secondary"
													sx={{ display: "block", fontSize: 11, wordBreak: "break-all" }}
												>
													{entry.details.slice(0, 3).join(" | ")}
													{entry.details.length > 3 ? ` 等共 ${entry.details.length} 项` : ""}
												</Typography>
											)}
										</Box>
									</Stack>
								))}
							</Stack>
						)}
					</Box>
				</Box>
			</Box>
		</ThemeProvider>
	);
}

export function createLogEntry(level: PanelLogEntry["level"], message: string, details?: string[]): PanelLogEntry {
	const now = new Date();
	const pad = (n: number) => String(n).padStart(2, "0");
	return {
		id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
		time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
		level,
		message,
		details,
	};
}
