import { adlayerNames, psAdLayerNameReplayceList } from "./photoshop-rules";

const shopList = ["小夕素材", "泡泡素材", "饭桶设计"];
const imageSuffixList = [".jpg", ".jpeg", ".png", ".gif"];
const zipSuffixList = [".zip", ".rar", ".7z"];
const materialSuffixList = [".psd", ".psb", ".ai", ".eps", ".ppt", ".pptx"];
const thumbImageMaxWidth = 800;
const psdExportMaxShortEdge = 1500;
const psdExportMaxLongEdge = 6000;
const adSuffixList = [".txt", ".pdf", ".docx", ".html", ".DS_Store", ".url", ".doc"];
const stWidth = 2000;
const stHeight = 2000;
const xqWidth = 2000;
const stHeijingHeight = 250;
const stStyleList = ["黑鲸", "T500"];
const stLayoutList = [
	"ST_固定裁剪",
	"ST_列_自适应",
	"ST_列_固定尺寸",
	"ST_行_自适应",
	"ST_行_固定尺寸",
	"ST_1大_1小",
	"ST_横版_1221",
	"ST_竖版_1221",
	"ST_1大列2小列",
];
const stImageOrderList = ["有序", "随机"];
const logoSize = 100;

/**
 * 全局业务配置常量
 */
export const setting = {
	psAdLayerNameReplayceList,
	adlayerNames,
	logoSize,
	stLayoutList,
	stStyleList,
	stImageOrderList,
	shopList,
	imageSuffixList,
	thumbImageMaxWidth,
	psdExportMaxShortEdge,
	psdExportMaxLongEdge,
	zipSuffixList,
	materialSuffixList,
	adSuffixList,
	stWidth,
	stHeight,
	xqWidth,
	stHeijingHeight,
};

export type fontWeight = "Thin" | "ExtraLight" | "Light" | "Regular" | "Text" | "Medium" | "SemiBold" | "Bold";
