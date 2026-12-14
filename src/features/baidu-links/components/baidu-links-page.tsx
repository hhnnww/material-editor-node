import { Delete02Icon, FolderLinksIcon, LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Badge } from "#/components/arc/badge/badge";
import { Button } from "#/components/arc/button/button";
import { CopyButton } from "#/components/arc/copy-button/copy-button";
import { EmptyState } from "#/components/arc/empty-state/empty-state";
import { Textarea } from "#/components/arc/textarea/textarea";
import { useToastStack } from "#/components/arc/toast-stack/toast-stack";
import { orpc } from "#/lib/orpc-client";
import { parseBaiduLinks } from "../utils/parse-baidu-links";

/**
 * 百度网盘链接批量解析与打开页面
 */
export function BaiduLinksPage() {
	const [rawText, setRawText] = useState("");
	const [openedUrls, setOpenedUrls] = useState<Set<string>>(new Set());
	const { toast } = useToastStack();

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
					type: "success",
					title: `已在浏览器打开 ${res.openedCount} 个百度网盘链接`,
				});
			},
			onError: (err) => {
				toast({
					type: "error",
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
		<div className="flex flex-col gap-6 max-w-5xl">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div className="flex items-center gap-3">
					<h1 className="text-xl font-normal">百度网盘链接提取</h1>
					<Badge tone={links.length > 0 ? "info" : "neutral"}>{links.length} 个链接</Badge>
				</div>

				<div className="flex items-center gap-2">
					<Button
						variant="primary"
						disabled={links.length === 0}
						loading={openAllMutation.isPending}
						onClick={() => {
							openAllMutation.mutate({
								urls: links.map((item) => item.url),
								delayMs: 150,
							});
						}}
					>
						<HugeiconsIcon icon={LinkSquare02Icon} size={16} strokeWidth={1.75} />
						全部打开 ({links.length})
					</Button>
					<Button variant="secondary" disabled={!rawText} onClick={handleClear}>
						<HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.75} />
						清空
					</Button>
				</div>
			</div>

			<Textarea
				label="粘贴聊天记录或发货文本"
				description="自动提取所有 pan.baidu.com 链接与提取码，自动忽略淘宝等其他链接"
				placeholder="在此粘贴包含百度网盘链接的文本..."
				rows={8}
				value={rawText}
				onChange={(e) => setRawText(e.target.value)}
			/>

			{links.length === 0 ? (
				<EmptyState
					icon={<HugeiconsIcon icon={FolderLinksIcon} size={22} strokeWidth={1.75} />}
					title="暂无解析到的百度网盘链接"
					description="将包含百度网盘分享地址的文本粘贴到上方输入框，链接会自动列出并支持点击打开或一键全部打开。"
				/>
			) : (
				<div
					className="flex flex-col divide-y overflow-hidden"
					style={{
						border: "1px solid var(--border)",
						borderRadius: "var(--radius-panel)",
						background: "var(--surface)",
						borderColor: "var(--border)",
					}}
				>
					{links.map((item, index) => {
						const isOpened = openedUrls.has(item.url);
						return (
							<div
								key={item.id}
								className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-[var(--surface-muted)]"
								style={{ borderColor: "var(--border-subtle)" }}
							>
								<div className="flex min-w-0 flex-1 items-center gap-3">
									<span
										className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums"
										style={{
											background: "var(--surface-muted)",
											color: "var(--text-muted)",
										}}
									>
										{index + 1}
									</span>

									<div className="flex min-w-0 flex-1 flex-col gap-1">
										<div className="flex flex-wrap items-center gap-2">
											<span className="text-sm font-normal" style={{ color: "var(--foreground)" }}>
												{item.title}
											</span>
											{item.pwd && (
												<Badge tone="neutral" size="sm">
													提取码 {item.pwd}
												</Badge>
											)}
											{isOpened && (
												<Badge tone="success" size="sm">
													已打开
												</Badge>
											)}
										</div>
										<a
											href={item.url}
											target="_blank"
											rel="noopener noreferrer"
											onClick={() => markOpened(item.url)}
											className="truncate text-xs underline-offset-4 hover:underline"
											style={{ color: "var(--text-secondary)" }}
										>
											{item.url}
										</a>
									</div>
								</div>

								<div className="flex shrink-0 items-center gap-2">
									<CopyButton value={item.url} label="复制" />
									<a
										href={item.url}
										target="_blank"
										rel="noopener noreferrer"
										onClick={() => markOpened(item.url)}
										className="inline-flex"
									>
										<Button variant="secondary" size="sm" type="button">
											<HugeiconsIcon icon={LinkSquare02Icon} size={15} strokeWidth={1.75} />
											打开
										</Button>
									</a>
								</div>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}
