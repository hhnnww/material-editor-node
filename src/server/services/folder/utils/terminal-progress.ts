import { type ChildProcess, spawn } from "node:child_process";
import path from "node:path";

export function formatDuration(ms: number): string {
	if (!Number.isFinite(ms) || ms < 0) return "--";
	if (ms < 1000) return `${Math.round(ms)}ms`;

	const totalSeconds = ms / 1000;
	if (totalSeconds < 60) {
		return `${totalSeconds.toFixed(1)}s`;
	}

	const roundedSeconds = Math.round(totalSeconds);
	const hours = Math.floor(roundedSeconds / 3600);
	const minutes = Math.floor((roundedSeconds % 3600) / 60);
	const seconds = roundedSeconds % 60;

	if (hours > 0) {
		return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
	}
	return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

/** 让出一次事件循环，确保挂起的管道写入和 I/O 及时刷新 */
export function yieldEventLoop(): Promise<void> {
	return new Promise((resolve) => setImmediate(resolve));
}

export interface TerminalProgressOptions {
	label: string;
	total: number;
	skipped?: number;
	barWidth?: number;
}

const SPINNER_CHILD_SCRIPT = `
const init = JSON.parse(process.argv[1]);
const FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const RESET = "\\x1b[0m";
const BOLD = "\\x1b[1m";
const DIM = "\\x1b[90m";
const CYAN = "\\x1b[36m";
const BRIGHT_CYAN = "\\x1b[96m";
const GREEN = "\\x1b[32m";
const YELLOW = "\\x1b[33m";
const RED = "\\x1b[31m";

const { label, total, barWidth, startTime } = init;
let completed = 0;
let lastCompletedElapsedMs = 0;
let failed = 0;
let currentFile = "";
let frameIdx = 0;
let paused = false;

function formatDuration(ms) {
	if (!Number.isFinite(ms) || ms < 0) return "--";
	if (ms < 1000) return Math.round(ms) + "ms";
	const totalSeconds = ms / 1000;
	if (totalSeconds < 60) return totalSeconds.toFixed(1) + "s";
	const roundedSeconds = Math.round(totalSeconds);
	const hours = Math.floor(roundedSeconds / 3600);
	const minutes = Math.floor((roundedSeconds % 3600) / 60);
	const seconds = roundedSeconds % 60;
	if (hours > 0) {
		return hours + "h " + String(minutes).padStart(2, "0") + "m " + String(seconds).padStart(2, "0") + "s";
	}
	return minutes + "m " + String(seconds).padStart(2, "0") + "s";
}

function buildBar(ratio, isFinished) {
	if (isFinished || ratio >= 1) {
		return (isFinished ? GREEN : CYAN) + "━".repeat(barWidth) + RESET;
	}
	const filledLen = completed > 0 ? Math.max(1, Math.round(ratio * barWidth)) : 0;
	if (filledLen >= barWidth) {
		return CYAN + "━".repeat(barWidth) + RESET;
	}
	const emptyLen = Math.max(0, barWidth - filledLen - (filledLen > 0 ? 1 : 0));
	const filledPart = filledLen > 0 ? CYAN + "━".repeat(filledLen) + BRIGHT_CYAN + "╺" : "";
	const emptyPart = emptyLen > 0 ? DIM + "━".repeat(emptyLen) : "";
	return filledPart + emptyPart + RESET;
}

function render(isFinished) {
	if (paused && !isFinished) return;

	const ratio = total > 0 ? Math.min(1, completed / total) : 1;
	const bar = buildBar(ratio, isFinished);
	const percent = (ratio * 100).toFixed(1).padStart(5, " ");

	const elapsedMs = Date.now() - startTime;
	const avgMs = completed > 0 ? lastCompletedElapsedMs / completed : Number.NaN;
	const remainingCount = Math.max(0, total - completed);
	const currentItemElapsed = Math.max(0, elapsedMs - lastCompletedElapsedMs);
	const etaMs = completed > 0 ? Math.max(0, avgMs * remainingCount - currentItemElapsed) : Number.NaN;

	const avgText = completed > 0 ? formatDuration(avgMs) + "/个" : "--";
	const etaText = isFinished ? "0.0s" : completed > 0 ? formatDuration(etaMs) : "--";

	const icon = isFinished
		? (failed > 0 ? YELLOW + "⚠" : GREEN + "✔") + RESET
		: BRIGHT_CYAN + FRAMES[frameIdx++ % FRAMES.length] + RESET;

	const countText = BOLD + completed + "/" + total + RESET + DIM + " (" + percent + "%)" + RESET;
	const statsText =
		DIM + "平均 " + RESET + CYAN + avgText + RESET +
		"  " +
		DIM + "剩余 " + RESET + YELLOW + etaText + RESET;

	const failedText = failed > 0 ? "  " + RED + "失败 " + failed + RESET : "";

	let tail = "";
	if (isFinished) {
		tail = "  " + GREEN + "完成" + RESET + DIM + " (" + formatDuration(elapsedMs) + ")" + RESET;
	} else if (currentFile) {
		const maxLen = 22;
		const displayName = currentFile.length > maxLen ? currentFile.slice(0, maxLen - 3) + "..." : currentFile;
		tail = "  " + DIM + displayName + RESET;
	}

	const line = icon + " " + BOLD + label + RESET + "  " + bar + "  " + countText + "  " + statsText + failedText + tail;
	process.stdout.write("\\r\\x1b[2K" + line + (isFinished ? "\\n" : ""));
}

const timer = setInterval(() => render(false), 80);

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
	buffer += chunk;
	const lines = buffer.split("\\n");
	buffer = lines.pop() ?? "";
	for (const raw of lines) {
		if (!raw.trim()) continue;
		try {
			const msg = JSON.parse(raw);
			if (msg.type === "state") {
				if (msg.completed > completed) {
					lastCompletedElapsedMs = Date.now() - startTime;
				}
				completed = msg.completed;
				failed = msg.failed;
				currentFile = msg.currentFile;
				render(false);
			} else if (msg.type === "pause") {
				paused = true;
				process.stdout.write("\\r\\x1b[2K");
			} else if (msg.type === "resume") {
				paused = false;
				render(false);
			} else if (msg.type === "finish") {
				if (msg.completed > completed) {
					lastCompletedElapsedMs = Date.now() - startTime;
				}
				completed = msg.completed;
				failed = msg.failed;
				currentFile = "";
				clearInterval(timer);
				render(true);
				process.exit(0);
			}
		} catch {}
	}
});

process.stdin.on("end", () => {
	clearInterval(timer);
	process.exit(0);
});
`;

export class TerminalProgress {
	private readonly label: string;
	private readonly total: number;
	private readonly barWidth: number;
	private readonly startTime: number;
	private completed = 0;
	private failed = 0;
	private currentFile = "";
	private child: ChildProcess | null = null;
	private finished = false;

	constructor(options: TerminalProgressOptions) {
		this.label = options.label;
		this.total = options.total;
		this.barWidth = options.barWidth ?? 20;
		this.startTime = Date.now();

		const skippedInfo = options.skipped && options.skipped > 0 ? `（跳过 ${options.skipped} 个）` : "";
		process.stdout.write(
			`\n\x1b[36m▶\x1b[0m \x1b[1m${this.label}\x1b[0m \x1b[90m共 ${this.total} 个文件${skippedInfo}\x1b[0m\n`,
		);

		try {
			const initPayload = JSON.stringify({
				label: this.label,
				total: this.total,
				barWidth: this.barWidth,
				startTime: this.startTime,
			});
			this.child = spawn(process.execPath, ["-e", SPINNER_CHILD_SCRIPT, initPayload], {
				stdio: ["pipe", "inherit", "inherit"],
				windowsHide: true,
			});
			this.child.on("error", () => {
				this.child = null;
			});
			this.child.unref();
		} catch {
			this.child = null;
		}
	}

	/** 标记开始处理某一个文件，刷新当前文件名显示 */
	startItem(filePath: string) {
		this.currentFile = path.basename(filePath);
		this.send({
			type: "state",
			completed: this.completed,
			failed: this.failed,
			currentFile: this.currentFile,
		});
	}

	/** 标记一个文件处理完成（成功或失败），更新进度、平均耗时与预计剩余时间 */
	tick(ok = true) {
		this.completed++;
		if (!ok) {
			this.failed++;
		}
		this.send({
			type: "state",
			completed: this.completed,
			failed: this.failed,
			currentFile: this.currentFile,
		});
	}

	/** 输出错误或提示信息而不破坏进度条 */
	logError(message: string, error?: unknown) {
		this.send({ type: "pause" });
		process.stdout.write("\r\x1b[2K");
		if (error !== undefined) {
			console.error(message, error);
		} else {
			console.error(message);
		}
		this.send({ type: "resume" });
	}

	/** 完成处理并换行保留最终进度条 */
	finish() {
		if (this.finished) return;
		this.finished = true;
		this.currentFile = "";

		if (this.child?.stdin && !this.child.stdin.destroyed) {
			this.send({
				type: "finish",
				completed: this.completed,
				failed: this.failed,
			});
			this.child.stdin.end();
			this.child = null;
		} else {
			const elapsedMs = Date.now() - this.startTime;
			process.stdout.write(
				`\r\x1b[2K\x1b[32m✔\x1b[0m \x1b[1m${this.label}\x1b[0m  ${this.completed}/${this.total} (100.0%)  完成 (${formatDuration(elapsedMs)})\n`,
			);
		}
	}

	private send(msg: Record<string, unknown>) {
		if (this.child?.stdin && !this.child.stdin.destroyed) {
			try {
				this.child.stdin.write(`${JSON.stringify(msg)}\n`);
			} catch {
				// 忽略子进程已退出导致的写入异常
			}
		}
	}
}
