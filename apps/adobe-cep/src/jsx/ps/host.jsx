/* Photoshop CEP Host Script (ES3) */
(function () {
	var util = $._MATERIAL_CEP_UTIL;

	function normalizeToRgb8(targetDoc) {
		if (targetDoc.mode === DocumentMode.BITMAP) {
			targetDoc.changeMode(ChangeMode.GRAYSCALE);
		}
		if (targetDoc.mode !== DocumentMode.RGB) {
			targetDoc.changeMode(ChangeMode.RGB);
		}
		if (targetDoc.bitsPerChannel !== BitsPerChannelType.EIGHT) {
			targetDoc.bitsPerChannel = BitsPerChannelType.EIGHT;
		}
	}

	function resolveTargetPngFile(folder, stem, overwrite) {
		var pngFile = new File(folder.fsName + "/" + stem + ".png");
		if (overwrite) {
			return pngFile;
		}
		var index = 1;
		while (pngFile.exists) {
			pngFile = new File(folder.fsName + "/" + stem + "-" + index + ".png");
			index++;
		}
		return pngFile;
	}

	function getDocumentInfo() {
		try {
			if (app.documents.length === 0) {
				return util.ok("当前未打开 PSD 文档", { hasDocument: false });
			}
			var doc = app.activeDocument;
			var saved = true;
			var filePath = "";
			try {
				filePath = doc.fullName.fsName;
			} catch (e) {
				saved = false;
			}
			return util.ok("已读取当前文档", {
				hasDocument: true,
				name: doc.name,
				filePath: filePath,
				saved: saved,
				width: Math.round(doc.width.as("px")),
				height: Math.round(doc.height.as("px")),
				layerCount: doc.layers.length
			});
		} catch (e) {
			return util.err("读取文档信息失败", e);
		}
	}

	/**
	 * 导出当前 PSD 预览 PNG
	 * @param {number} maxEdge 最长边像素上限（默认 2500，<=0 表示不缩放）
	 * @param {boolean} trimTransparent 是否先裁切透明像素
	 * @param {boolean} overwrite 是否覆盖同名 PNG（false 时自动递增编号）
	 * @param {boolean} closeAfterExport 导出后是否关闭原 PSD（不保存额外修改）
	 */
	function exportPreviewPng(maxEdge, trimTransparent, overwrite, closeAfterExport) {
		if (app.documents.length === 0) {
			return util.err("请先打开一个 PSD 文档");
		}

		var doc = app.activeDocument;
		var psdFile;
		try {
			psdFile = doc.fullName;
		} catch (e) {
			return util.err("请先保存当前 PSD 文档后再导出");
		}

		var limitEdge = typeof maxEdge === "number" && maxEdge > 0 ? maxEdge : 2500;
		var folder = psdFile.parent;
		var stem = decodeURI(psdFile.name).replace(/\.[^\.]+$/, "");
		var pngFile = resolveTargetPngFile(folder, stem, !!overwrite);
		var tempPngFile = new File(Folder.temp.fsName + "/ps_export_" + new Date().getTime() + ".png");

		var sfwOptions = new ExportOptionsSaveForWeb();
		sfwOptions.format = SaveDocumentType.PNG;
		sfwOptions.PNG8 = false;
		sfwOptions.transparency = true;
		sfwOptions.interlaced = false;
		sfwOptions.includeProfile = false;
		sfwOptions.optimized = true;

		var tempDoc = null;
		var prevDialogs = app.displayDialogs;
		var prevRulerUnits = app.preferences.rulerUnits;
		var trimmed = false;
		var finalW = 0;
		var finalH = 0;

		try {
			app.displayDialogs = DialogModes.NO;
			app.preferences.rulerUnits = Units.PIXELS;

			if (trimTransparent) {
				var beforeW = doc.width.as("px");
				var beforeH = doc.height.as("px");
				try {
					doc.trim(TrimType.TRANSPARENT, true, true, true, true);
					trimmed = doc.width.as("px") !== beforeW || doc.height.as("px") !== beforeH;
				} catch (trimErr) {
					// 含背景层、画板或无透明边框时跳过裁切
				}
				if (trimmed) {
					doc.save();
				}
			}

			tempDoc = doc.duplicate("temp_export", true);
			normalizeToRgb8(tempDoc);

			var w = tempDoc.width.as("px");
			var h = tempDoc.height.as("px");
			var longest = Math.max(w, h);
			if (limitEdge > 0 && longest > limitEdge) {
				var scale = limitEdge / longest;
				var targetW = Math.max(1, Math.round(w * scale));
				var targetH = Math.max(1, Math.round(h * scale));
				tempDoc.resizeImage(
					UnitValue(targetW, "px"),
					UnitValue(targetH, "px"),
					null,
					ResampleMethod.BICUBICSHARPER
				);
			}

			finalW = Math.round(tempDoc.width.as("px"));
			finalH = Math.round(tempDoc.height.as("px"));

			// 先导出到纯 ASCII 临时路径，规避 SaveForWeb 中文文件名乱码
			tempDoc.exportDocument(tempPngFile, ExportType.SAVEFORWEB, sfwOptions);

			if (overwrite && pngFile.exists) {
				pngFile.remove();
			}
			if (!tempPngFile.copy(pngFile)) {
				throw new Error("无法将导出的 PNG 复制到目标路径: " + pngFile.fsName);
			}
		} catch (e) {
			return util.err("导出 PNG 失败", e);
		} finally {
			app.displayDialogs = prevDialogs;
			app.preferences.rulerUnits = prevRulerUnits;
			if (tempPngFile.exists) {
				tempPngFile.remove();
			}
			if (tempDoc !== null) {
				tempDoc.close(SaveOptions.DONOTSAVECHANGES);
			}
		}

		if (closeAfterExport) {
			doc.close(SaveOptions.DONOTSAVECHANGES);
		}

		return util.ok("已导出 " + decodeURI(pngFile.name) + " (" + finalW + "×" + finalH + ")", {
			files: [pngFile.fsName],
			trimmed: trimmed,
			closed: !!closeAfterExport,
			width: finalW,
			height: finalH
		});
	}

	/**
	 * 逐一导出根级所有可见直接子图层/组为独立 PNG（原始分辨率，裁切透明边）
	 */
	function exportRootLayers() {
		if (app.documents.length === 0) {
			return util.err("请先打开一个 PSD 文档");
		}

		var doc = app.activeDocument;
		var psdFile;
		try {
			psdFile = doc.fullName;
		} catch (e) {
			return util.err("请先保存当前 PSD 文档后再运行");
		}

		var folder = psdFile.parent;
		var stem = decodeURI(psdFile.name).replace(/\.[^\.]+$/, "");
		var pngOptions = new PNGSaveOptions();
		pngOptions.compression = 6;
		pngOptions.interlaced = false;

		var workDoc = null;
		var prevDialogs = app.displayDialogs;
		var prevRulerUnits = app.preferences.rulerUnits;
		var exportedFiles = [];

		try {
			app.displayDialogs = DialogModes.NO;
			app.preferences.rulerUnits = Units.PIXELS;

			workDoc = doc.duplicate("temp_export_root_layers", false);
			app.activeDocument = workDoc;

			var visibleIndices = [];
			var i;
			for (i = 0; i < workDoc.layers.length; i++) {
				var topLayer = workDoc.layers[i];
				if (topLayer.visible) {
					visibleIndices.push(i);
				}
				if (topLayer.isBackgroundLayer) {
					topLayer.isBackgroundLayer = false;
				}
			}

			if (visibleIndices.length === 0) {
				return util.err("当前文档根元素下没有可见的直接子元素");
			}

			for (i = 0; i < workDoc.layers.length; i++) {
				workDoc.layers[i].visible = false;
			}

			var exportIndex = 0;
			for (i = 0; i < visibleIndices.length; i++) {
				var layerIndex = visibleIndices[i];
				var targetLayer = workDoc.layers[layerIndex];
				var singleDoc = null;

				try {
					app.activeDocument = workDoc;
					targetLayer.visible = true;

					singleDoc = workDoc.duplicate("temp_single_" + (exportIndex + 1), true);
					app.activeDocument = singleDoc;

					if (singleDoc.layers.length === 0) {
						continue;
					}

					var bounds = singleDoc.activeLayer.bounds;
					var layerWidth = bounds[2].as("px") - bounds[0].as("px");
					var layerHeight = bounds[3].as("px") - bounds[1].as("px");
					if (layerWidth <= 0 || layerHeight <= 0) {
						continue;
					}

					singleDoc.trim(TrimType.TRANSPARENT, true, true, true, true);
					normalizeToRgb8(singleDoc);

					exportIndex++;
					var outFile = new File(folder.fsName + "/" + stem + "-" + exportIndex + ".png");
					if (outFile.exists) {
						outFile.remove();
					}

					singleDoc.saveAs(outFile, pngOptions, true, Extension.LOWERCASE);
					exportedFiles.push(outFile.fsName);
				} finally {
					if (singleDoc !== null) {
						singleDoc.close(SaveOptions.DONOTSAVECHANGES);
						singleDoc = null;
					}
					app.activeDocument = workDoc;
					targetLayer.visible = false;
				}
			}
		} catch (e) {
			return util.err("导出顶层图层失败", e);
		} finally {
			if (workDoc !== null) {
				workDoc.close(SaveOptions.DONOTSAVECHANGES);
			}
			try {
				app.activeDocument = doc;
			} catch (e) {
				// 忽略恢复活动文档异常
			}
			app.displayDialogs = prevDialogs;
			app.preferences.rulerUnits = prevRulerUnits;
		}

		return util.ok("已导出 " + exportedFiles.length + " 个顶层可见图层", {
			count: exportedFiles.length,
			files: exportedFiles
		});
	}

	$._MATERIAL_CEP_PS = {
		getDocumentInfo: getDocumentInfo,
		exportPreviewPng: exportPreviewPng,
		exportRootLayers: exportRootLayers
	};
})();
