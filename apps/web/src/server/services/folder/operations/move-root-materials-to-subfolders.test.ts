import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { moveRootMaterialsToSubfolders } from "./move-root-materials-to-subfolders";

describe("moveRootMaterialsToSubfolders", () => {
	let tempDir: string;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "move-root-materials-"));
	});

	afterEach(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	it("将根目录下的素材源文件与同名图片移动到对应子文件夹，并跳过非素材/非图片文件", () => {
		fs.writeFileSync(path.join(tempDir, "001.psd"), "psd-content");
		fs.writeFileSync(path.join(tempDir, "001.jpg"), "jpg-content");
		fs.writeFileSync(path.join(tempDir, "002.AI"), "ai-content");
		fs.writeFileSync(path.join(tempDir, "002.png"), "png-content");
		fs.writeFileSync(path.join(tempDir, "readme.txt"), "text-content");

		moveRootMaterialsToSubfolders(tempDir);

		expect(fs.existsSync(path.join(tempDir, "001", "001.psd"))).toBe(true);
		expect(fs.existsSync(path.join(tempDir, "001", "001.jpg"))).toBe(true);
		expect(fs.existsSync(path.join(tempDir, "002", "002.AI"))).toBe(true);
		expect(fs.existsSync(path.join(tempDir, "002", "002.png"))).toBe(true);
		expect(fs.existsSync(path.join(tempDir, "readme.txt"))).toBe(true);
	});

	it("若目标子文件夹已存在且存在同名文件时自动重命名避免覆盖", () => {
		const existingDir = path.join(tempDir, "001");
		fs.mkdirSync(existingDir, { recursive: true });
		fs.writeFileSync(path.join(existingDir, "001.psd"), "old");
		fs.writeFileSync(path.join(tempDir, "001.psd"), "new");

		moveRootMaterialsToSubfolders(tempDir);

		expect(fs.readFileSync(path.join(existingDir, "001.psd"), "utf8")).toBe("old");
		expect(fs.readFileSync(path.join(existingDir, "001_1.psd"), "utf8")).toBe("new");
	});
});
