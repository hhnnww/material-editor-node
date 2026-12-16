import path from "node:path";
import winax from "winax";
import { setting } from "#/config";
import { calculatePsdExportSize } from "./calculate-export-size";

const PS_UNITS_PIXELS = 1; // PsUnits.psPixels
const PS_MODE_RGB = 2; // PsDocumentMode.psRGB
const PS_CHANGE_MODE_RGB = 2; // PsChangeMode.psConvertToRGB
const PS_RESAMPLE_BICUBIC_SHARPER = 6; // PsResampleMethod.psBicubicSharper
const PS_SAVE_FOR_WEB = 2; // PsExportType.psSaveForWeb
const PS_SAVE_DOCUMENT_TYPE_PNG = 13; // PsSaveDocumentType.psPNGSave
const PS_DO_NOT_SAVE_CHANGES = 2; // PsSaveOptions.psDoNotSaveChanges

/**
 * 将 Photoshop 当前激活的 PSD/PSB 文档导出为同名 PNG-24 预览图（保留透明通道）。
 *
 * 全程在合并图层的临时副本上执行转 8-bit RGB、等比缩放与导出，绝不修改原始 PSD 文档。
 */
export function FUN_当前PSD导出PNG(props: { materialPath: string; app?: winax.Object }) {
	const app = props.app ?? new winax.Object("Photoshop.Application");
	const originalDoc = app.activeDocument;
	const originalUnits = app.Preferences.RulerUnits;

	const psdDir = path.dirname(props.materialPath);
	const psdStem = path.basename(props.materialPath, path.extname(props.materialPath));
	const targetImagePath = path.join(psdDir, `${psdStem}.png`);

	let exportDoc: winax.Object | null = null;

	try {
		app.Preferences.RulerUnits = PS_UNITS_PIXELS;

		// 复制合并后的临时副本（mergeLayersOnly = true），保留透明通道且不改动原 PSD
		const duplicatedDoc = originalDoc.Duplicate("__export_temp__", true);
		exportDoc = duplicatedDoc;

		// 规范化色彩模式与位深，避免 CMYK / 16-bit / 32-bit 导致体积暴涨或偏色
		if (Number(duplicatedDoc.Mode) !== PS_MODE_RGB) {
			duplicatedDoc.ChangeMode(PS_CHANGE_MODE_RGB);
		}
		if (Number(duplicatedDoc.BitsPerChannel) !== 8) {
			duplicatedDoc.BitsPerChannel = 8;
		}

		const currentWidth = Number(duplicatedDoc.Width);
		const currentHeight = Number(duplicatedDoc.Height);
		const targetSize = calculatePsdExportSize(currentWidth, currentHeight, {
			maxShortEdge: setting.psdExportMaxShortEdge,
			maxLongEdge: setting.psdExportMaxLongEdge,
		});

		if (targetSize.shouldResize) {
			duplicatedDoc.ResizeImage(targetSize.width, targetSize.height, 72, PS_RESAMPLE_BICUBIC_SHARPER);
		}

		try {
			const exportOptions = new winax.Object("Photoshop.ExportOptionsSaveForWeb");
			exportOptions.Format = PS_SAVE_DOCUMENT_TYPE_PNG;
			exportOptions.PNG8 = false;
			exportOptions.Transparency = true;
			exportOptions.Interlaced = false;
			exportOptions.IncludeProfile = false;
			duplicatedDoc.Export(targetImagePath, PS_SAVE_FOR_WEB, exportOptions);
		} catch (saveForWebErr) {
			console.warn(`SaveForWeb 导出失败，降级为 PNGSaveOptions: ${targetImagePath}`, saveForWebErr);
			const pngOptions = new winax.Object("Photoshop.PNGSaveOptions");
			pngOptions.Compression = 6;
			pngOptions.Interlaced = false;
			duplicatedDoc.SaveAs(targetImagePath, pngOptions, true);
		}
	} finally {
		if (exportDoc) {
			try {
				exportDoc.Close(PS_DO_NOT_SAVE_CHANGES);
			} catch (closeErr) {
				console.warn("关闭 PSD 临时导出副本失败:", closeErr);
			}
		}

		try {
			app.ActiveDocument = originalDoc;
		} catch {
			// 忽略激活原文档时的偶发 COM 异常
		}

		try {
			app.Preferences.RulerUnits = originalUnits;
		} catch {
			// 忽略恢复标尺单位时的偶发 COM 异常
		}
	}
}
