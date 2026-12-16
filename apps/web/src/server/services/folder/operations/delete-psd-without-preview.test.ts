import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FUN_删除没有预览图的PSD文件 } from "./delete-psd-without-preview";

const tempDirs: string[] = [];

function createTempDir() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "delete-psd-without-preview-test-"));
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

describe("FUN_删除没有预览图的PSD文件", () => {
	it("仅删除没有对应预览图的 PSD/PSB 文件，保留已有预览图的 PSD 及其他文件", () => {
		const dir = createTempDir();
		const subDir = path.join(dir, "001");
		fs.mkdirSync(subDir);

		const keepPsd = path.join(dir, "小夕素材 (001).psd");
		const keepPreview = path.join(dir, "小夕素材 (001)-1.png");
		const keepCasePsd = path.join(subDir, "Poster_A.psd");
		const keepCasePreview = path.join(subDir, "poster_a.JPG");
		const keepOtherAi = path.join(dir, "vector.ai");

		const deletePsd = path.join(dir, "小夕素材 (002).psd");
		const deletePsb = path.join(subDir, "小夕素材 (003).psb");

		for (const file of [keepPsd, keepPreview, keepCasePsd, keepCasePreview, keepOtherAi, deletePsd, deletePsb]) {
			fs.writeFileSync(file, "");
		}

		const deleted = FUN_删除没有预览图的PSD文件(dir);

		expect(deleted.sort()).toEqual([deletePsd, deletePsb].sort());
		expect(fs.existsSync(deletePsd)).toBe(false);
		expect(fs.existsSync(deletePsb)).toBe(false);
		expect(fs.existsSync(keepPsd)).toBe(true);
		expect(fs.existsSync(keepPreview)).toBe(true);
		expect(fs.existsSync(keepCasePsd)).toBe(true);
		expect(fs.existsSync(keepCasePreview)).toBe(true);
		expect(fs.existsSync(keepOtherAi)).toBe(true);
	});

	it("所有 PSD/PSB 文件均有预览图时不删除任何文件", () => {
		const dir = createTempDir();
		const psd = path.join(dir, "海报.psd");
		const preview = path.join(dir, "海报.jpg");
		fs.writeFileSync(psd, "");
		fs.writeFileSync(preview, "");

		const deleted = FUN_删除没有预览图的PSD文件(dir);

		expect(deleted).toEqual([]);
		expect(fs.existsSync(psd)).toBe(true);
		expect(fs.existsSync(preview)).toBe(true);
	});
});
