import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import { ThemeProvider } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
	Check,
	ChevronDown,
	ChevronUp,
	Copy,
	RefreshCw,
	RotateCcw,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { M3, muiTheme } from "@/utils/theme";
import {
	copyTaobaoDetailHtml,
	getTaobaoImageList,
	type TaobaoImageItem,
} from "./hand_pic";

function makeSignature(items: TaobaoImageItem[]) {
	return items.map((x) => `${x.num ?? ""}|${x.name}|${x.img}`).join("\n");
}

export function TaobaoPicPanel() {
	const [images, setImages] = useState<TaobaoImageItem[]>([]);
	const [collapsed, setCollapsed] = useState(false);
	const [copied, setCopied] = useState(false);
	const panelRef = useRef<HTMLDivElement | null>(null);
	const lastSigRef = useRef("");
	const copyTimerRef = useRef<number | null>(null);

	const syncList = useCallback(() => {
		const next = getTaobaoImageList();
		const sig = makeSignature(next);
		if (sig !== lastSigRef.current) {
			lastSigRef.current = sig;
			setImages(next);
		}
	}, []);

	useEffect(() => {
		syncList();

		let debounceId: number | null = null;
		const observer = new MutationObserver((records) => {
			const panelNode = panelRef.current;
			const hasExternalChange = records.some(
				(r) => !panelNode || !panelNode.contains(r.target),
			);
			if (!hasExternalChange) return;

			if (debounceId !== null) {
				window.clearTimeout(debounceId);
			}
			debounceId = window.setTimeout(syncList, 250);
		});

		observer.observe(document.body, {
			childList: true,
			subtree: true,
		});

		return () => {
			observer.disconnect();
			if (debounceId !== null) {
				window.clearTimeout(debounceId);
			}
			if (copyTimerRef.current !== null) {
				window.clearTimeout(copyTimerRef.current);
			}
		};
	}, [syncList]);

	const handleCopy = async () => {
		if (images.length === 0) return;
		await copyTaobaoDetailHtml(images);
		setCopied(true);
		if (copyTimerRef.current !== null) {
			window.clearTimeout(copyTimerRef.current);
		}
		copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
	};

	const handleReloadExtension = () => {
		browser.runtime.sendMessage({ type: "reload_extension" }).catch(() => {
			// 若旧脚本已失效，至少刷新当前页面以注入新版脚本
			window.location.reload();
		});
	};

	const iconBtnSx = {
		color: M3.onSurfaceVariant,
		width: 34,
		height: 34,
		borderRadius: "50%",
		transition: "background-color 150ms ease, color 150ms ease",
		"&:hover": {
			bgcolor: "rgba(68, 71, 70, 0.08)",
			color: M3.onSurface,
		},
	};

	if (collapsed) {
		return (
			<ThemeProvider theme={muiTheme}>
				<Box
				ref={panelRef}
				sx={{
					position: "fixed",
					right: "20px",
					bottom: "20px",
					zIndex: 2147483647,
					fontFamily: M3.fontFamily,
				}}
			>
				<Paper
					elevation={0}
					sx={{
						display: "flex",
						alignItems: "center",
						gap: 1.25,
						pl: 2,
						pr: 1,
						py: 0.875,
						borderRadius: "9999px",
						border: `1px solid ${M3.outlineVariant}`,
						bgcolor: M3.surfaceContainer,
						boxShadow:
							"0 1px 3px rgba(0, 0, 0, 0.12), 0 6px 16px rgba(11, 87, 208, 0.12)",
					}}
				>
					<Typography
						variant="body2"
						sx={{
							fontFamily: M3.fontFamily,
							fontWeight: 500,
							fontSize: "14px",
							color: M3.onSurface,
						}}
					>
						图片列表
					</Typography>
					<Box
						sx={{
							px: 1,
							py: 0.25,
							borderRadius: "9999px",
							bgcolor: M3.primaryContainer,
							color: M3.onPrimaryContainer,
							fontSize: "12px",
							fontWeight: 500,
							lineHeight: 1.4,
						}}
					>
						{images.length}
					</Box>
					<Button
						size="small"
						variant="contained"
						disableElevation
						disabled={images.length === 0}
						onClick={handleCopy}
						sx={{
							fontFamily: M3.fontFamily,
							textTransform: "none",
							borderRadius: "9999px",
							minWidth: "auto",
							px: 1.75,
							height: 32,
							fontSize: "12px",
							fontWeight: 500,
							bgcolor: copied ? M3.successContainer : M3.primary,
							color: copied ? M3.onSuccessContainer : "#FFFFFF",
							"&:hover": {
								bgcolor: copied ? M3.successContainer : M3.primaryHover,
							},
						}}
					>
						{copied ? "已复制" : "Make XQ"}
					</Button>
					<Tooltip title="展开面板">
						<IconButton
							size="small"
							onClick={() => setCollapsed(false)}
							sx={iconBtnSx}
						>
							<ChevronUp size={18} />
						</IconButton>
					</Tooltip>
				</Paper>
			</Box>
			</ThemeProvider>
		);
	}

	return (
		<ThemeProvider theme={muiTheme}>
		<Box
			ref={panelRef}
			sx={{
				position: "fixed",
				right: "20px",
				bottom: "20px",
				zIndex: 2147483647,
				width: "440px",
				maxWidth: "calc(100vw - 40px)",
				fontFamily: M3.fontFamily,
			}}
		>
			<Paper
				elevation={0}
				sx={{
					borderRadius: "24px",
					overflow: "hidden",
					border: `1px solid ${M3.outlineVariant}`,
					bgcolor: M3.surfaceContainerLow,
					boxShadow:
						"0 2px 6px rgba(0, 0, 0, 0.08), 0 10px 28px rgba(15, 23, 42, 0.14)",
					display: "flex",
					flexDirection: "column",
				}}
			>
				{/* M3 Top App Bar */}
				<Box
					sx={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						pl: 2.5,
						pr: 1.5,
						py: 1.5,
						bgcolor: M3.surfaceContainerLow,
					}}
				>
					<Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
						<Typography
							variant="subtitle1"
							sx={{
								fontFamily: M3.fontFamily,
								fontWeight: 500,
								fontSize: "16px",
								letterSpacing: "0.1px",
								color: M3.onSurface,
							}}
						>
							图片列表
						</Typography>
						<Box
							sx={{
								px: 1.25,
								py: 0.25,
								borderRadius: "9999px",
								bgcolor: M3.primaryContainer,
								color: M3.onPrimaryContainer,
								fontSize: "12px",
								fontWeight: 500,
								lineHeight: 1.5,
							}}
						>
							共 {images.length} 张
						</Box>
					</Box>
					<Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
						<Tooltip title="刷新列表">
							<IconButton size="small" onClick={syncList} sx={iconBtnSx}>
								<RefreshCw size={16} />
							</IconButton>
						</Tooltip>
						<Tooltip title="重载插件并刷新页面">
							<IconButton
								size="small"
								onClick={handleReloadExtension}
								sx={iconBtnSx}
							>
								<RotateCcw size={16} />
							</IconButton>
						</Tooltip>
						<Tooltip title="收起面板">
							<IconButton
								size="small"
								onClick={() => setCollapsed(true)}
								sx={iconBtnSx}
							>
								<ChevronDown size={18} />
							</IconButton>
						</Tooltip>
					</Box>
				</Box>

				{/* M3 Surface List Card */}
				<Box
					sx={{
						mx: 1.5,
						borderRadius: "16px",
						bgcolor: M3.surfaceContainerLowest,
						border: `1px solid ${M3.divider}`,
						overflow: "hidden",
					}}
				>
					<Box
						sx={{
							maxHeight: "328px",
							overflowY: "auto",
							"&::-webkit-scrollbar": {
								width: "6px",
							},
							"&::-webkit-scrollbar-track": {
								background: "transparent",
							},
							"&::-webkit-scrollbar-thumb": {
								backgroundColor: "#C4C7C5",
								borderRadius: "9999px",
							},
							"&::-webkit-scrollbar-thumb:hover": {
								backgroundColor: "#8E918F",
							},
						}}
					>
						{images.length === 0 ? (
							<Box
								sx={{
									py: 5,
									px: 2,
									textAlign: "center",
									color: M3.onSurfaceVariant,
								}}
							>
								<Typography
									variant="body2"
									sx={{
										fontFamily: M3.fontFamily,
										mb: 1.5,
										fontSize: "13px",
									}}
								>
									当前页面未检测到图片列表
								</Typography>
								<Button
									size="small"
									variant="outlined"
									onClick={syncList}
									sx={{
										fontFamily: M3.fontFamily,
										textTransform: "none",
										borderRadius: "9999px",
										borderColor: M3.outlineVariant,
										color: M3.primary,
										px: 2,
										"&:hover": {
											borderColor: M3.primary,
											bgcolor: "rgba(103, 80, 164, 0.08)",
										},
									}}
								>
									重新获取
								</Button>
							</Box>
						) : (
							<Box
								component="table"
								sx={{
									width: "100%",
									borderCollapse: "collapse",
									fontSize: "13px",
									tableLayout: "fixed",
									fontFamily: M3.fontFamily,
								}}
							>
								<thead>
									<Box
										component="tr"
										sx={{
											bgcolor: M3.surfaceContainer,
											borderBottom: `1px solid ${M3.divider}`,
											position: "sticky",
											top: 0,
											zIndex: 1,
										}}
									>
										<Box
											component="th"
											sx={{
												width: "60px",
												py: 1.125,
												px: 1,
												textAlign: "center",
												color: M3.onSurfaceVariant,
												fontWeight: 500,
												fontSize: "12px",
												letterSpacing: "0.2px",
											}}
										>
											序号
										</Box>
										<Box
											component="th"
											sx={{
												width: "68px",
												py: 1.125,
												px: 1,
												textAlign: "center",
												color: M3.onSurfaceVariant,
												fontWeight: 500,
												fontSize: "12px",
												letterSpacing: "0.2px",
											}}
										>
											预览
										</Box>
										<Box
											component="th"
											sx={{
												py: 1.125,
												px: 1.5,
												textAlign: "left",
												color: M3.onSurfaceVariant,
												fontWeight: 500,
												fontSize: "12px",
												letterSpacing: "0.2px",
											}}
										>
											图片名称
										</Box>
									</Box>
								</thead>
								<tbody>
									{images.map((item, idx) => (
										<Box
											component="tr"
											key={`${item.img}-${idx}`}
											sx={{
												borderBottom:
													idx === images.length - 1
														? "none"
														: `1px solid ${M3.divider}`,
												transition: "background-color 120ms ease",
												"&:hover": {
													bgcolor: M3.surfaceContainerLow,
												},
											}}
										>
											<Box
												component="td"
												sx={{
													py: 1,
													px: 1,
													textAlign: "center",
												}}
											>
												<Box
													component="span"
													sx={{
														display: "inline-flex",
														alignItems: "center",
														justifyContent: "center",
														minWidth: "26px",
														height: "24px",
														px: 0.75,
														borderRadius: "9999px",
														bgcolor: M3.surfaceContainerHigh,
														color: M3.onPrimaryContainer,
														fontSize: "12px",
														fontWeight: 500,
													}}
												>
													{item.num ?? "-"}
												</Box>
											</Box>
											<Box
												component="td"
												sx={{ py: 1, px: 1, textAlign: "center" }}
											>
												<Box
													component="a"
													href={item.img}
													target="_blank"
													rel="noreferrer"
													title="点击查看大图"
													sx={{
														display: "inline-block",
														lineHeight: 0,
														borderRadius: "10px",
														overflow: "hidden",
														border: `1px solid ${M3.outlineVariant}`,
														transition: "transform 150ms ease",
														"&:hover": {
															transform: "scale(1.06)",
														},
													}}
												>
													<img
														src={item.thumb}
														alt={item.name}
														style={{
															width: "40px",
															height: "40px",
															objectFit: "cover",
															display: "block",
														}}
													/>
												</Box>
											</Box>
											<Box
												component="td"
												title={item.name}
												sx={{
													py: 1,
													px: 1.5,
													color: M3.onSurface,
													fontWeight: 400,
													fontSize: "13px",
													overflow: "hidden",
													textOverflow: "ellipsis",
													whiteSpace: "nowrap",
												}}
											>
												{item.name}
											</Box>
										</Box>
									))}
								</tbody>
							</Box>
						)}
					</Box>
				</Box>

				{/* M3 Bottom Action Bar */}
				<Box
					sx={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						px: 2.25,
						py: 1.5,
						bgcolor: M3.surfaceContainerLow,
					}}
				>
					<Typography
						variant="caption"
						sx={{
							fontFamily: M3.fontFamily,
							fontSize: "12px",
							color: copied ? M3.onSuccessContainer : M3.onSurfaceVariant,
							fontWeight: copied ? 500 : 400,
						}}
					>
						{copied ? "详情 HTML 已复制到剪贴板" : "已按序号升序排列"}
					</Typography>
					<Button
						size="small"
						variant="contained"
						disableElevation
						disabled={images.length === 0}
						startIcon={copied ? <Check size={15} /> : <Copy size={15} />}
						onClick={handleCopy}
						sx={{
							fontFamily: M3.fontFamily,
							textTransform: "none",
							borderRadius: "9999px",
							height: "36px",
							px: 2.25,
							fontSize: "13px",
							fontWeight: 500,
							letterSpacing: "0.1px",
							bgcolor: copied ? M3.successContainer : M3.primary,
							color: copied ? M3.onSuccessContainer : "#FFFFFF",
							transition:
								"background-color 150ms ease, box-shadow 150ms ease",
							"&:hover": {
								bgcolor: copied ? M3.successContainer : M3.primaryHover,
								boxShadow: "0 1px 3px rgba(103, 80, 164, 0.3)",
							},
							"&.Mui-disabled": {
								bgcolor: "rgba(31, 31, 31, 0.12)",
								color: "rgba(31, 31, 31, 0.38)",
							},
						}}
					>
						{copied ? "已复制" : "Make XQ"}
					</Button>
				</Box>
			</Paper>
		</Box>
		</ThemeProvider>
	);
}
