import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setting } from "#/config";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

const MAX_BATCH_FILES = 30;
const MAX_BATCH_CHARS = 4000;

function splitIntoBatches(fileList: string[]): string[][] {
	const batches: string[][] = [];
	let currentBatch: string[] = [];
	let currentChars = 0;

	for (const filePath of fileList) {
		const addedChars = filePath.length + 3; // quotes + space
		if (
			currentBatch.length > 0 &&
			(currentBatch.length >= MAX_BATCH_FILES || currentChars + addedChars > MAX_BATCH_CHARS)
		) {
			batches.push(currentBatch);
			currentBatch = [];
			currentChars = 0;
		}
		currentBatch.push(filePath);
		currentChars += addedChars;
	}

	if (currentBatch.length > 0) {
		batches.push(currentBatch);
	}

	return batches;
}

export function unzipFiles(materialPath: string) {
	/**
	 * bandzip 解压命令
	 * Bandizip.exe bx -o:materialPath -target:name a.zip b.zip c.zip
	 * 按批解压所有压缩包文件，避免 Windows 命令行长度超限
	 * 每批解压完成之后删除该批压缩包
	 */

	const initialZipList = FUN_递归遍历文件夹(materialPath, setting.zipSuffixList);
	if (initialZipList.length === 0) return;

	let num = 1;
	const uuid = randomUUID();
	const zipFileList: string[] = [];
	for (const zipPath of initialZipList) {
		const ext = path.extname(zipPath);
		const newName = `${uuid}-${num++}${ext}`;
		const newPath = path.join(path.dirname(zipPath), newName);
		fs.renameSync(zipPath, newPath);
		zipFileList.push(newPath);
	}

	const batches = splitIntoBatches(zipFileList);
	console.log(`找到 ${zipFileList.length} 个压缩文件，分为 ${batches.length} 批解压`);

	for (let i = 0; i < batches.length; i++) {
		const batch = batches[i];
		try {
			const args = ["bx", "-target:name", `-o:${materialPath}`, ...batch];
			console.log(`正在执行第 ${i + 1}/${batches.length} 批解压 (${batch.length} 个文件)`);
			execFileSync("Bandizip.exe", args);

			// 当前批次解压成功后删除该批压缩包
			for (const zipPath of batch) {
				console.log(`正在删除压缩包: ${zipPath}`);
				fs.unlinkSync(zipPath);
			}
		} catch (error) {
			console.error(`第 ${i + 1}/${batches.length} 批解压失败`, error);
		}
	}
}
