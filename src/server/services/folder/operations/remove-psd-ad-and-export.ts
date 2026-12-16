import fs from "node:fs";
import path from "node:path";
import winax from "winax";
import { setting } from "#/config";
import { getActiveAdLayerNames, getActiveAdTextReplacements } from "#/server/services/ad-rules/ad-rules.service";
import { buildCleanPsdAdJsx } from "#/server/services/folder/photoshop/build-clean-ad-jsx";
import { FUN_当前PSD导出PNG } from "#/server/services/folder/photoshop/export-current-psd-png";
import { FUN_PSD_插入广告, resolveShopQrPath } from "#/server/services/folder/photoshop/insert-psd-ad";
import { TerminalProgress, yieldEventLoop } from "#/server/services/folder/utils/terminal-progress";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

function hasPreviewImageCached(
	materialFile: string,
	dirImageStemsCache: Map<string, string[]>,
	imageSuffixSet: Set<string>,
): boolean {
	const dir = path.dirname(materialFile);
	const stem = path.basename(materialFile, path.extname(materialFile)).toLowerCase();

	let imageStems = dirImageStemsCache.get(dir);
	if (!imageStems) {
		imageStems = fs
			.readdirSync(dir)
			.filter((file) => imageSuffixSet.has(path.extname(file).toLowerCase()))
			.map((file) => path.basename(file, path.extname(file)).toLowerCase());
		dirImageStemsCache.set(dir, imageStems);
	}

	return imageStems.some((imgStem) => imgStem.includes(stem));
}

/**
 * 遍历 PSD 文件，删除广告图层，替换特定文字，并导出为 PNG
 * @param materialPath 素材根目录
 * @param shopName 店铺名称（用于插入广告）
 */
export async function FUN_PSD_删除广告_导出图片(materialPath: string, shopName: string) {
	const psdFileList = FUN_递归遍历文件夹(materialPath, [".psd", ".psb"]);
	if (psdFileList.length === 0) return;

	const imageSuffixSet = new Set(setting.imageSuffixList.map((s) => s.toLowerCase()));
	const dirImageStemsCache = new Map<string, string[]>();
	const pendingPsdFiles = psdFileList.filter(
		(psdPath) => !hasPreviewImageCached(psdPath, dirImageStemsCache, imageSuffixSet),
	);
	const skipped = psdFileList.length - pendingPsdFiles.length;

	if (pendingPsdFiles.length === 0) {
		console.log(`[PSD删除广告_导出图片] 所有 ${psdFileList.length} 个 PSD 文件均已存在预览图，无需处理`);
		return;
	}

	const [activeAdLayerNames, activeTextReplacements] = await Promise.all([
		getActiveAdLayerNames(),
		getActiveAdTextReplacements(),
	]);
	const cleanScript = buildCleanPsdAdJsx(activeAdLayerNames, activeTextReplacements);
	const qrPath = resolveShopQrPath(shopName);

	try {
		const app = new winax.Object("Photoshop.Application");
		app.DisplayDialogs = 3;

		const progress = new TerminalProgress({
			label: "PSD删除广告_导出图片",
			total: pendingPsdFiles.length,
			skipped,
		});

		try {
			for (const psdPath of pendingPsdFiles) {
				progress.startItem(psdPath);
				await yieldEventLoop();
				try {
					const doc = app.Open(psdPath);
					app.DoJavaScript(cleanScript);
					FUN_当前PSD导出PNG({ materialPath: psdPath, app });
					FUN_PSD_插入广告(shopName, { app, qrPath });
					doc.Close(1);
					progress.tick(true);
				} catch (err) {
					progress.logError(`导出单个PSD失败: ${psdPath}`, err);
					progress.tick(false);
				}
				await yieldEventLoop();
			}
		} finally {
			progress.finish();
		}
	} catch (error) {
		console.error("调用 Photoshop 导出失败，请确保已安装 Photoshop 且 winax 配置正确", error);
	}
}
