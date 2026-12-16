import winax from "winax";
import { getActiveAdLayerNames } from "#/server/services/ad-rules/ad-rules.service";
import { FUN_当前PSD导出PNG } from "#/server/services/folder/photoshop/export-current-psd-png";
import { FUN_PSD_插入广告 } from "#/server/services/folder/photoshop/insert-psd-ad";
import { FUN_判断源文件是否有素材图 } from "#/server/services/folder/utils/has-source-preview";
import { TerminalProgress, yieldEventLoop } from "#/server/services/folder/utils/terminal-progress";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

/**
 * 遍历指定目录下的 PSD/PSB 文件并导出为 PNG 图片
 * @param materialPath 素材根目录路径
 * @param insertAd 是否插入广告二维码
 * @param shopName 店铺名称（用于查找对应的二维码）
 */
export async function FUN_PSD导出图片(materialPath: string, insertAd: boolean, shopName: string) {
	const psdFileList = FUN_递归遍历文件夹(materialPath, [".psd", ".psb"]);

	if (psdFileList.length === 0) return;

	const pendingPsdFiles = psdFileList.filter((psdPath) => !FUN_判断源文件是否有素材图({ materialFile: psdPath }));
	const skipped = psdFileList.length - pendingPsdFiles.length;
	const label = insertAd ? "PSD导出图片-插入广告" : "PSD导出图片";

	if (pendingPsdFiles.length === 0) {
		console.log(`[${label}] 所有 ${psdFileList.length} 个 PSD 文件均已存在预览图，无需处理`);
		return;
	}

	const activeAdLayerNames = await getActiveAdLayerNames();
	const adLayerNameSet = new Set(activeAdLayerNames.map((name) => name.trim().toLowerCase()));
	const app = new winax.Object("Photoshop.Application.200");

	const progress = new TerminalProgress({
		label,
		total: pendingPsdFiles.length,
		skipped,
	});

	try {
		for (const psdPath of pendingPsdFiles) {
			progress.startItem(psdPath);
			await yieldEventLoop();
			try {
				const doc = app.Open(psdPath);

				// 获取第一个图层，如果名字匹配则隐藏
				const firstLayer = doc.Layers.Item(1);
				if (firstLayer && adLayerNameSet.has(String(firstLayer.Name).trim().toLowerCase())) {
					firstLayer.Visible = false;
				}

				FUN_当前PSD导出PNG({ materialPath: psdPath, app });

				if (insertAd) {
					FUN_PSD_插入广告(shopName);
				}

				if (insertAd) {
					doc.Close(1);
				} else {
					doc.Close(2);
				}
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
}
