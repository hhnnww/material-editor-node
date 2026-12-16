import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Link from "@mui/material/Link";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemAvatar from "@mui/material/ListItemAvatar";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useMutation } from "@tanstack/react-query";
import { Fragment, useMemo, useState } from "react";
import { useToast } from "#/components/mui/toast-provider";
import { orpc } from "#/lib/orpc-client";
import { parseBaiduLinks } from "../utils/parse-baidu-links";

function CopyUrlButton({ value }: { value: string }) {
	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		await navigator.clipboard.writeText(value);
		setCopied(true);
		window.setTimeout(() => {
			setCopied(false);
		}, 1500);
	};

	return (
		<Button
			variant="outlined"
			size="small"
			color={copied ? "success" : "primary"}
			startIcon={copied ? <CheckOutlinedIcon fontSize="small" /> : <ContentCopyOutlinedIcon fontSize="small" />}
			onClick={() => {
				void handleCopy();
			}}
		>
			{copied ? "已复制" : "复制"}
		</Button>
	);
}

/**
 * 百度网盘链接批量解析与打开页面
 */
export function BaiduLinksPage() {
	const [rawText, setRawText] = useState("");
	const [openedUrls, setOpenedUrls] = useState<Set<string>>(new Set());
	const { toast } = useToast();

	const links = useMemo(() => parseBaiduLinks(rawText), [rawText]);

	const openAllMutation = useMutation(
		orpc.baidu.openLinks.mutationOptions({
			onSuccess: (res, variables) => {
				setOpenedUrls((prev) => {
					const next = new Set(prev);
					for (const u of variables.urls) next.add(u);
					return next;
				});
				toast({
					severity: "success",
					title: `已在浏览器打开 ${res.openedCount} 个百度网盘链接`,
				});
			},
			onError: (err) => {
				toast({
					severity: "error",
					title: "批量打开失败",
					description: err instanceof Error ? err.message : "请检查链接格式",
				});
			},
		}),
	);

	const markOpened = (url: string) => {
		setOpenedUrls((prev) => {
			if (prev.has(url)) return prev;
			const next = new Set(prev);
			next.add(url);
			return next;
		});
	};

	const handleClear = () => {
		setRawText("");
		setOpenedUrls(new Set());
	};

	return (
		<Stack spacing={3}>
			<Stack
				direction="row"
				spacing={2}
				sx={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", rowGap: 2 }}
			>
				<Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
					<Typography variant="h5">百度网盘链接提取</Typography>
					<Chip label={`${links.length} 个链接`} color={links.length > 0 ? "info" : "default"} size="small" />
				</Stack>

				<Stack direction="row" spacing={1.5}>
					<Button
						variant="contained"
						disabled={links.length === 0}
						loading={openAllMutation.isPending}
						loadingPosition="start"
						startIcon={<OpenInNewOutlinedIcon fontSize="small" />}
						onClick={() => {
							openAllMutation.mutate({
								urls: links.map((item) => item.url),
								delayMs: 150,
							});
						}}
					>
						全部打开 ({links.length})
					</Button>
					<Button
						variant="outlined"
						disabled={!rawText}
						startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
						onClick={handleClear}
					>
						清空
					</Button>
				</Stack>
			</Stack>

			<TextField
				label="粘贴聊天记录或发货文本"
				helperText="自动提取所有 pan.baidu.com 链接与提取码，自动忽略淘宝等其他链接"
				placeholder="在此粘贴包含百度网盘链接的文本..."
				multiline
				rows={8}
				fullWidth
				value={rawText}
				onChange={(e) => setRawText(e.target.value)}
			/>

			{links.length === 0 ? (
				<Paper sx={{ p: 4 }}>
					<Stack spacing={1.5} sx={{ alignItems: "center", textAlign: "center" }}>
						<Avatar>
							<FolderOpenOutlinedIcon />
						</Avatar>
						<Typography variant="subtitle1">暂无解析到的百度网盘链接</Typography>
						<Typography variant="body2" color="text.secondary">
							将包含百度网盘分享地址的文本粘贴到上方输入框，链接会自动列出并支持点击打开或一键全部打开。
						</Typography>
					</Stack>
				</Paper>
			) : (
				<Paper>
					<List disablePadding>
						{links.map((item, index) => {
							const isOpened = openedUrls.has(item.url);
							return (
								<Fragment key={item.id}>
									{index > 0 && <Divider />}
									<ListItem
										secondaryAction={
											<Stack direction="row" spacing={1}>
												<CopyUrlButton value={item.url} />
												<Button
													component="a"
													href={item.url}
													target="_blank"
													rel="noopener noreferrer"
													onClick={() => markOpened(item.url)}
													variant="outlined"
													size="small"
													startIcon={<OpenInNewOutlinedIcon fontSize="small" />}
												>
													打开
												</Button>
											</Stack>
										}
									>
										<ListItemAvatar>
											<Avatar>{index + 1}</Avatar>
										</ListItemAvatar>
										<ListItemText
											primary={
												<Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", alignItems: "center" }}>
													<Typography variant="body2" component="span">
														{item.title}
													</Typography>
													{item.pwd && <Chip label={`提取码 ${item.pwd}`} size="small" />}
													{isOpened && <Chip label="已打开" size="small" color="success" />}
												</Stack>
											}
											secondary={
												<Link
													href={item.url}
													target="_blank"
													rel="noopener noreferrer"
													underline="hover"
													onClick={() => markOpened(item.url)}
												>
													{item.url}
												</Link>
											}
											slotProps={{
												secondary: {
													noWrap: true,
												},
											}}
										/>
									</ListItem>
								</Fragment>
							);
						})}
					</List>
				</Paper>
			)}
		</Stack>
	);
}
