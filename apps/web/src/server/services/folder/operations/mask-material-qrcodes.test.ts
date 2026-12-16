import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { prepareZXingModule, writeBarcode } from "zxing-wasm/writer";
import { detectAllCodeBoxesInBuffer, FUN_遮盖图片二维码 } from "./mask-material-qrcodes";

const require = createRequire(import.meta.url);
const writerWasmBytes = fs.readFileSync(require.resolve("zxing-wasm/writer/zxing_writer.wasm"));
prepareZXingModule({
	overrides: {
		wasmBinary: writerWasmBytes.buffer.slice(
			writerWasmBytes.byteOffset,
			writerWasmBytes.byteOffset + writerWasmBytes.byteLength,
		),
	},
});

const tempDirs: string[] = [];

function createTempDir() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mask-qrcode-test-"));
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

async function generateQrPng(text: string, size: number): Promise<Buffer> {
	const out = await writeBarcode(text, {
		format: "QRCode",
		sizeHint: size,
	});
	if (!out.image) {
		throw new Error("Failed to generate test QR code");
	}
	const rawPng = Buffer.from(await out.image.arrayBuffer());
	return await sharp(rawPng).resize(size, size, { fit: "fill", kernel: "nearest" }).png().toBuffer();
}

/**
 * 按微信官方 0.8:1.2:1:1.2:0.8 圆形牛眼定位点 + 36 条放射环带绘制测试用葵花码
 */
async function generateSyntheticWxaCodePng(size: number, inverted = false): Promise<Buffer> {
	const fg = inverted ? "#ffffff" : "#111111";
	const bg = inverted ? "#1a1a1a" : "#ffffff";
	const cx = size / 2;
	const cy = size / 2;
	const finderDist = size * 0.34;
	const legOffset = finderDist / Math.SQRT2;
	// 总直径 = 5 * u，外环黑 0.8u，白环 1.2u，中心圆 1.0u
	const u = size * 0.032;
	const outerR = 2.5 * u;
	const midWhiteR = 1.7 * u;
	const centerDotR = 0.5 * u;

	const finders = [
		{ x: cx - legOffset, y: cy - legOffset },
		{ x: cx + legOffset, y: cy - legOffset },
		{ x: cx - legOffset, y: cy + legOffset },
	];

	// 36 条放射状数据线
	const rays: string[] = [];
	for (let i = 0; i < 36; i++) {
		const angle = (i / 36) * Math.PI * 2;
		const r1 = size * (i % 2 === 0 ? 0.18 : 0.22);
		const r2 = size * (i % 3 === 0 ? 0.44 : 0.39);
		const x1 = cx + Math.cos(angle) * r1;
		const y1 = cy + Math.sin(angle) * r1;
		const x2 = cx + Math.cos(angle) * r2;
		const y2 = cy + Math.sin(angle) * r2;
		rays.push(
			`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${fg}" stroke-width="${(size * 0.015).toFixed(1)}" stroke-linecap="round" />`,
		);
	}

	// 牛眼定位点（先清白底，再画外圆、白环、实心圆心）
	const finderSvgs = finders
		.map(
			(f) => `
			<circle cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" r="${(outerR * 1.25).toFixed(1)}" fill="${bg}" />
			<circle cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" r="${outerR.toFixed(1)}" fill="${fg}" />
			<circle cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" r="${midWhiteR.toFixed(1)}" fill="${bg}" />
			<circle cx="${f.x.toFixed(1)}" cy="${f.y.toFixed(1)}" r="${centerDotR.toFixed(1)}" fill="${fg}" />
		`,
		)
		.join("");

	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
		<rect width="${size}" height="${size}" fill="${bg}" />
		${rays.join("")}
		<circle cx="${cx}" cy="${cy}" r="${(size * 0.16).toFixed(1)}" fill="${bg}" />
		${finderSvgs}
	</svg>`;

	return await sharp(Buffer.from(svg)).png().toBuffer();
}

async function getPixelRgb(imgPath: string, x: number, y: number): Promise<[number, number, number]> {
	const { data, info } = await sharp(imgPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	const idx = (y * info.width + x) * 3;
	return [data[idx], data[idx + 1], data[idx + 2]];
}

describe("FUN_遮盖图片二维码", () => {
	it("识别并涂白同一张图片中的多个标准二维码", async () => {
		const dir = createTempDir();
		const qr1 = await generateQrPng("https://example.com/qr-one", 200);
		const qr2 = await generateQrPng("https://example.com/qr-two", 180);
		const imgPath = path.join(dir, "poster-multi.png");

		await sharp({
			create: { width: 900, height: 600, channels: 4, background: { r: 30, g: 80, b: 140, alpha: 1 } },
		})
			.composite([
				{ input: qr1, left: 60, top: 80 },
				{ input: qr2, left: 620, top: 340 },
			])
			.png()
			.toFile(imgPath);

		const summary = await FUN_遮盖图片二维码(dir);
		expect(summary.modifiedImageCount).toBe(1);
		expect(summary.maskedCodeCount).toBe(2);

		// 遮盖后中心像素应为纯白，且再次扫描不再检出二维码
		expect(await getPixelRgb(imgPath, 160, 180)).toEqual([255, 255, 255]);
		expect(await getPixelRgb(imgPath, 710, 430)).toEqual([255, 255, 255]);

		const rescan = await detectAllCodeBoxesInBuffer(fs.readFileSync(imgPath));
		expect(rescan.boxes).toHaveLength(0);
	});

	it("大图（>1600px）角落的小二维码能被分块扫描检出并涂白", async () => {
		const dir = createTempDir();
		const smallQr = await generateQrPng("https://example.com/corner-small", 180);
		const imgPath = path.join(dir, "large-poster.jpg");

		await sharp({
			create: { width: 2200, height: 2200, channels: 3, background: { r: 220, g: 220, b: 220 } },
		})
			.composite([{ input: smallQr, left: 1960, top: 1960 }])
			.jpeg({ quality: 92 })
			.toFile(imgPath);

		const summary = await FUN_遮盖图片二维码(dir);
		expect(summary.modifiedImageCount).toBe(1);
		expect(summary.maskedCodeCount).toBeGreaterThanOrEqual(1);

		const rescan = await detectAllCodeBoxesInBuffer(fs.readFileSync(imgPath));
		expect(rescan.boxes).toHaveLength(0);
	});

	it("识别并涂白微信小程序葵花码（正向深色码与反色浅色码）", async () => {
		const dir = createTempDir();
		const normalWxa = await generateSyntheticWxaCodePng(320, false);
		const invertedWxa = await generateSyntheticWxaCodePng(300, true);
		const normalPath = path.join(dir, "wxa-normal.png");
		const invertedPath = path.join(dir, "wxa-inverted.png");

		await sharp({
			create: { width: 800, height: 600, channels: 4, background: { r: 240, g: 235, b: 225, alpha: 1 } },
		})
			.composite([{ input: normalWxa, left: 420, top: 220 }])
			.png()
			.toFile(normalPath);

		await sharp({
			create: { width: 800, height: 600, channels: 4, background: { r: 25, g: 25, b: 30, alpha: 1 } },
		})
			.composite([{ input: invertedWxa, left: 100, top: 140 }])
			.png()
			.toFile(invertedPath);

		const summary = await FUN_遮盖图片二维码(dir);
		expect(summary.modifiedImageCount).toBe(2);
		expect(summary.maskedCodeCount).toBe(2);

		expect(await getPixelRgb(normalPath, 580, 380)).toEqual([255, 255, 255]);
		expect(await getPixelRgb(invertedPath, 250, 290)).toEqual([255, 255, 255]);

		expect((await detectAllCodeBoxesInBuffer(fs.readFileSync(normalPath))).boxes).toHaveLength(0);
		expect((await detectAllCodeBoxesInBuffer(fs.readFileSync(invertedPath))).boxes).toHaveLength(0);
	});

	it("无二维码图片不被修改，且跳过 links 子目录", async () => {
		const dir = createTempDir();
		const plainPath = path.join(dir, "plain.png");
		const linksDir = path.join(dir, "Links");
		fs.mkdirSync(linksDir);
		const linkedQrPath = path.join(linksDir, "linked-qr.png");

		await sharp({
			create: { width: 500, height: 500, channels: 4, background: { r: 60, g: 120, b: 180, alpha: 1 } },
		})
			.png()
			.toFile(plainPath);

		const qr = await generateQrPng("https://example.com/in-links", 200);
		await sharp({
			create: { width: 400, height: 400, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
		})
			.composite([{ input: qr, left: 100, top: 100 }])
			.png()
			.toFile(linkedQrPath);

		const plainBefore = fs.readFileSync(plainPath);
		const linkedBefore = fs.readFileSync(linkedQrPath);

		const summary = await FUN_遮盖图片二维码(dir);
		expect(summary.scannedCount).toBe(1);
		expect(summary.modifiedImageCount).toBe(0);
		expect(summary.maskedCodeCount).toBe(0);
		expect(fs.readFileSync(plainPath).equals(plainBefore)).toBe(true);
		expect(fs.readFileSync(linkedQrPath).equals(linkedBefore)).toBe(true);
	});

	it("同时遮盖效果图文件夹中的二维码，并重新生成覆盖对应的效果图缩略图", async () => {
		const root = createTempDir();
		const materialDir = path.join(root, "素材");
		const effectDir = path.join(root, "效果图");
		const thumbDir = path.join(root, "缩略图");
		const thumbEffectDir = path.join(thumbDir, "效果图");
		fs.mkdirSync(materialDir, { recursive: true });
		fs.mkdirSync(effectDir, { recursive: true });
		fs.mkdirSync(thumbEffectDir, { recursive: true });

		// 1. 含二维码的效果图 + 其旧缩略图（旧缩略图里仍包含二维码）
		const qr = await generateQrPng("https://example.com/effect-qr", 240);
		const effectWithQrPath = path.join(effectDir, "1.png");
		const thumbWithQrPath = path.join(thumbEffectDir, "1.png");
		await sharp({
			create: { width: 1000, height: 1000, channels: 4, background: { r: 40, g: 90, b: 130, alpha: 1 } },
		})
			.composite([{ input: qr, left: 380, top: 380 }])
			.png()
			.toFile(effectWithQrPath);
		await sharp(effectWithQrPath).resize(800, 800, { fit: "inside" }).toFile(thumbWithQrPath);

		// 2. 无二维码的效果图 + 其旧缩略图（应保持不动）
		const effectPlainPath = path.join(effectDir, "2.png");
		const thumbPlainPath = path.join(thumbEffectDir, "2.png");
		await sharp({
			create: { width: 600, height: 600, channels: 4, background: { r: 100, g: 150, b: 200, alpha: 1 } },
		})
			.png()
			.toFile(effectPlainPath);
		await sharp(effectPlainPath).resize(800, 800, { fit: "inside", withoutEnlargement: true }).toFile(thumbPlainPath);
		const plainThumbBefore = fs.readFileSync(thumbPlainPath);

		const summary = await FUN_遮盖图片二维码(materialDir, effectDir, thumbDir);
		expect(summary.modifiedImageCount).toBe(1);
		expect(summary.maskedCodeCount).toBe(1);
		expect(summary.regeneratedThumbCount).toBe(1);

		// 效果图原图与重建后的缩略图都不再包含二维码，且中心均为白色
		expect((await detectAllCodeBoxesInBuffer(fs.readFileSync(effectWithQrPath))).boxes).toHaveLength(0);
		expect((await detectAllCodeBoxesInBuffer(fs.readFileSync(thumbWithQrPath))).boxes).toHaveLength(0);
		expect(await getPixelRgb(thumbWithQrPath, 400, 400)).toEqual([255, 255, 255]);

		// 无二维码效果图的缩略图保持完全不变
		expect(fs.readFileSync(thumbPlainPath).equals(plainThumbBefore)).toBe(true);
	});
});
