import { spawn } from "node:child_process";
import path from "node:path";
import { setting } from "#/config";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

export function FUN_打开没有预览图的PPT文件(materialPath: string) {
	const pptFileList = FUN_递归遍历文件夹(materialPath, [".ppt", ".pptx"]);
	const imageFileList = FUN_递归遍历文件夹(materialPath, setting.imageSuffixList);

	const missingPreviewFiles: string[] = [];

	for (const pptFile of pptFileList) {
		const pptDir = path.dirname(pptFile);
		const pptStem = path.basename(pptFile, path.extname(pptFile));

		// 检查同目录下是否存在同名的图片文件
		const hasPreview = imageFileList.some((imgFile) => {
			const imgDir = path.dirname(imgFile);
			const imgStem = path.basename(imgFile, path.extname(imgFile));
			return imgDir === pptDir && imgStem === pptStem;
		});

		if (!hasPreview) {
			missingPreviewFiles.push(pptFile);
		}
	}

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
