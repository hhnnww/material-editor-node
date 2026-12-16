import { spawn } from "node:child_process";
import { FUN_判断源文件是否有素材图 } from "#/server/services/folder/utils/has-source-preview";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

export function FUN_获取没有预览图的PPT文件列表(materialPath: string): string[] {
	const pptFileList = FUN_递归遍历文件夹(materialPath, [".ppt", ".pptx"]);
	return pptFileList.filter((pptFile) => !FUN_判断源文件是否有素材图({ materialFile: pptFile }));
}

export function FUN_打开没有预览图的PPT文件(materialPath: string) {
	const missingPreviewFiles = FUN_获取没有预览图的PPT文件列表(materialPath);

	if (missingPreviewFiles.length === 0) {
		console.log("所有 PPT/PPTX 文件均已有预览图");
		return;
	}

	// 一次最多打开 10 个
	const filesToOpen = missingPreviewFiles.slice(0, 10);

	for (const filePath of filesToOpen) {
		console.log(`正在打开缺失预览图的 PPT: ${filePath}`);
		const child = spawn("explorer.exe", [filePath], {
			detached: true,
			stdio: "ignore",
			windowsHide: true,
		});
		child.unref();
	}
}
