import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FUN_获取没有预览图的AI文件列表 } from "./open-ai-without-preview";
import { FUN_获取没有预览图的PPT文件列表 } from "./open-ppt-without-preview";
import { FUN_获取没有预览图的PSD文件列表 } from "./open-psd-without-preview";

const tempDirs: string[] = [];

function createTempDir() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "open-without-preview-test-"));
	tempDirs.push(dir);
	return dir;
}

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) {
			fs.rmSync(dir, { recursive: true, force: true });
		}
	}
});

describe("FUN_获取没有预览图的PSD文件列表", () => {
	it("同目录存在带编号后缀的预览图（如 -1.png）时不应视为缺少预览图", () => {
		const dir = createTempDir();
		fs.writeFileSync(path.join(dir, "小夕素材 (002).psd"), "");
		fs.writeFileSync(path.join(dir, "小夕素材 (002)-1.png"), "");
		fs.writeFileSync(path.join(dir, "小夕素材 (002)-2.png"), "");

		expect(FUN_获取没有预览图的PSD文件列表(dir)).toEqual([]);
	});

	it("同目录存在完全同名图片或大小写不同的图片时不应视为缺少预览图", () => {
		const dir = createTempDir();
		fs.writeFileSync(path.join(dir, "Poster_A.psd"), "");
		fs.writeFileSync(path.join(dir, "poster_a.JPG"), "");

		expect(FUN_获取没有预览图的PSD文件列表(dir)).toEqual([]);
	});

	it("同目录无匹配预览图时返回该 PSD/PSB 文件", () => {
		const dir = createTempDir();
		const missingPsd = path.join(dir, "小夕素材 (003).psd");
		const missingPsb = path.join(dir, "小夕素材 (004).psb");
		fs.writeFileSync(missingPsd, "");
		fs.writeFileSync(missingPsb, "");
		fs.writeFileSync(path.join(dir, "小夕素材 (002)-1.png"), "");

		const result = FUN_获取没有预览图的PSD文件列表(dir);
		expect(result.sort()).toEqual([missingPsd, missingPsb].sort());
	});
});

describe("FUN_获取没有预览图的PPT文件列表", () => {
	it("同目录存在带后缀编号或不同扩展名的预览图时不应视为缺少预览图", () => {
		const dir = createTempDir();
		fs.writeFileSync(path.join(dir, "模板 (001).pptx"), "");
		fs.writeFileSync(path.join(dir, "模板 (001)-1.png"), "");

		expect(FUN_获取没有预览图的PPT文件列表(dir)).toEqual([]);
	});

	it("同目录无匹配预览图时返回该 PPT/PPTX 文件", () => {
		const dir = createTempDir();
		const missingPptx = path.join(dir, "模板 (002).pptx");
		fs.writeFileSync(missingPptx, "");

		expect(FUN_获取没有预览图的PPT文件列表(dir)).toEqual([missingPptx]);
	});
});

describe("FUN_获取没有预览图的AI文件列表", () => {
	it("大小写不同或带后缀编号的预览图均视为已有预览图，并跳过 Links 目录", () => {
		const dir = createTempDir();
		const linksDir = path.join(dir, "Links");
		fs.mkdirSync(linksDir);
		fs.writeFileSync(path.join(linksDir, "linked.eps"), "");
		fs.writeFileSync(path.join(dir, "Vector_A.ai"), "");
		fs.writeFileSync(path.join(dir, "vector_a-1.jpg"), "");

		const missingAi = path.join(dir, "Vector_B.ai");
		fs.writeFileSync(missingAi, "");

		expect(FUN_获取没有预览图的AI文件列表(dir)).toEqual([missingAi]);
	});
});
