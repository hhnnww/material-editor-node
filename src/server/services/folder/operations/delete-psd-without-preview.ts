import fs from "node:fs";
import { FUN_获取没有预览图的PSD文件列表 } from "#/server/services/folder/operations/open-psd-without-preview";

export function FUN_删除没有预览图的PSD文件(materialPath: string): string[] {
	const missingPreviewFiles = FUN_获取没有预览图的PSD文件列表(materialPath);
	console.log("找到缺失预览图的 PSD/PSB 文件列表:", missingPreviewFiles);

	if (missingPreviewFiles.length === 0) {
		console.log("所有 PSD/PSB 文件均已有预览图");
		return [];
	}

	const deletedFiles: string[] = [];

	for (const filePath of missingPreviewFiles) {
		try {
			fs.unlinkSync(filePath);
			deletedFiles.push(filePath);
			console.log(`已删除缺失预览图的 PSD/PSB 文件: ${filePath}`);
		} catch (error) {
			console.error(`删除缺失预览图的 PSD/PSB 文件失败: ${filePath}`, error);
		}
	}

	return deletedFiles;
}
