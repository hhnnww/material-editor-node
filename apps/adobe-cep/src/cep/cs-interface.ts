import type { CepResult, HostThemeInfo } from "./types";

interface AdobeCepColor {
	red: number;
	green: number;
	blue: number;
	alpha?: number;
}

interface AdobeCepHostEnvironment {
	appName?: string;
	appId?: string;
	appVersion?: string;
	appSkinInfo?: {
		panelBackgroundColor?: {
			color?: AdobeCepColor;
		};
	};
}

interface AdobeCepGlobal {
	evalScript: (script: string, callback?: (result: string) => void) => void;
	getHostEnvironment: () => string;
	getSystemPath: (pathType: string) => string;
	addEventListener: (type: string, listener: (event: unknown) => void) => void;
	removeEventListener: (type: string, listener: (event: unknown) => void) => void;
}

declare global {
	interface Window {
		__adobe_cep__?: AdobeCepGlobal;
	}
}

export function isCepEnvironment(): boolean {
	return typeof window !== "undefined" && typeof window.__adobe_cep__ !== "undefined";
}

export function parseCepResult<T = unknown>(raw: string): CepResult<T> {
	if (!raw || raw === "EvalScript error.") {
		return {
			ok: false,
			message: raw === "EvalScript error." ? "ExtendScript 执行异常（请检查宿主脚本或当前文档状态）" : "宿主未返回结果",
			data: null,
		};
	}
	try {
		const parsed = JSON.parse(raw) as CepResult<T>;
		if (typeof parsed === "object" && parsed !== null && typeof parsed.ok === "boolean") {
			return parsed;
		}
		return { ok: true, message: String(raw), data: null };
	} catch {
		return { ok: false, message: `无法解析宿主返回: ${raw}`, data: null };
	}
}

export function buildHostCall(
	namespace: string,
	method: string,
	args: unknown[] = [],
	hostScriptPath?: string,
): string {
	const serializedArgs = args.map((arg) => JSON.stringify(arg)).join(", ");
	const invoke = `${namespace}.${method}(${serializedArgs})`;
	if (!hostScriptPath) {
		return invoke;
	}
	const normalized = hostScriptPath.replace(/\\/g, "/");
	return `$.evalFile(${JSON.stringify(normalized)}); ${invoke}`;
}

export function getHostScriptPath(): string | undefined {
	if (!isCepEnvironment()) return undefined;
	try {
		const extPath = window.__adobe_cep__?.getSystemPath("extension");
		if (!extPath) return undefined;
		return `${extPath.replace(/\\/g, "/").replace(/\/$/, "")}/jsx/host.jsx`;
	} catch {
		return undefined;
	}
}

export function reloadPanel(): void {
	if (typeof window !== "undefined") {
		window.location.reload();
	}
}

export function evalHostMethod<T = unknown>(
	namespace: string,
	method: string,
	args: unknown[] = [],
): Promise<CepResult<T>> {
	const script = buildHostCall(namespace, method, args, getHostScriptPath());

	if (!isCepEnvironment()) {
		return Promise.resolve({
			ok: true,
			message: `[浏览器预览模式] 已模拟调用 ${script}`,
			data: null,
		});
	}

	return new Promise((resolve) => {
		window.__adobe_cep__?.evalScript(script, (rawResult) => {
			resolve(parseCepResult<T>(rawResult));
		});
	});
}

function rgbToHex(c: AdobeCepColor): string {
	const toHex = (n: number) =>
		Math.max(0, Math.min(255, Math.round(n)))
			.toString(16)
			.padStart(2, "0");
	return `#${toHex(c.red)}${toHex(c.green)}${toHex(c.blue)}`;
}

export function getHostThemeInfo(): HostThemeInfo {
	const fallback: HostThemeInfo = {
		mode: "dark",
		backgroundColor: "#323232",
	};

	if (!isCepEnvironment()) {
		return fallback;
	}

	try {
		const raw = window.__adobe_cep__?.getHostEnvironment();
		if (!raw) return fallback;
		const env = JSON.parse(raw) as AdobeCepHostEnvironment;
		const color = env.appSkinInfo?.panelBackgroundColor?.color;
		if (!color) return fallback;
		const luminance = 0.299 * color.red + 0.587 * color.green + 0.114 * color.blue;
		return {
			mode: luminance > 128 ? "light" : "dark",
			backgroundColor: rgbToHex(color),
		};
	} catch {
		return fallback;
	}
}

export function subscribeHostTheme(onChange: (theme: HostThemeInfo) => void): () => void {
	if (!isCepEnvironment()) {
		return () => {};
	}
	const eventName = "com.adobe.csxs.events.ThemeColorChanged";
	const handler = () => {
		onChange(getHostThemeInfo());
	};
	window.__adobe_cep__?.addEventListener(eventName, handler);
	return () => {
		window.__adobe_cep__?.removeEventListener(eventName, handler);
	};
}
