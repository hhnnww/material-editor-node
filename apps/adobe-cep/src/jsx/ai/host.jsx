/* Illustrator CEP Host Script (ES3) */
(function () {
	var util = $._MATERIAL_CEP_UTIL;

	function getSimpleBounds(item, useVisible) {
		try {
			var b = useVisible ? item.visibleBounds : item.geometricBounds;
			if (b && b.length === 4) {
				return [b[0], b[1], b[2], b[3]];
			}
		} catch (e) {
			// 忽略无法读取边界的对象
		}
		return null;
	}

	function findClippingMask(groupItem) {
		for (var i = 0; i < groupItem.pageItems.length; i++) {
			var child = groupItem.pageItems[i];
			if (child.typename === "PathItem" && child.clipping) {
				return child;
			}
			if (
				child.typename === "CompoundPathItem" &&
				child.pathItems.length > 0 &&
				child.pathItems[0].clipping
			) {
				return child;
			}
		}
		return null;
	}

	function unionBounds(a, b) {
		if (!a) {
			return [b[0], b[1], b[2], b[3]];
		}
		if (!b) {
			return [a[0], a[1], a[2], a[3]];
		}
		return [
			Math.min(a[0], b[0]),
			Math.max(a[1], b[1]),
			Math.max(a[2], b[2]),
			Math.min(a[3], b[3])
		];
	}

	function getItemBounds(item, useVisible) {
		if (!item || item.hidden) {
			return null;
		}
		if (item.typename === "PathItem" && item.guides) {
			return null;
		}
		if (item.typename === "GroupItem") {
			if (item.clipped) {
				var mask = findClippingMask(item);
				if (mask) {
					return getSimpleBounds(mask, useVisible);
				}
				return getSimpleBounds(item, useVisible);
			}
			var acc = null;
			for (var i = 0; i < item.pageItems.length; i++) {
				var childBounds = getItemBounds(item.pageItems[i], useVisible);
				if (childBounds) {
					acc = unionBounds(acc, childBounds);
				}
			}
			return acc || getSimpleBounds(item, useVisible);
		}
		return getSimpleBounds(item, useVisible);
	}

	function getDocumentInfo() {
		try {
			if (app.documents.length === 0) {
				return util.ok("当前未打开 Illustrator 文档", { hasDocument: false });
			}
			var doc = app.activeDocument;
			var selCount = doc.selection && doc.selection instanceof Array ? doc.selection.length : 0;
			var saved = true;
			var filePath = "";
			try {
				filePath = doc.fullName.fsName;
			} catch (e) {
				saved = false;
			}
			return util.ok("已读取当前文档", {
				hasDocument: true,
				name: decodeURI(doc.name),
				filePath: filePath,
				saved: saved,
				artboardCount: doc.artboards.length,
				selectionCount: selCount,
				colorSpace: doc.documentColorSpace === DocumentColorSpace.RGB ? "RGB" : "CMYK"
			});
		} catch (e) {
			return util.err("读取文档信息失败", e);
		}
	}

	/**
	 * 根据当前选中对象的合并可见边界新建画板（自动适配剪切蒙版）
	 */
	function addArtboardFromSelection() {
		try {
			if (app.documents.length === 0) {
				return util.err("请先打开一个 Illustrator 文档");
			}
			var doc = app.activeDocument;
			var sel = doc.selection;
			if (!sel || !(sel instanceof Array) || sel.length === 0) {
				return util.err("请先选中至少一个对象");
			}

			var merged = null;
			for (var i = 0; i < sel.length; i++) {
				var b = getItemBounds(sel[i], true);
				if (b) {
					merged = unionBounds(merged, b);
				}
			}

			if (!merged) {
				return util.err("无法计算选中对象的可见边界");
			}

			var width = Math.round(merged[2] - merged[0]);
			var height = Math.round(merged[1] - merged[3]);
			if (width < 1 || height < 1) {
				return util.err("选中对象的边界尺寸无效");
			}

			doc.artboards.add(merged);
			var newIndex = doc.artboards.length - 1;
			doc.artboards.setActiveArtboardIndex(newIndex);

			return util.ok("已创建第 " + (newIndex + 1) + " 个画板 (" + width + "×" + height + " pt)", {
				artboardIndex: newIndex + 1,
				artboardCount: doc.artboards.length,
				width: width,
				height: height
			});
		} catch (e) {
			return util.err("创建画板失败", e);
		}
	}

	/**
	 * 导出当前文档全部画板为 PNG
	 * @param {number} minShortestEdge 最短边像素下限（默认 1500）
	 * @param {boolean} convertEpsToAi 若当前是 EPS 是否另存为 AI 并删除原 EPS
	 * @param {boolean} closeAfterExport 导出后是否保存并关闭文档
	 */
	function exportArtboardsPng(minShortestEdge, convertEpsToAi, closeAfterExport) {
		try {
			if (app.documents.length === 0) {
				return util.err("没有打开的文档");
			}

			var doc = app.activeDocument;
			var sourceFile;
			try {
				sourceFile = doc.fullName;
			} catch (e) {
				return util.err("请先保存当前文档后再导出");
			}

			var minEdge = typeof minShortestEdge === "number" && minShortestEdge > 0 ? minShortestEdge : 1500;
			var folder = sourceFile.parent;
			var fileName = decodeURI(sourceFile.displayName);
			var ext = fileName.substring(fileName.lastIndexOf(".") + 1).toLowerCase();
			var stem = fileName.replace(/\.[^\.]+$/, "");
			var epsConverted = false;

			if (convertEpsToAi && ext === "eps") {
				var aiFile = new File(folder.fsName + "/" + stem + ".ai");
				var saveOptions = new IllustratorSaveOptions();
				doc.saveAs(aiFile, saveOptions);
				try {
					sourceFile.remove();
					epsConverted = true;
				} catch (removeErr) {
					// 忽略删除原 EPS 失败，继续导出
				}
			}

			if (doc.documentColorSpace !== DocumentColorSpace.RGB) {
				doc.documentColorSpace = DocumentColorSpace.RGB;
			}

			var exportOptions = new ExportOptionsPNG24();
			exportOptions.antiAliasing = true;
			exportOptions.artBoardClipping = true;
			exportOptions.transparency = true;
			exportOptions.matte = false;

			var artboardCount = doc.artboards.length;
			var exportedFiles = [];

			for (var i = 0; i < artboardCount; i++) {
				doc.artboards.setActiveArtboardIndex(i);

				var rect = doc.artboards[i].artboardRect;
				var width = Math.abs(rect[2] - rect[0]);
				var height = Math.abs(rect[1] - rect[3]);
				var shortest = Math.min(width, height);
				var scale = 1.0;

				if (shortest > 0 && shortest < minEdge) {
					scale = minEdge / shortest;
				}

				// Illustrator ExportOptionsPNG24 缩放比例上限约为 776.19%
				var scalePercent = Math.min(scale * 100, 776);
				exportOptions.horizontalScale = scalePercent;
				exportOptions.verticalScale = scalePercent;

				var pngFile = new File(folder.fsName + "/" + stem + "-" + (i + 1) + ".png");
				doc.exportFile(pngFile, ExportType.PNG24, exportOptions);
				exportedFiles.push(pngFile.fsName);
			}

			if (closeAfterExport) {
				doc.close(SaveOptions.SAVECHANGES);
			}

			return util.ok("已导出 " + exportedFiles.length + " 个画板 PNG" + (epsConverted ? "（EPS 已转 AI）" : ""), {
				count: exportedFiles.length,
				files: exportedFiles,
				epsConverted: epsConverted,
				closed: !!closeAfterExport
			});
		} catch (e) {
			return util.err("导出画板 PNG 失败", e);
		}
	}

	$._MATERIAL_CEP_AI = {
		getDocumentInfo: getDocumentInfo,
		addArtboardFromSelection: addArtboardFromSelection,
		exportArtboardsPng: exportArtboardsPng
	};
})();
