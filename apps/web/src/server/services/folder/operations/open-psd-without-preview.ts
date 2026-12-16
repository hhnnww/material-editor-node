import { createRequire } from "node:module";
import { FUN_判断源文件是否有素材图 } from "#/server/services/folder/utils/has-source-preview";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

const require = createRequire(import.meta.url);

export function FUN_获取没有预览图的PSD文件列表(materialPath: string): string[] {
	const psdFileList = FUN_递归遍历文件夹(materialPath, [".psd", ".psb"]);
	return psdFileList.filter((psdFile) => !FUN_判断源文件是否有素材图({ materialFile: psdFile }));
}

export function FUN_打开没有预览图的PSD文件(materialPath: string) {
	const missingPreviewFiles = FUN_获取没有预览图的PSD文件列表(materialPath);
	console.log(`找到缺失预览图的 PSD/PSB 文件列表:`, missingPreviewFiles);

	if (missingPreviewFiles.length === 0) {
		console.log("所有 PSD/PSB 文件均已有预览图");
		return;
	}

	const filesToOpen = missingPreviewFiles.slice(0, 10);

	try {
		const winax = require("winax");
		const app = new winax.Object("Photoshop.Application.200");
		for (const filePath of filesToOpen) {
			console.log(`正在打开缺失预览图的 PSD: ${filePath}`);
			app.Open(filePath);
		}
	} catch (error) {
		console.error("调用 Photoshop 失败，请确保已安装 Photoshop", error);
	}
}
