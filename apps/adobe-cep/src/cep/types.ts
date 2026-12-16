export interface CepResult<T = unknown> {
	ok: boolean;
	message: string;
	data: T | null;
}

export interface PsDocumentInfo {
	hasDocument: boolean;
	name?: string;
	filePath?: string;
	saved?: boolean;
	width?: number;
	height?: number;
	layerCount?: number;
}

export interface PsExportOptions {
	maxEdge: number;
	trimTransparent: boolean;
	overwrite: boolean;
	closeAfterExport: boolean;
}

export interface PsExportResultData {
	files: string[];
	trimmed?: boolean;
	closed?: boolean;
	width?: number;
	height?: number;
	count?: number;
}

export interface AiDocumentInfo {
	hasDocument: boolean;
	name?: string;
	filePath?: string;
	saved?: boolean;
	artboardCount?: number;
	selectionCount?: number;
	colorSpace?: string;
}

export interface AiExportOptions {
	minShortestEdge: number;
	convertEpsToAi: boolean;
	closeAfterExport: boolean;
}

export interface AiArtboardResultData {
	artboardIndex: number;
	artboardCount: number;
	width: number;
	height: number;
}

export interface AiExportResultData {
	count: number;
	files: string[];
	epsConverted: boolean;
	closed: boolean;
}

export interface HostThemeInfo {
	mode: "dark" | "light";
	backgroundColor: string;
}

export interface PanelLogEntry {
	id: string;
	time: string;
	level: "success" | "error" | "info";
	message: string;
	details?: string[];
}
