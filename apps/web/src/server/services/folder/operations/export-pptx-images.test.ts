import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	calculateSlideGridLayout,
	type PowerPointApplication,
	type PowerPointPresentation,
	replacePresentationKeywords,
	stitchSlideImages,
	tryOpenPresentation,
} from "./export-pptx-images";

const tempDirs: string[] = [];

function createTempDir() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ppt-stitch-test-"));
	tempDirs.push(dir);
	return dir;
}

async function createSolidImage(
	filePath: string,
	width: number,
	height: number,
	rgb: { r: number; g: number; b: number },
) {
	await sharp({
		create: {
			width,
			height,
			channels: 3,
			background: rgb,
		},
	})
		.jpeg({ quality: 100 })
		.toFile(filePath);
}

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) {
			fs.rmSync(dir, { recursive: true, force: true });
		}
	}
});

describe("calculateSlideGridLayout", () => {
	it("1 张幻灯片时正确计算画布高度（不依赖 innerSpacing === outerSpacing）", () => {
		const layout = calculateSlideGridLayout(1500, 844, 1, {
			innerSpacing: 20,
			outerSpacing: 12,
			cols: 2,
		});

		expect(layout.canvasWidth).toBe(1524);
		expect(layout.canvasHeight).toBe(868);
		expect(layout.positions).toEqual([{ left: 12, top: 12, width: 1500, height: 844 }]);
	});

	it("7 张幻灯片时计算 1 大图 + 3 行 2 列小图布局", () => {
		const layout = calculateSlideGridLayout(1500, 844, 7);

		// smallWidth = floor((1500 - 10) / 2) = 745
		// smallHeight = floor((745 / 1500) * 844) = 419
		expect(layout.canvasWidth).toBe(1520);
		expect(layout.smallWidth).toBe(745);
		expect(layout.smallHeight).toBe(419);
		// smallStartY = 10 + 844 + 10 = 864
		// totalHeight = 864 + 3 * 419 + 2 * 10 + 10 = 2151
		expect(layout.canvasHeight).toBe(2151);
		expect(layout.positions).toHaveLength(7);
		expect(layout.positions[1]).toEqual({ left: 10, top: 864, width: 745, height: 419 });
		expect(layout.positions[2]).toEqual({ left: 765, top: 864, width: 745, height: 419 });
		expect(layout.positions[6]).toEqual({ left: 765, top: 864 + 2 * 429, width: 745, height: 419 });
	});

	it("0 张图片时抛出错误", () => {
		expect(() => calculateSlideGridLayout(1500, 844, 0)).toThrow();
	});
});

describe("stitchSlideImages", () => {
	it("仅 1 张图片时生成正确的输出图片尺寸", async () => {
		const dir = createTempDir();
		const slide1 = path.join(dir, "slide-01.jpg");
		const output = path.join(dir, "out.jpg");
		await createSolidImage(slide1, 300, 168, { r: 220, g: 30, b: 30 });

		await stitchSlideImages([slide1], output);

		const meta = await sharp(output).metadata();
		expect(meta.width).toBe(320);
		expect(meta.height).toBe(188);
	});

	it("多张图片按输入顺序拼接，且超过 7 张时仅取前 7 张", async () => {
		const dir = createTempDir();
		const colors = [
			{ r: 255, g: 0, b: 0 }, // 1: 红
			{ r: 0, g: 255, b: 0 }, // 2: 绿
			{ r: 0, g: 0, b: 255 }, // 3: 蓝
			{ r: 255, g: 255, b: 0 }, // 4: 黄
			{ r: 0, g: 255, b: 255 }, // 5: 青
			{ r: 255, g: 0, b: 255 }, // 6: 紫
			{ r: 10, g: 10, b: 10 }, // 7: 深灰
			{ r: 128, g: 128, b: 128 }, // 8: 应被忽略
		];

		const files: string[] = [];
		for (let i = 0; i < colors.length; i++) {
			const filePath = path.join(dir, `slide-${String(i + 1).padStart(2, "0")}.jpg`);
			await createSolidImage(filePath, 200, 100, colors[i]);
			files.push(filePath);
		}

		const output = path.join(dir, "stitched.jpg");
		await stitchSlideImages(files, output);

		const layout = calculateSlideGridLayout(200, 100, 7);
		const { data, info } = await sharp(output).raw().toBuffer({ resolveWithObject: true });

		expect(info.width).toBe(layout.canvasWidth);
		expect(info.height).toBe(layout.canvasHeight);

		const samplePixel = (x: number, y: number) => {
			const offset = (y * info.width + x) * info.channels;
			return { r: data[offset], g: data[offset + 1], b: data[offset + 2] };
		};

		// 验证第 1 张（顶部大图）为红色
		const p1 = samplePixel(layout.positions[0].left + 20, layout.positions[0].top + 20);
		expect(p1.r).toBeGreaterThan(200);
		expect(p1.g).toBeLessThan(40);
		expect(p1.b).toBeLessThan(40);

		// 验证第 2 张（左一）为绿色
		const p2 = samplePixel(layout.positions[1].left + 20, layout.positions[1].top + 20);
		expect(p2.g).toBeGreaterThan(200);
		expect(p2.r).toBeLessThan(40);

		// 验证第 3 张（右一）为蓝色
		const p3 = samplePixel(layout.positions[2].left + 20, layout.positions[2].top + 20);
		expect(p3.b).toBeGreaterThan(200);
		expect(p3.r).toBeLessThan(40);
	});
});

function createMockCollection<T>(items: T[]) {
	return {
		Count: items.length,
		Item: (index: number) => items[index - 1],
	};
}

function createMockTextRange(initial: string) {
	const range = {
		Text: initial,
		Replace(findWhat: string, replaceWhat: string, after = 0) {
			const idx = range.Text.indexOf(findWhat, after);
			if (idx === -1) return null;
			range.Text = range.Text.slice(0, idx) + replaceWhat + range.Text.slice(idx + findWhat.length);
			return { Start: idx + 1, Length: replaceWhat.length };
		},
	};
	return range;
}

describe("replacePresentationKeywords", () => {
	it("替换幻灯片正文、组合图形、表格、备注页及母版中的所有「唐峰」为「小夕」", () => {
		const slideText = createMockTextRange("欢迎来到唐峰素材，唐峰出品");
		const groupedText = createMockTextRange("组合内唐峰版权");
		const tableCellText = createMockTextRange("表格里的唐峰");
		const notesText = createMockTextRange("备注：唐峰");
		const masterText = createMockTextRange("母版水印-唐峰");
		const layoutText = createMockTextRange("版式页脚-唐峰");

		const mockPres: PowerPointPresentation = {
			Slides: createMockCollection([
				{
					Shapes: createMockCollection([
						{ HasTextFrame: -1, TextFrame: { HasText: -1, TextRange: slideText } },
						{
							Type: 6,
							GroupItems: createMockCollection([
								{ HasTextFrame: -1, TextFrame: { HasText: -1, TextRange: groupedText } },
							]),
						},
						{
							HasTable: -1,
							Table: {
								Rows: { Count: 1 },
								Columns: { Count: 1 },
								Cell: () => ({
									Shape: { HasTextFrame: -1, TextFrame: { HasText: -1, TextRange: tableCellText } },
								}),
							},
						},
					]),
					NotesPage: {
						Shapes: createMockCollection([{ HasTextFrame: -1, TextFrame: { HasText: -1, TextRange: notesText } }]),
					},
					Export: () => {},
				},
			]),
			Designs: createMockCollection([
				{
					SlideMaster: {
						Shapes: createMockCollection([{ HasTextFrame: -1, TextFrame: { HasText: -1, TextRange: masterText } }]),
						CustomLayouts: createMockCollection([
							{
								Shapes: createMockCollection([{ HasTextFrame: -1, TextFrame: { HasText: -1, TextRange: layoutText } }]),
							},
						]),
					},
				},
			]),
			SaveAs: () => {},
			Close: () => {},
		};

		const replacedCount = replacePresentationKeywords(mockPres);

		expect(replacedCount).toBe(7);
		expect(slideText.Text).toBe("欢迎来到小夕素材，小夕出品");
		expect(groupedText.Text).toBe("组合内小夕版权");
		expect(tableCellText.Text).toBe("表格里的小夕");
		expect(notesText.Text).toBe("备注：小夕");
		expect(masterText.Text).toBe("母版水印-小夕");
		expect(layoutText.Text).toBe("版式页脚-小夕");
	});
});

function createMinimalPres(): PowerPointPresentation {
	return {
		Slides: createMockCollection([]),
		SaveAs: () => {},
		Close: () => {},
	};
}

describe("tryOpenPresentation", () => {
	it("正常 PPT 打开成功且未触发修复弹窗时，返回 repaired=false 并清理旧标记", () => {
		const dir = createTempDir();
		const markerPath = path.join(dir, "repaired.flag");
		fs.writeFileSync(markerPath, "stale");

		const mockPres = createMinimalPres();
		const app: PowerPointApplication = {
			Presentations: {
				Open: vi.fn(() => mockPres),
				Open2007: vi.fn(() => mockPres),
			},
		};

		const result = tryOpenPresentation(app, path.join(dir, "normal.pptx"), markerPath);

		expect(result).toEqual({ pres: mockPres, repaired: false });
		expect(app.Presentations.Open).toHaveBeenCalledTimes(1);
		expect(app.Presentations.Open2007).not.toHaveBeenCalled();
		expect(fs.existsSync(markerPath)).toBe(false);
	});

	it("常规打开触发修复弹窗并写入标记文件时，返回 repaired=true", () => {
		const dir = createTempDir();
		const markerPath = path.join(dir, "repaired.flag");

		const mockPres = createMinimalPres();
		const app: PowerPointApplication = {
			Presentations: {
				Open: vi.fn(() => {
					fs.writeFileSync(markerPath, "repaired");
					return mockPres;
				}),
				Open2007: vi.fn(() => mockPres),
			},
		};

		const result = tryOpenPresentation(app, path.join(dir, "broken-dialog.pptx"), markerPath);

		expect(result).toEqual({ pres: mockPres, repaired: true });
		expect(app.Presentations.Open).toHaveBeenCalledTimes(1);
		expect(app.Presentations.Open2007).not.toHaveBeenCalled();
	});

	it("常规打开抛错时自动降级 Open2007 修复打开并返回 repaired=true", () => {
		const dir = createTempDir();
		const markerPath = path.join(dir, "repaired.flag");
		const mockPres = createMinimalPres();

		const app: PowerPointApplication = {
			Presentations: {
				Open: vi.fn(() => {
					throw new Error("corrupted");
				}),
				Open2007: vi.fn(() => mockPres),
			},
		};

		const result = tryOpenPresentation(app, path.join(dir, "broken-open2007.pptx"), markerPath);

		expect(result).toEqual({ pres: mockPres, repaired: true });
		expect(app.Presentations.Open).toHaveBeenCalledTimes(1);
		expect(app.Presentations.Open2007).toHaveBeenCalledTimes(1);
	});

	it("常规打开与 Open2007 均失败时返回 undefined", () => {
		const dir = createTempDir();
		const app: PowerPointApplication = {
			Presentations: {
				Open: vi.fn(() => {
					throw new Error("open failed");
				}),
				Open2007: vi.fn(() => {
					throw new Error("repair failed");
				}),
			},
		};

		const result = tryOpenPresentation(app, path.join(dir, "unrecoverable.pptx"));

		expect(result).toBeUndefined();
		expect(app.Presentations.Open2007).toHaveBeenCalledTimes(2);
	});
});
