import fs from "node:fs";
import path from "node:path";
import { setting } from "#/config";

/**
 * 将素材根目录下的素材源文件与图片文件，按文件主名（不含扩展名）移动到对应的子文件夹中。
 * 若同名子文件夹已存在则直接移入；若不存在则自动创建。
 */
export function moveRootMaterialsToSubfolders(materialPath: string) {
	if (!fs.existsSync(materialPath)) return;

	const allowedSuffixes = new Set(
		[...setting.materialSuffixList, ...setting.imageSuffixList].map((ext) => ext.toLowerCase()),
	);

	const entries = fs.readdirSync(materialPath, { withFileTypes: true });

	for (const entry of entries) {
		if (!entry.isFile()) continue;

		const ext = path.extname(entry.name);
		if (!allowedSuffixes.has(ext.toLowerCase())) continue;

		const stem = path.basename(entry.name, ext);
		if (!stem) continue;

		const srcPath = path.join(materialPath, entry.name);
		const targetDir = path.join(materialPath, stem);

		if (!fs.existsSync(targetDir)) {
			fs.mkdirSync(targetDir, { recursive: true });
		}

		let targetPath = path.join(targetDir, entry.name);
		let counter = 1;
		while (fs.existsSync(targetPath)) {
			targetPath = path.join(targetDir, `${stem}_${counter}${ext}`);
			counter++;
		}

		console.log(`正在移动根目录素材到子文件夹: ${entry.name} -> ${stem}/${path.basename(targetPath)}`);
		fs.renameSync(srcPath, targetPath);
	}
}
