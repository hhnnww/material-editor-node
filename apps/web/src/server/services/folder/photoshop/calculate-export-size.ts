export interface PsdExportSizeOptions {
	maxShortEdge?: number;
	maxLongEdge?: number;
}

export interface PsdExportSizeResult {
	width: number;
	height: number;
	shouldResize: boolean;
}

/**
 * 计算 PSD 导出 JPG 的目标像素尺寸（仅缩小不放大）
 *
 * 规则：
 * 1. 优先保证最短边不超过 maxShortEdge（兼顾常规海报与竖版长图清晰度）
 * 2. 同时保证最长边不超过 maxLongEdge（防止超长条图突破 SaveForWeb 8192px 上限）
 * 3. 若原图尺寸已在上限内，则保持原尺寸不缩放
 */
export function calculatePsdExportSize(
	width: number,
	height: number,
	options: PsdExportSizeOptions = {},
): PsdExportSizeResult {
	const safeWidth = Math.round(width);
	const safeHeight = Math.round(height);
	const maxShortEdge = options.maxShortEdge ?? 1500;
	const maxLongEdge = options.maxLongEdge ?? 6000;

	if (safeWidth <= 0 || safeHeight <= 0) {
		return { width: safeWidth, height: safeHeight, shouldResize: false };
	}

	const shortEdge = Math.min(safeWidth, safeHeight);
	const longEdge = Math.max(safeWidth, safeHeight);

	const shortScale = shortEdge > maxShortEdge ? maxShortEdge / shortEdge : 1;
	const longScale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1;
	const scale = Math.min(shortScale, longScale, 1);

	if (scale >= 1) {
		return {
			width: safeWidth,
			height: safeHeight,
			shouldResize: false,
		};
	}

	return {
		width: Math.max(1, Math.round(safeWidth * scale)),
		height: Math.max(1, Math.round(safeHeight * scale)),
		shouldResize: true,
	};
}
