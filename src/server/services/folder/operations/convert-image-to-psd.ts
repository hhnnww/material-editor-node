import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { setting } from "#/config";
import { TerminalProgress } from "#/server/services/folder/utils/terminal-progress";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

const require = createRequire(import.meta.url);
const winax = require("winax");

export function FUN_图片转PSD(materialPath: string) {
	const imageFileList = FUN_递归遍历文件夹(materialPath, setting.imageSuffixList);

	if (imageFileList.length === 0) return;

	try {
		const app = new winax.Object("Photoshop.Application.200");
		const progress = new TerminalProgress({
			label: "图片转PSD",
			total: imageFileList.length,
		});

		try {
			for (const imgPath of imageFileList) {
				progress.startItem(imgPath);
				try {
					const imgDir = path.dirname(imgPath);
					const imgStem = path.basename(imgPath, path.extname(imgPath));
					const targetPsdPath = path.join(imgDir, `${imgStem}.psd`);

					const doc = app.Open(imgPath);

					// 解锁背景图层 (背景图层通常是第一个图层且 isBackgroundLayer 为 true)
					const bgLayer = doc.Layers.Item(1);
					if (bgLayer.isBackgroundLayer) {
						bgLayer.isBackgroundLayer = false;
					}

					// 设置 PSD 保存选项
					const psdSaveOptions = new winax.Object("Photoshop.PhotoshopSaveOptions.200");
					psdSaveOptions.Layers = true;

					// 另存为 PSD
					doc.SaveAs(targetPsdPath, psdSaveOptions, true);

					// 关闭文档 (2 = DoNotSaveChanges)
					doc.Close(2);

					// 删除原图片
					fs.unlinkSync(imgPath);
					progress.tick(true);
				} catch (err) {
					progress.logError(`转换图片失败: ${imgPath}`, err);
					progress.tick(false);
				}
			}
		} finally {
			progress.finish();
		}
	} catch (error) {
		console.error("调用 Photoshop 失败，请确保已安装 Photoshop", error);
	}
}
