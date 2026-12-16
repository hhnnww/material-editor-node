import { createRequire } from "node:module";
import path from "node:path";
import { FUN_判断源文件是否有素材图 } from "#/server/services/folder/utils/has-source-preview";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

const require = createRequire(import.meta.url);

export function FUN_获取没有预览图的AI文件列表(materialPath: string): string[] {
	const materialFileList = FUN_递归遍历文件夹(materialPath, [".ai", ".eps"]);

	return materialFileList.filter((mFile) => {
		const parentDirName = path.basename(path.dirname(mFile)).toLowerCase();
		if (parentDirName === "links" || parentDirName === "link") {
			return false;
		}
		return !FUN_判断源文件是否有素材图({ materialFile: mFile });
	});
}

export function FUN_打开没有预览图的AI文件(materialPath: string) {
	const missingPreviewFiles = FUN_获取没有预览图的AI文件列表(materialPath);

	if (missingPreviewFiles.length === 0) {
		console.log("所有 AI/EPS 文件均已有预览图");
		return;
	}

	// 一次最多打开10个
	const filesToOpen = missingPreviewFiles.slice(0, 10);

	try {
		const winax = require("winax");
		const app = new winax.Object("Illustrator.Application");
		for (const filePath of filesToOpen) {
			console.log(`正在打开缺失预览图的源文件: ${filePath}`);
			app.Open(filePath);
		}
	} catch (error) {
		console.error("调用 Illustrator 失败，请确保已安装 Illustrator", error);
	}
}
