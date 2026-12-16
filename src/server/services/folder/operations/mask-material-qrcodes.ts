import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import sharp from "sharp";
import { prepareZXingModule, type ReaderOptions, readBarcodes } from "zxing-wasm/reader";
import { setting } from "#/config";
import { type CodeBoundingBox, detectWxaCodeBoxes } from "#/server/services/folder/operations/detect-wxacode";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

const require = createRequire(import.meta.url);
let zxingReaderPrepared = false;

function ensureZXingReaderPrepared() {
	if (zxingReaderPrepared) return;
	const wasmPath = require.resolve("zxing-wasm/reader/zxing_reader.wasm");
	const wasmBytes = fs.readFileSync(wasmPath);
	prepareZXingModule({
		overrides: {
			wasmBinary: wasmBytes.buffer.slice(wasmBytes.byteOffset, wasmBytes.byteOffset + wasmBytes.byteLength),
		},
	});
	zxingReaderPrepared = true;
}

const QR_READER_OPTIONS: ReaderOptions = {
	formats: ["QRCode", "MicroQRCode"],
	tryHarder: true,
	tryRotate: true,
	tryInvert: true,
	tryDownscale: true,
	maxNumberOfSymbols: 0,
};

const LARGE_IMAGE_TILE_THRESHOLD = 1600;
const WXACODE_SCAN_MAX_EDGE = 1800;

interface ImageDataLike {
	data: Uint8ClampedArray;
	width: number;
	height: number;
}

function clampBox(
	left: number,
	top: number,
	right: number,
	bottom: number,
	imgWidth: number,
	imgHeight: number,
	source: "qr" | "wxacode",
): CodeBoundingBox | null {
	const x1 = Math.max(0, Math.floor(left));
	const y1 = Math.max(0, Math.floor(top));
	const x2 = Math.min(imgWidth, Math.ceil(right));
	const y2 = Math.min(imgHeight, Math.ceil(bottom));
	if (x2 <= x1 || y2 <= y1) return null;
	return { left: x1, top: y1, width: x2 - x1, height: y2 - y1, source };
}

/**
 * 从 RGBA 缓冲中裁切一块子区域用于分块扫描
 */
function cropRgbaTile(
	rgba: Uint8Array,
	imgWidth: number,
	tileLeft: number,
	tileTop: number,
	tileWidth: number,
	tileHeight: number,
): ImageDataLike {
	const tileData = new Uint8ClampedArray(tileWidth * tileHeight * 4);
	const rowBytes = tileWidth * 4;

	for (let y = 0; y < tileHeight; y++) {
		const srcStart = ((tileTop + y) * imgWidth + tileLeft) * 4;
		const dstStart = y * rowBytes;
		tileData.set(rgba.subarray(srcStart, srcStart + rowBytes), dstStart);
	}

	return { data: tileData, width: tileWidth, height: tileHeight };
}

async function scanQrInImageData(
	imageData: ImageDataLike,
	offsetX: number,
	offsetY: number,
	imgWidth: number,
	imgHeight: number,
): Promise<CodeBoundingBox[]> {
	ensureZXingReaderPrepared();
	const results = await readBarcodes(imageData as ImageData, QR_READER_OPTIONS);
	const boxes: CodeBoundingBox[] = [];

	for (const res of results) {
		const { topLeft, topRight, bottomRight, bottomLeft } = res.position;
		const xs = [topLeft.x, topRight.x, bottomRight.x, bottomLeft.x];
		const ys = [topLeft.y, topRight.y, bottomRight.y, bottomLeft.y];
		const minX = Math.min(...xs) + offsetX;
		const maxX = Math.max(...xs) + offsetX;
		const minY = Math.min(...ys) + offsetY;
		const maxY = Math.max(...ys) + offsetY;

		const rawW = maxX - minX;
		const rawH = maxY - minY;
		if (rawW < 4 || rawH < 4) continue;

		// 四周微扩 6%（最少 4px），防止残留黑边
		const pad = Math.max(4, Math.round(Math.max(rawW, rawH) * 0.06));
		const box = clampBox(minX - pad, minY - pad, maxX + pad, maxY + pad, imgWidth, imgHeight, "qr");
		if (box) boxes.push(box);
	}

	return boxes;
}

/**
 * 合并高度重叠或相互包含的边界框
 */
function deduplicateBoxes(boxes: CodeBoundingBox[]): CodeBoundingBox[] {
	const merged: CodeBoundingBox[] = [];

	for (const box of boxes) {
		let didMerge = false;
		for (let i = 0; i < merged.length; i++) {
			const existing = merged[i];
			const ix1 = Math.max(box.left, existing.left);
			const iy1 = Math.max(box.top, existing.top);
			const ix2 = Math.min(box.left + box.width, existing.left + existing.width);
			const iy2 = Math.min(box.top + box.height, existing.top + existing.height);

			if (ix2 > ix1 && iy2 > iy1) {
				const interArea = (ix2 - ix1) * (iy2 - iy1);
				const areaA = box.width * box.height;
				const areaB = existing.width * existing.height;
				const iou = interArea / (areaA + areaB - interArea);
				const overlapMinor = interArea / Math.min(areaA, areaB);

				if (iou >= 0.35 || overlapMinor >= 0.7) {
					const ux1 = Math.min(box.left, existing.left);
					const uy1 = Math.min(box.top, existing.top);
					const ux2 = Math.max(box.left + box.width, existing.left + existing.width);
					const uy2 = Math.max(box.top + box.height, existing.top + existing.height);
					merged[i] = {
						left: ux1,
						top: uy1,
						width: ux2 - ux1,
						height: uy2 - uy1,
						source: existing.source,
					};
					didMerge = true;
					break;
				}
			}
		}
		if (!didMerge) {
			merged.push({ ...box });
		}
	}

	return merged;
}

/**
 * 在图片 Buffer 中同时检测标准二维码（zxing-wasm）与微信小程序葵花码
 */
export async function detectAllCodeBoxesInBuffer(imageBuffer: Buffer): Promise<{
	width: number;
	height: number;
	boxes: CodeBoundingBox[];
}> {
	const { data: rgbaData, info } = await sharp(imageBuffer)
		.rotate()
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });

	const { width, height } = info;
	const rgba = new Uint8Array(rgbaData.buffer, rgbaData.byteOffset, rgbaData.byteLength);

	// 1. 全图标准二维码扫描
	const fullImageData: ImageDataLike = {
		data: new Uint8ClampedArray(rgbaData.buffer, rgbaData.byteOffset, rgbaData.byteLength),
		width,
		height,
	};
	const detectedBoxes: CodeBoundingBox[] = await scanQrInImageData(fullImageData, 0, 0, width, height);

	// 2. 大图 2x2 重叠分块补充扫描，提升海报角落小二维码检出率
	if (width > LARGE_IMAGE_TILE_THRESHOLD || height > LARGE_IMAGE_TILE_THRESHOLD) {
		const overlapX = Math.round(width * 0.15);
		const overlapY = Math.round(height * 0.15);
		const halfW = Math.ceil(width / 2);
		const halfH = Math.ceil(height / 2);

		const tiles = [
			{ left: 0, top: 0, width: Math.min(width, halfW + overlapX), height: Math.min(height, halfH + overlapY) },
			{
				left: Math.max(0, halfW - overlapX),
				top: 0,
				width: width - Math.max(0, halfW - overlapX),
				height: Math.min(height, halfH + overlapY),
			},
			{
				left: 0,
				top: Math.max(0, halfH - overlapY),
				width: Math.min(width, halfW + overlapX),
				height: height - Math.max(0, halfH - overlapY),
			},
			{
				left: Math.max(0, halfW - overlapX),
				top: Math.max(0, halfH - overlapY),
				width: width - Math.max(0, halfW - overlapX),
				height: height - Math.max(0, halfH - overlapY),
			},
		];

		for (const tile of tiles) {
			const tileImg = cropRgbaTile(rgba, width, tile.left, tile.top, tile.width, tile.height);
			const tileBoxes = await scanQrInImageData(tileImg, tile.left, tile.top, width, height);
			detectedBoxes.push(...tileBoxes);
		}
	}

	// 3. 微信小程序葵花码几何检测（大图按最大边 1800px 缩放扫描后映射回原图坐标）
	const scale = Math.max(width, height) > WXACODE_SCAN_MAX_EDGE ? WXACODE_SCAN_MAX_EDGE / Math.max(width, height) : 1;
	const grayPipeline = sharp(imageBuffer).rotate().greyscale();
	if (scale < 1) {
		grayPipeline.resize({
			width: Math.max(1, Math.round(width * scale)),
			height: Math.max(1, Math.round(height * scale)),
			fit: "inside",
		});
	}
	const { data: grayData, info: grayInfo } = await grayPipeline.raw().toBuffer({ resolveWithObject: true });
	const gray = new Uint8Array(grayData.buffer, grayData.byteOffset, grayData.byteLength);
	const wxaBoxes = detectWxaCodeBoxes(gray, grayInfo.width, grayInfo.height);

	const scaleX = width / grayInfo.width;
	const scaleY = height / grayInfo.height;
	for (const box of wxaBoxes) {
		const mapped = clampBox(
			box.left * scaleX,
			box.top * scaleY,
			(box.left + box.width) * scaleX,
			(box.top + box.height) * scaleY,
			width,
			height,
			"wxacode",
		);
		if (mapped) detectedBoxes.push(mapped);
	}

	return {
		width,
		height,
		boxes: deduplicateBoxes(detectedBoxes),
	};
}

/**
 * 对单张图片检测并涂白所有二维码与微信葵花码；未检测到码时不修改原文件
 */
export async function maskQrCodesInImageFile(imgPath: string): Promise<number> {
	const originalBuffer = await fs.promises.readFile(imgPath);
	const { width, height, boxes } = await detectAllCodeBoxesInBuffer(originalBuffer);

	if (boxes.length === 0) {
		return 0;
	}

	const rectsSvg = boxes
		.map((b) => `<rect x="${b.left}" y="${b.top}" width="${b.width}" height="${b.height}" fill="#ffffff" />`)
		.join("");
	const overlaySvg = Buffer.from(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${rectsSvg}</svg>`,
	);

	const ext = path.extname(imgPath).toLowerCase();
	let pipeline = sharp(originalBuffer)
		.rotate()
		.composite([{ input: overlaySvg, top: 0, left: 0 }]);

	if (ext === ".jpg" || ext === ".jpeg") {
		pipeline = pipeline.jpeg({ quality: 92 });
	} else if (ext === ".png") {
		pipeline = pipeline.png();
	} else if (ext === ".gif") {
		pipeline = pipeline.gif();
	}

	const outputBuffer = await pipeline.toBuffer();
	const tmpPath = `${imgPath}.tmp`;
	await fs.promises.writeFile(tmpPath, outputBuffer);
	fs.renameSync(tmpPath, imgPath);

	return boxes.length;
}

/**
 * 重新生成效果图对应的缩略图（原子覆盖旧缩略图）
 */
async function regenerateEffectThumbnail(effectImgPath: string, effectPath: string, thumbPath: string): Promise<void> {
	const thumbEffectPath = path.join(thumbPath, "效果图");
	const relativePath = path.relative(effectPath, effectImgPath);
	const targetThumbPath = path.join(thumbEffectPath, relativePath);
	const targetDir = path.dirname(targetThumbPath);

	if (!fs.existsSync(targetDir)) {
		fs.mkdirSync(targetDir, { recursive: true });
	}

	const tmpThumbPath = `${targetThumbPath}.tmp`;
	await sharp(effectImgPath)
		.resize({
			width: setting.thumbImageMaxWidth,
			height: setting.thumbImageMaxWidth,
			fit: "inside",
			withoutEnlargement: true,
		})
		.toFile(tmpThumbPath);
	fs.renameSync(tmpThumbPath, targetThumbPath);
	console.log(`已重新生成效果图缩略图: ${targetThumbPath}`);
}

/**
 * 批量遮盖素材文件夹与效果图文件夹内所有图片的二维码与微信葵花码；
 * 效果图发生遮盖修改时同步重新生成对应的缩略图
 */
export async function FUN_遮盖图片二维码(
	materialPath: string,
	effectPath?: string,
	thumbPath?: string,
): Promise<{
	scannedCount: number;
	modifiedImageCount: number;
	maskedCodeCount: number;
	regeneratedThumbCount: number;
}> {
	const concurrencyLimit = 6;

	let scannedCount = 0;
	let modifiedImageCount = 0;
	let maskedCodeCount = 0;
	let regeneratedThumbCount = 0;

	const processFolder = async (folderPath: string, isEffectFolder: boolean) => {
		if (!fs.existsSync(folderPath)) return;

		const imageFileList = FUN_递归遍历文件夹(folderPath, setting.imageSuffixList);
		const validImages = imageFileList.filter((imgPath) => {
			const parentDirName = path.basename(path.dirname(imgPath)).toLowerCase();
			return parentDirName !== "link" && parentDirName !== "links";
		});

		for (let i = 0; i < validImages.length; i += concurrencyLimit) {
			const batch = validImages.slice(i, i + concurrencyLimit);
			await Promise.all(
				batch.map(async (imgPath) => {
					scannedCount++;
					try {
						const maskedCount = await maskQrCodesInImageFile(imgPath);
						if (maskedCount > 0) {
							modifiedImageCount++;
							maskedCodeCount += maskedCount;
							console.log(`已遮盖二维码 (${maskedCount} 个): ${imgPath}`);

							if (isEffectFolder && thumbPath) {
								await regenerateEffectThumbnail(imgPath, folderPath, thumbPath);
								regeneratedThumbCount++;
							}
						}
					} catch (error) {
						console.error(`遮盖二维码失败: ${imgPath}`, error);
					}
				}),
			);
		}
	};

	await processFolder(materialPath, false);
	if (effectPath) {
		await processFolder(effectPath, true);
	}

	console.log(
		`二维码遮盖完成: 共扫描 ${scannedCount} 张图片，修改 ${modifiedImageCount} 张，累计遮盖 ${maskedCodeCount} 个二维码/葵花码，重建效果图缩略图 ${regeneratedThumbCount} 张`,
	);

	return { scannedCount, modifiedImageCount, maskedCodeCount, regeneratedThumbCount };
}
