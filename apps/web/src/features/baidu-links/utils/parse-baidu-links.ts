export interface BaiduLinkItem {
	id: string;
	/** 识别到的文件名或订单编号（如 05322） */
	title: string;
	/** 最终打开的完整链接（若原链接缺少 pwd 且附近有提取码则自动补全） */
	url: string;
	/** 提取码（如有） */
	pwd?: string;
}

const BAIDU_URL_REGEX = /https?:\/\/pan\.baidu\.com\/(?:s\/[A-Za-z0-9_-]+|share\/init)(?:\?[^\s"'<>）)]*)?/gi;
const PWD_REGEX = /提取码\s*[:：]\s*([A-Za-z0-9]{4})/i;
const TITLE_FILE_REGEX = /通过网盘分享的文件\s*[:：]\s*(.+)/;
const TITLE_NO_REGEX = /NO\s*[:：]\s*([A-Za-z0-9_-]+)/i;

/**
 * 从任意聊天记录或发货文本中提取全部百度网盘分享链接
 *
 * - 仅提取 pan.baidu.com 分享链接，自动忽略淘宝等无关链接
 * - 自动识别对应的文件名称/编号及 4 位提取码
 * - 若原链接缺少 ?pwd= 参数但相邻行存在提取码，自动拼接 ?pwd=XXXX
 * - 自动按最终 URL 去重并保持原顺序
 */
export function parseBaiduLinks(text: string): BaiduLinkItem[] {
	if (!text.trim()) return [];

	const lines = text.split(/\r?\n/);
	const seen = new Set<string>();
	const results: BaiduLinkItem[] = [];

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const matches = line.match(BAIDU_URL_REGEX);
		if (!matches) continue;

		for (const rawMatch of matches) {
			const cleanedRaw = rawMatch.replace(/[.,;!?，。；！？]+$/, "");

			// 尝试从 URL 中读取 pwd
			let pwd: string | undefined;
			let finalUrl = cleanedRaw;
			try {
				const parsed = new URL(cleanedRaw);
				const urlPwd = parsed.searchParams.get("pwd");
				if (urlPwd) {
					pwd = urlPwd;
				} else {
					// 在当前行及后续 2 行内查找提取码
					const nearbyText = lines.slice(i, i + 3).join(" ");
					const pwdMatch = nearbyText.match(PWD_REGEX);
					if (pwdMatch?.[1]) {
						pwd = pwdMatch[1];
						parsed.searchParams.set("pwd", pwd);
						finalUrl = parsed.toString();
					}
				}
			} catch {
				// URL 解析失败时回退为原始链接
			}

			if (seen.has(finalUrl)) continue;
			seen.add(finalUrl);

			// 向上最多 5 行寻找文件名或 NO 编号
			let title = "";
			for (let j = i; j >= Math.max(0, i - 5); j--) {
				const prevLine = lines[j];
				const fileMatch = prevLine.match(TITLE_FILE_REGEX);
				if (fileMatch?.[1]) {
					title = fileMatch[1].trim();
					break;
				}
				const noMatch = prevLine.match(TITLE_NO_REGEX);
				if (noMatch?.[1]) {
					title = noMatch[1].trim();
					break;
				}
			}

			results.push({
				id: `${results.length + 1}-${finalUrl}`,
				title: title || `网盘链接 ${results.length + 1}`,
				url: finalUrl,
				pwd,
			});
		}
	}

	return results;
}
