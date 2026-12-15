import { describe, expect, it } from "vitest";
import { calculatePsdExportSize } from "./calculate-export-size";

describe("calculatePsdExportSize", () => {
	it("原图尺寸已在上限内时不放大", () => {
		expect(calculatePsdExportSize(1200, 1800)).toEqual({
			width: 1200,
			height: 1800,
			shouldResize: false,
		});
	});

	it("常规大海报按最短边 1500px 等比缩小", () => {
		expect(calculatePsdExportSize(4000, 6000)).toEqual({
			width: 1500,
			height: 2250,
			shouldResize: true,
		});
	});

	it("横版大图按最短边 1500px 等比缩小", () => {
		expect(calculatePsdExportSize(6000, 3000)).toEqual({
			width: 3000,
			height: 1500,
			shouldResize: true,
		});
	});

	it("超长竖图受最长边 6000px 兜底保护，同时保持合理清晰度", () => {
		expect(calculatePsdExportSize(2000, 12000)).toEqual({
			width: 1000,
			height: 6000,
			shouldResize: true,
		});
	});

	it("长图未超过最长边上限时仅按最短边缩小", () => {
		expect(calculatePsdExportSize(2000, 6000)).toEqual({
			width: 1500,
			height: 4500,
			shouldResize: true,
		});
	});
});
