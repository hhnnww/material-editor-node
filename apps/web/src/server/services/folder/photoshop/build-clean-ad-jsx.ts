export interface PsdTextReplaceRule {
	ori: string;
	dst: string;
}

/**
 * 生成可在 Photoshop ExtendScript (ES3) 进程内单次执行的广告清理脚本。
 *
 * 优化点：
 * 1. 使用 ActionManager (executeActionGet + numberOfLayers) 扁平扫描所有图层（含嵌套图层组），
 *    彻底消除 Node <-> Photoshop 跨进程 COM 逐层往返开销。
 * 2. 广告图层名称使用 O(1) 哈希表匹配，文字替换在内存中一次性计算完毕后再写回。
 * 3. 全程包裹在 activeDocument.suspendHistory 中，合并为单条历史记录，减少重绘。
 */
export function buildCleanPsdAdJsx(adlayerNames: string[], replaceRules: PsdTextReplaceRule[]): string {
	const adNameMap: Record<string, true> = {};
	for (const name of adlayerNames) {
		const normalized = name.trim().toLowerCase();
		if (normalized) {
			adNameMap[normalized] = true;
		}
	}

	const normalizedRules = replaceRules
		.filter((rule) => rule.ori.length > 0)
		.map((rule) => ({
			ori: rule.ori.toUpperCase(),
			dst: rule.dst.toLowerCase(),
		}));

	return [
		"var __cleanPsdAdsResult__ = '';",
		"function __cleanPsdAds__() {",
		`  var adNameMap = ${JSON.stringify(adNameMap)};`,
		`  var replaceRules = ${JSON.stringify(normalizedRules)};`,
		"  var doc = app.activeDocument;",
		"  var cTID = charIDToTypeID;",
		"  var sTID = stringIDToTypeID;",
		"  var docRef = new ActionReference();",
		"  docRef.putProperty(cTID('Prpr'), sTID('numberOfLayers'));",
		"  docRef.putEnumerated(cTID('Dcmn'), cTID('Ordn'), cTID('Trgt'));",
		"  var numLayers = executeActionGet(docRef).getInteger(sTID('numberOfLayers'));",
		"  var kLayerKind = sTID('layerKind');",
		"  var kLayerId = cTID('LyrI');",
		"  var kName = cTID('Nm  ');",
		"  var kText = cTID('Txt ');",
		"  var deleteIds = [];",
		"  var textUpdates = [];",
		"  for (var i = numLayers; i >= 1; i--) {",
		"    var lyrRef = new ActionReference();",
		"    lyrRef.putIndex(cTID('Lyr '), i);",
		"    var desc;",
		"    try {",
		"      desc = executeActionGet(lyrRef);",
		"    } catch (e) {",
		"      continue;",
		"    }",
		"    var layerKind = desc.hasKey(kLayerKind) ? desc.getInteger(kLayerKind) : 0;",
		"    if (layerKind === 7) {",
		"      continue;",
		"    }",
		"    var layerId = desc.getInteger(kLayerId);",
		"    if (layerKind === 3) {",
		"      if (desc.hasKey(kText)) {",
		"        var txtDesc = desc.getObjectValue(kText);",
		"        if (txtDesc.hasKey(kText)) {",
		"          var rawText = txtDesc.getString(kText);",
		"          var upperText = rawText.toUpperCase();",
		"          var matched = false;",
		"          for (var r = 0; r < replaceRules.length; r++) {",
		"            var rule = replaceRules[r];",
		"            if (upperText.indexOf(rule.ori) !== -1) {",
		"              matched = true;",
		"              upperText = upperText.split(rule.ori).join(rule.dst);",
		"            }",
		"          }",
		"          if (matched) {",
		"            textUpdates.push({ id: layerId, text: upperText.toLowerCase() });",
		"          }",
		"        }",
		"      }",
		"    } else {",
		"      var layerName = desc.getString(kName).replace(/^\\s+|\\s+$/g, '').toLowerCase();",
		"      if (adNameMap[layerName]) {",
		"        deleteIds.push(layerId);",
		"      }",
		"    }",
		"  }",
		"  function selectLayerById(id) {",
		"    var selRef = new ActionReference();",
		"    selRef.putIdentifier(cTID('Lyr '), id);",
		"    var selDesc = new ActionDescriptor();",
		"    selDesc.putReference(cTID('null'), selRef);",
		"    selDesc.putBoolean(cTID('MkVs'), false);",
		"    executeAction(cTID('slct'), selDesc, DialogModes.NO);",
		"  }",
		"  var deletedCount = 0;",
		"  for (var d = 0; d < deleteIds.length; d++) {",
		"    try {",
		"      selectLayerById(deleteIds[d]);",
		"      var delLayer = doc.activeLayer;",
		"      if (delLayer.allLocked) {",
		"        delLayer.allLocked = false;",
		"      }",
		"      delLayer.remove();",
		"      deletedCount++;",
		"    } catch (e) {}",
		"  }",
		"  var replacedCount = 0;",
		"  for (var t = 0; t < textUpdates.length; t++) {",
		"    try {",
		"      selectLayerById(textUpdates[t].id);",
		"      var txtLayer = doc.activeLayer;",
		"      if (txtLayer.allLocked) {",
		"        txtLayer.allLocked = false;",
		"      }",
		"      txtLayer.textItem.font = 'IBMPlexSansSC-Light';",
		"      txtLayer.textItem.contents = textUpdates[t].text;",
		"      replacedCount++;",
		"    } catch (e) {}",
		"  }",
		"  __cleanPsdAdsResult__ = '{\"scanned\":' + numLayers + ',\"deleted\":' + deletedCount + ',\"replaced\":' + replacedCount + '}';",
		"}",
		"app.activeDocument.suspendHistory('清理广告图层', '__cleanPsdAds__()');",
		"__cleanPsdAdsResult__;",
	].join("\n");
}
