import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import winax from "winax";

import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

const MAX_EXPORT_SLIDES = 7;
const EXPORT_SLIDE_WIDTH = 1500;
const INNER_SPACING = 10;
const OUTER_SPACING = 10;
const GRID_COLS = 2;

const KEYWORD_REPLACEMENTS: ReadonlyArray<{ find: string; replace: string }> = [{ find: "唐峰", replace: "小夕" }];

// PowerPoint / Office COM 常量
const PP_ALERTS_NONE = 1;
const MSO_AUTOMATION_SECURITY_FORCE_DISABLE = 3;
const MSO_TRUE = -1;
const MSO_FALSE = 0;
const MSO_GROUP = 6;
const PP_SAVE_AS_PRESENTATION = 1;
const PP_SAVE_AS_OPEN_XML_PRESENTATION = 24;

interface PowerPointTextRange {
	Text?: string;
	Start?: number;
	Length?: number;
	Replace?(
		findWhat: string,
		replaceWhat: string,
		after?: number,
		matchCase?: number,
		wholeWords?: number,
	): PowerPointTextRange | null | undefined;
}

interface PowerPointShape {
	Type?: number;
	HasTextFrame?: number;
	HasTable?: number;
	HasSmartArt?: number;
	TextFrame?: {
		HasText?: number;
		TextRange?: PowerPointTextRange;
	};
	GroupItems?: {
		Count: number;
		Item(index: number): PowerPointShape;
	};
	Table?: {
		Rows: { Count: number };
		Columns: { Count: number };
		Cell(row: number, col: number): { Shape?: PowerPointShape };
	};
	SmartArt?: {
		AllNodes: {
			Count: number;
			Item(index: number): {
				TextFrame2?: {
					HasText?: number;
					TextRange?: { Text?: string };
				};
			};
		};
	};
}

interface PowerPointShapesCollection {
	Count: number;
	Item(index: number): PowerPointShape;
}

interface PowerPointSlide {
	Shapes?: PowerPointShapesCollection;
	NotesPage?: {
		Shapes?: PowerPointShapesCollection;
	};
	Export(fileName: string, filterName: string, scaleWidth?: number, scaleHeight?: number): void;
}

interface PowerPointDesign {
	SlideMaster?: {
		Shapes?: PowerPointShapesCollection;
		CustomLayouts?: {
			Count: number;
			Item(index: number): { Shapes?: PowerPointShapesCollection };
		};
	};
}

export interface PowerPointPresentation {
	Slides: {
		Count: number;
		Item(index: number): PowerPointSlide;
	};
	Designs?: {
		Count: number;
		Item(index: number): PowerPointDesign;
	};
	PageSetup?: {
		SlideWidth?: number;
		SlideHeight?: number;
	};
	SaveAs(fileName: string, fileFormat: number, embedFonts?: number): void;
	Close(): void;
}

export interface PowerPointApplication {
	Visible?: number;
	DisplayAlerts?: number;
	AutomationSecurity?: number;
	Presentations: {
		Open(fileName: string, readOnly: number, untitled: number, withWindow: number): PowerPointPresentation;
		Open2007(
			fileName: string,
			readOnly: number,
			untitled: number,
			withWindow: number,
			openAndRepair: number,
		): PowerPointPresentation;
	};
}

export interface OpenPresentationResult {
	pres: PowerPointPresentation;
	repaired: boolean;
}

export interface SlideGridLayout {
	canvasWidth: number;
	canvasHeight: number;
	bigWidth: number;
	bigHeight: number;
	smallWidth: number;
	smallHeight: number;
	positions: Array<{ left: number; top: number; width: number; height: number }>;
}

/**
 * 在单个 TextRange 中替换关键词（优先使用 COM Replace 以保留局部字体/颜色/加粗等样式）
 */
function replaceInTextRange(textRange: PowerPointTextRange | undefined, find: string, replace: string): number {
	if (!textRange) return 0;

	let text = "";
	try {
		text = String(textRange.Text ?? "");
	} catch {
		return 0;
	}

	if (!text.includes(find)) return 0;

	if (typeof textRange.Replace === "function") {
		let count = 0;
		let after = 0;
		const maxIterations = 500;

		while (count < maxIterations) {
			const found = textRange.Replace(find, replace, after, MSO_FALSE, MSO_FALSE);
			if (!found) break;
			count++;
			const foundStart = Number(found.Start) || 0;
			const foundLength = Number(found.Length) || replace.length;
			after = foundStart + foundLength - 1;
			if (after < 0) break;
		}
		return count;
	}

	const nextText = text.split(find).join(replace);
	if (nextText !== text) {
		textRange.Text = nextText;
		return text.split(find).length - 1;
	}
	return 0;
}

/**
 * 递归替换单个 Shape 内的文本（支持组合图形、表格单元格、SmartArt 及普通文本框）
 */
function replaceInShape(shape: PowerPointShape | undefined, find: string, replace: string): number {
	if (!shape) return 0;
	let replaced = 0;

	try {
		if (shape.Type === MSO_GROUP && shape.GroupItems) {
			const groupCount = Number(shape.GroupItems.Count) || 0;
			for (let i = 1; i <= groupCount; i++) {
				replaced += replaceInShape(shape.GroupItems.Item(i), find, replace);
			}
			return replaced;
		}

		if (shape.HasTable === MSO_TRUE && shape.Table) {
			const rows = Number(shape.Table.Rows.Count) || 0;
			const cols = Number(shape.Table.Columns.Count) || 0;
			for (let r = 1; r <= rows; r++) {
				for (let c = 1; c <= cols; c++) {
					try {
						const cellShape = shape.Table.Cell(r, c)?.Shape;
						if (cellShape?.HasTextFrame === MSO_TRUE && cellShape.TextFrame?.HasText === MSO_TRUE) {
							replaced += replaceInTextRange(cellShape.TextFrame.TextRange, find, replace);
						}
					} catch {
						// 合并单元格访问可能抛错，安全跳过
					}
				}
			}
			return replaced;
		}

		if (shape.HasSmartArt === MSO_TRUE && shape.SmartArt?.AllNodes) {
			const nodeCount = Number(shape.SmartArt.AllNodes.Count) || 0;
			for (let i = 1; i <= nodeCount; i++) {
				try {
					const nodeRange = shape.SmartArt.AllNodes.Item(i)?.TextFrame2?.TextRange;
					if (nodeRange) {
						const text = String(nodeRange.Text ?? "");
						if (text.includes(find)) {
							nodeRange.Text = text.split(find).join(replace);
							replaced += text.split(find).length - 1;
						}
					}
				} catch {
					// 忽略只读或异常节点
				}
			}
			return replaced;
		}

		if (shape.HasTextFrame === MSO_TRUE && shape.TextFrame?.HasText === MSO_TRUE) {
			replaced += replaceInTextRange(shape.TextFrame.TextRange, find, replace);
		}
	} catch {
		// 单个异常图形不中断整个演示文稿的替换
	}

	return replaced;
}

function replaceInShapesCollection(
	shapes: PowerPointShapesCollection | undefined,
	find: string,
	replace: string,
): number {
	if (!shapes) return 0;
	let replaced = 0;
	const count = Number(shapes.Count) || 0;
	for (let i = 1; i <= count; i++) {
		replaced += replaceInShape(shapes.Item(i), find, replace);
	}
	return replaced;
}

/**
 * 替换整份 PPT 中的关键词（覆盖幻灯片正文、备注页、母版与自定义版式）
 */
export function replacePresentationKeywords(
	pres: PowerPointPresentation,
	replacements: ReadonlyArray<{ find: string; replace: string }> = KEYWORD_REPLACEMENTS,
): number {
	let totalReplaced = 0;

	for (const { find, replace } of replacements) {
		if (!find || find === replace) continue;

		// 1. 遍历所有幻灯片及备注页
		const slideCount = Number(pres.Slides.Count) || 0;
		for (let i = 1; i <= slideCount; i++) {
			const slide = pres.Slides.Item(i);
			totalReplaced += replaceInShapesCollection(slide.Shapes, find, replace);
			try {
				totalReplaced += replaceInShapesCollection(slide.NotesPage?.Shapes, find, replace);
			} catch {
				// 部分 PPT 无备注页或访问受限，忽略
			}
		}

		// 2. 遍历所有设计母版及版式（模板水印/页眉页脚常在此处）
		if (pres.Designs) {
			try {
				const designCount = Number(pres.Designs.Count) || 0;
				for (let d = 1; d <= designCount; d++) {
					const master = pres.Designs.Item(d)?.SlideMaster;
					if (!master) continue;
					totalReplaced += replaceInShapesCollection(master.Shapes, find, replace);
					if (master.CustomLayouts) {
						const layoutCount = Number(master.CustomLayouts.Count) || 0;
						for (let l = 1; l <= layoutCount; l++) {
							totalReplaced += replaceInShapesCollection(master.CustomLayouts.Item(l)?.Shapes, find, replace);
						}
					}
				}
			} catch {
				// 忽略母版访问异常
			}
		}
	}

	return totalReplaced;
}

/**
 * 计算 PPT 预览拼图画布尺寸及每张图的放置坐标：
 * - 第 1 张作为顶部大图
 * - 第 2~7 张作为下方 2 列小图
 */
export function calculateSlideGridLayout(
	bigWidth: number,
	bigHeight: number,
	imageCount: number,
	options?: {
		innerSpacing?: number;
		outerSpacing?: number;
		cols?: number;
	},
): SlideGridLayout {
	if (imageCount <= 0) {
		throw new Error("至少需要 1 张图片才能计算拼图布局");
	}

	const innerSpacing = options?.innerSpacing ?? INNER_SPACING;
	const outerSpacing = options?.outerSpacing ?? OUTER_SPACING;
	const cols = options?.cols ?? GRID_COLS;

	const safeBigWidth = Math.max(1, Math.round(bigWidth));
	const safeBigHeight = Math.max(1, Math.round(bigHeight));
	const canvasWidth = safeBigWidth + outerSpacing * 2;

	const smallWidth = Math.max(1, Math.floor((safeBigWidth - innerSpacing * (cols - 1)) / cols));
	const smallHeight = Math.max(1, Math.floor((smallWidth / safeBigWidth) * safeBigHeight));

	const positions: SlideGridLayout["positions"] = [
		{
			left: outerSpacing,
			top: outerSpacing,
			width: safeBigWidth,
			height: safeBigHeight,
		},
	];

	if (imageCount === 1) {
		return {
			canvasWidth,
			canvasHeight: outerSpacing * 2 + safeBigHeight,
			bigWidth: safeBigWidth,
			bigHeight: safeBigHeight,
			smallWidth,
			smallHeight,
			positions,
		};
	}

	const smallStartY = outerSpacing + safeBigHeight + innerSpacing;
	const smallCount = imageCount - 1;
	for (let i = 0; i < smallCount; i++) {
		const row = Math.floor(i / cols);
		const col = i % cols;
		positions.push({
			left: outerSpacing + col * (smallWidth + innerSpacing),
			top: smallStartY + row * (smallHeight + innerSpacing),
			width: smallWidth,
			height: smallHeight,
		});
	}

	const totalRows = Math.ceil(smallCount / cols);
	const canvasHeight = smallStartY + totalRows * smallHeight + Math.max(0, totalRows - 1) * innerSpacing + outerSpacing;

	return {
		canvasWidth,
		canvasHeight,
		bigWidth: safeBigWidth,
		bigHeight: safeBigHeight,
		smallWidth,
		smallHeight,
		positions,
	};
}

/**
 * 将按页码排好序的幻灯片图片拼接为单张预览图
 */
export async function stitchSlideImages(imagePaths: string[], outputPath: string): Promise<void> {
	const targetImages = imagePaths.slice(0, MAX_EXPORT_SLIDES);
	if (targetImages.length === 0) {
		throw new Error("没有可供拼接的幻灯片图片");
	}

	const firstImg = sharp(targetImages[0]);
	const firstMeta = await firstImg.metadata();
	const bigWidth = firstMeta.width || EXPORT_SLIDE_WIDTH;
	const bigHeight = firstMeta.height || Math.round((EXPORT_SLIDE_WIDTH * 9) / 16);

	const layout = calculateSlideGridLayout(bigWidth, bigHeight, targetImages.length);

	const [firstBuffer, ...smallBuffers] = await Promise.all([
		firstImg.toBuffer(),
		...targetImages.slice(1).map((imgPath) => sharp(imgPath).resize(layout.smallWidth, layout.smallHeight).toBuffer()),
	]);

	const composites: OverlayOptions[] = [
		{
			input: firstBuffer,
			left: layout.positions[0].left,
			top: layout.positions[0].top,
		},
		...smallBuffers.map((buffer, idx) => ({
			input: buffer,
			left: layout.positions[idx + 1].left,
			top: layout.positions[idx + 1].top,
		})),
	];

	await sharp({
		create: {
			width: layout.canvasWidth,
			height: layout.canvasHeight,
			channels: 4,
			background: { r: 255, g: 255, b: 255, alpha: 1 },
		},
	})
		.composite(composites)
		.jpeg({ quality: 90 })
		.toFile(outputPath);
}

/**
 * 清除 Windows 下载文件的 Zone.Identifier 标记，避免 PowerPoint 受保护视图拦截打开
 */
function unblockWindowsFile(filePath: string) {
	try {
		fs.unlinkSync(`${filePath}:Zone.Identifier`);
	} catch {
		// 不存在或无权限时忽略
	}
}

/**
 * 启动 PowerPoint 模态弹窗自动处理守护进程（Win32 EnumWindows + UI Automation 双保险）：
 * - 等待守护进程完成 C# 编译并输出 READY 后返回，确保打开第一个 PPT 时已经就绪；
 * - 遇到错误弹窗优先点「修复(R)」，其次点「只读 / 确定 / 关闭 / 是」（绝不点取消或发 ESC）；
 * - 触发修复动作时写入 repairMarkerPath，供主进程精准判断是否需要覆写保存原 PPT 文件。
 */
async function startPowerPointDialogWatchdog(repairMarkerPath: string): Promise<ChildProcess | undefined> {
	if (process.platform !== "win32") return undefined;

	const escapedMarkerPath = repairMarkerPath.replaceAll("'", "''");

	const psScript = `
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$code = @"
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public class PptDialogHandler {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr hWndParent, EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

    const uint BM_CLICK = 0x00F5;

    public static List<IntPtr> FindDialogs(HashSet<uint> pids) {
        var result = new List<IntPtr>();
        EnumWindows((hWnd, lParam) => {
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            if (!pids.Contains(pid) || !IsWindowVisible(hWnd)) return true;

            var clsBuf = new StringBuilder(256);
            GetClassName(hWnd, clsBuf, 256);
            string cls = clsBuf.ToString();
            if (cls == "PPTFrameClass") return true;

            var titleBuf = new StringBuilder(256);
            GetWindowText(hWnd, titleBuf, 256);
            string title = titleBuf.ToString();

            if (title == "Microsoft PowerPoint" || cls == "#32770" || cls == "NUIDialog") {
                result.Add(hWnd);
            }
            return true;
        }, IntPtr.Zero);
        return result;
    }

    public static string HandleWin32(IntPtr hWnd) {
        IntPtr repairBtn = IntPtr.Zero;
        IntPtr readOnlyBtn = IntPtr.Zero;
        IntPtr okBtn = IntPtr.Zero;

        EnumChildWindows(hWnd, (child, l) => {
            var clsBuf = new StringBuilder(128);
            GetClassName(child, clsBuf, 128);
            if (clsBuf.ToString().IndexOf("Button", StringComparison.OrdinalIgnoreCase) >= 0) {
                var txtBuf = new StringBuilder(128);
                GetWindowText(child, txtBuf, 128);
                string txt = txtBuf.ToString();
                if (txt.Contains("修复") || txt.IndexOf("Repair", StringComparison.OrdinalIgnoreCase) >= 0) {
                    if (!txt.Contains("不修复")) repairBtn = child;
                } else if (txt.Contains("只读") || txt.IndexOf("Read-Only", StringComparison.OrdinalIgnoreCase) >= 0) {
                    readOnlyBtn = child;
                } else if (txt.Contains("确定") || txt.Contains("关闭") || txt.IndexOf("OK", StringComparison.OrdinalIgnoreCase) >= 0 || txt.IndexOf("Close", StringComparison.OrdinalIgnoreCase) >= 0) {
                    okBtn = child;
                }
            }
            return true;
        }, IntPtr.Zero);

        if (repairBtn != IntPtr.Zero) { PostMessage(repairBtn, BM_CLICK, IntPtr.Zero, IntPtr.Zero); return "repair"; }
        if (readOnlyBtn != IntPtr.Zero) { PostMessage(readOnlyBtn, BM_CLICK, IntPtr.Zero, IntPtr.Zero); return "other"; }
        if (okBtn != IntPtr.Zero) { PostMessage(okBtn, BM_CLICK, IntPtr.Zero, IntPtr.Zero); return "other"; }
        return "";
    }
}
"@
Add-Type -TypeDefinition $code

$markerPath = '${escapedMarkerPath}'
$buttonCond = New-Object System.Windows.Automation.PropertyCondition(
	[System.Windows.Automation.AutomationElement]::ControlTypeProperty,
	[System.Windows.Automation.ControlType]::Button
)
$priorityPatterns = @('修复|Repair', '只读|Read-Only', '确定|OK|关闭|Close|^是|^Yes')
$excludePattern = '取消|Cancel|^否|^No|不修复'

Write-Output 'READY'
[Console]::Out.Flush()

while ($true) {
	try {
		$pids = New-Object 'System.Collections.Generic.HashSet[uint32]'
		Get-Process -Name 'POWERPNT' -ErrorAction SilentlyContinue | ForEach-Object { [void]$pids.Add([uint32]$_.Id) }
		if ($pids.Count -gt 0) {
			$dialogs = [PptDialogHandler]::FindDialogs($pids)
			foreach ($hWnd in $dialogs) {
				$win32Action = [PptDialogHandler]::HandleWin32($hWnd)
				$clickedUia = $false
				$triggeredRepair = ($win32Action -eq 'repair')
				if ([string]::IsNullOrEmpty($win32Action)) {
					try {
						$el = [System.Windows.Automation.AutomationElement]::FromHandle($hWnd)
						if ($el -ne $null) {
							$buttons = $el.FindAll([System.Windows.Automation.TreeScope]::Descendants, $buttonCond)
							foreach ($pattern in $priorityPatterns) {
								if ($clickedUia) { break }
								for ($b = 0; $b -lt $buttons.Count; $b++) {
									$btn = $buttons.Item($b)
									$name = [string]$btn.Current.Name
									if ([string]::IsNullOrWhiteSpace($name) -or ($name -match $excludePattern)) { continue }
									if ($name -match $pattern) {
										try {
											$inv = $btn.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
											$inv.Invoke()
											$clickedUia = $true
											if ($pattern -eq '修复|Repair') { $triggeredRepair = $true }
											Write-Output "ACTION=repair button=$name hwnd=$hWnd"
											[Console]::Out.Flush()
											break
										} catch {}
									}
								}
							}
						}
					} catch {}
				}
				if ($triggeredRepair) {
					try { [System.IO.File]::WriteAllText($markerPath, 'repaired') } catch {}
				}
				if (-not [string]::IsNullOrEmpty($win32Action) -and -not $clickedUia) {
					Write-Output "ACTION=$win32Action win32 hwnd=$hWnd"
					[Console]::Out.Flush()
				}
				if (-not [string]::IsNullOrEmpty($win32Action) -or $clickedUia) {
					Start-Sleep -Milliseconds 350
				}
			}
		}
	} catch {}
	Start-Sleep -Milliseconds 200
}
`.trim();

	const encodedCommand = Buffer.from(psScript, "utf16le").toString("base64");
	const child = spawn(
		"powershell.exe",
		["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-EncodedCommand", encodedCommand],
		{
			stdio: ["ignore", "pipe", "pipe"],
			windowsHide: true,
		},
	);

	child.stderr?.on("data", (chunk) => {
		const msg = chunk.toString().trim();
		if (msg) console.error("[PPT弹窗守护错误]", msg);
	});

	await new Promise<void>((resolve) => {
		let settled = false;
		const done = () => {
			if (!settled) {
				settled = true;
				clearTimeout(timer);
				resolve();
			}
		};
		const timer = setTimeout(done, 4000);
		child.once("exit", done);
		child.stdout?.on("data", (chunk) => {
			const text = chunk.toString();
			if (text.includes("READY")) done();
			if (text.includes("ACTION=")) {
				console.warn(`[PPT弹窗守护] ${text.trim()}`);
			}
		});
	});

	return child;
}

/**
 * 打开演示文稿（显示 PowerPoint 窗口），遇到损坏文件自动修复：
 * - 先常规打开（正常 PPT 直接打开；若弹出修复弹窗，由守护进程自动点击「修复(R)」并写入 repairMarkerPath）；
 * - 若常规打开抛错，自动降级为 Open2007(OpenAndRepair=true) 修复模式打开（先可写、再只读副本）。
 */
export function tryOpenPresentation(
	app: PowerPointApplication,
	pptPath: string,
	repairMarkerPath?: string,
): OpenPresentationResult | undefined {
	unblockWindowsFile(pptPath);

	if (repairMarkerPath) {
		try {
			fs.rmSync(repairMarkerPath, { force: true });
		} catch {
			// 忽略清理失败
		}
	}

	try {
		const pres = app.Presentations.Open(pptPath, MSO_FALSE, MSO_FALSE, MSO_TRUE);
		if (pres) {
			const repaired = Boolean(repairMarkerPath && fs.existsSync(repairMarkerPath));
			return { pres, repaired };
		}
	} catch (err) {
		console.warn(`常规打开失败，尝试 Open2007 修复模式打开: ${pptPath}`, err);
	}

	try {
		const pres = app.Presentations.Open2007(pptPath, MSO_FALSE, MSO_FALSE, MSO_TRUE, MSO_TRUE);
		if (pres) return { pres, repaired: true };
	} catch (repairErr) {
		console.warn(`可写修复模式失败，尝试只读副本修复模式: ${pptPath}`, repairErr);
	}

	try {
		const pres = app.Presentations.Open2007(pptPath, MSO_TRUE, MSO_TRUE, MSO_TRUE, MSO_TRUE);
		if (pres) return { pres, repaired: true };
	} catch (finalErr) {
		console.warn(`PPT 无法修复，跳过该文件: ${pptPath}`, finalErr);
	}

	return undefined;
}

function getSaveFormatByExt(pptPath: string): number {
	return path.extname(pptPath).toLowerCase() === ".ppt" ? PP_SAVE_AS_PRESENTATION : PP_SAVE_AS_OPEN_XML_PRESENTATION;
}

export async function FUN_PPT导出图片(materialPath: string) {
	const pptFileList = FUN_递归遍历文件夹(materialPath, [".ppt", ".pptx"]);

	if (pptFileList.length === 0) {
		console.log("未找到 PPT 或 PPTX 文件");
		return;
	}

	// 过滤掉已存在同名预览图的 PPT
	const pendingPptList = pptFileList.filter((pptPath) => {
		const pptDir = path.dirname(pptPath);
		const pptStem = path.basename(pptPath, path.extname(pptPath));
		const finalImagePath = path.join(pptDir, `${pptStem}.jpg`);
		if (fs.existsSync(finalImagePath)) {
			console.log(`跳过已存在预览图的 PPT: ${pptStem}`);
			return false;
		}
		return true;
	});

	if (pendingPptList.length === 0) {
		console.log("所有 PPT 均已存在预览图，无需处理");
		return;
	}

	let app: PowerPointApplication | undefined;
	let originalDisplayAlerts: number | undefined;
	let originalAutomationSecurity: number | undefined;
	const watchdogDir = fs.mkdtempSync(path.join(os.tmpdir(), "ppt-watchdog-"));
	const repairMarkerPath = path.join(watchdogDir, "repaired.flag");
	const dialogWatchdog = await startPowerPointDialogWatchdog(repairMarkerPath);

	try {
		app = new winax.Object("PowerPoint.Application") as unknown as PowerPointApplication;

		// 显示 PowerPoint 界面
		try {
			app.Visible = MSO_TRUE;
		} catch {
			// 忽略不支持设置可见性的情况
		}

		// 抑制缺字体、受限字体、宏安全等交互弹窗，避免后台自动化阻塞或报错
		try {
			originalDisplayAlerts = app.DisplayAlerts;
			app.DisplayAlerts = PP_ALERTS_NONE;
		} catch {
			// 部分 WPS/Office 版本可能不支持该属性，忽略继续
		}
		try {
			originalAutomationSecurity = app.AutomationSecurity;
			app.AutomationSecurity = MSO_AUTOMATION_SECURITY_FORCE_DISABLE;
		} catch {
			// 忽略不支持的情况
		}

		const repairedFiles: string[] = [];
		const skippedFiles: string[] = [];

		for (let index = 0; index < pendingPptList.length; index++) {
			const pptPath = pendingPptList[index];
			const pptDir = path.dirname(pptPath);
			const pptStem = path.basename(pptPath, path.extname(pptPath));
			const finalImagePath = path.join(pptDir, `${pptStem}.jpg`);
			const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ppt-export-"));

			let pres: PowerPointPresentation | undefined;
			let tempSavedPath: string | undefined;
			let wasRepaired = false;

			try {
				console.log(`[${index + 1}/${pendingPptList.length}] 正在处理 PPT: ${pptPath}`);
				const openResult = tryOpenPresentation(app, pptPath, repairMarkerPath);
				if (!openResult) {
					skippedFiles.push(path.basename(pptPath));
					continue;
				}
				pres = openResult.pres;
				wasRepaired = openResult.repaired;
				if (wasRepaired) {
					repairedFiles.push(path.basename(pptPath));
					console.log(`检测到损坏 PPT 并已自动修复: ${pptStem}`);
				}

				// 1. 替换关键词（唐峰 -> 小夕）
				const replacedCount = replacePresentationKeywords(pres);
				if (replacedCount > 0) {
					console.log(`已替换 PPT 关键词 ${replacedCount} 处: ${pptStem}`);
				}

				// 2. 自动修复或发生关键词替换时，先保存到临时文件，待 Close 后安全覆盖原路径
				if (wasRepaired || replacedCount > 0) {
					const candidateSavePath = path.join(tempDir, path.basename(pptPath));
					pres.SaveAs(candidateSavePath, getSaveFormatByExt(pptPath), MSO_FALSE);
					if (fs.existsSync(candidateSavePath)) {
						tempSavedPath = candidateSavePath;
					}
				}

				const slideCount = Number(pres.Slides.Count) || 0;
				if (slideCount === 0) {
					console.warn(`PPT 无可用幻灯片，跳过导图: ${pptPath}`);
					skippedFiles.push(path.basename(pptPath));
					continue;
				}

				// 3. 根据幻灯片实际比例计算固定宽度 1500px 对应的高度并单页导出前 7 页
				const pageWidth = Number(pres.PageSetup?.SlideWidth) || 960;
				const pageHeight = Number(pres.PageSetup?.SlideHeight) || 540;
				const exportWidth = EXPORT_SLIDE_WIDTH;
				const exportHeight = Math.max(1, Math.round((exportWidth * pageHeight) / pageWidth));

				const exportCount = Math.min(slideCount, MAX_EXPORT_SLIDES);
				const exportedImages: string[] = [];

				for (let slideIndex = 1; slideIndex <= exportCount; slideIndex++) {
					const slideFileName = `slide-${String(slideIndex).padStart(2, "0")}.jpg`;
					const slidePath = path.join(tempDir, slideFileName);
					const slide = pres.Slides.Item(slideIndex);
					slide.Export(slidePath, "JPG", exportWidth, exportHeight);
					if (fs.existsSync(slidePath)) {
						exportedImages.push(slidePath);
					}
				}

				if (exportedImages.length === 0) {
					console.warn(`PPT 未导出任何幻灯片图片，跳过: ${pptPath}`);
					skippedFiles.push(path.basename(pptPath));
					continue;
				}

				await stitchSlideImages(exportedImages, finalImagePath);
			} catch (err) {
				console.warn(`处理单个 PPT 出错，跳过继续下一个: ${pptPath}`, err);
				skippedFiles.push(path.basename(pptPath));
			} finally {
				if (pres) {
					try {
						pres.Close();
					} catch (closeErr) {
						console.error(`关闭 PPT 文档失败: ${pptPath}`, closeErr);
					}
				}

				// 在 PowerPoint 释放原文件句柄后再将修复/替换后的文件覆写回原路径
				if (tempSavedPath && fs.existsSync(tempSavedPath)) {
					try {
						try {
							fs.chmodSync(pptPath, 0o666);
						} catch {
							// 忽略权限修改失败
						}
						fs.copyFileSync(tempSavedPath, pptPath);
						console.log(`已保存${wasRepaired ? "修复" : "替换"}后的 PPT 至原路径: ${pptPath}`);
					} catch (overwriteErr) {
						console.error(`覆盖保存原 PPT 失败: ${pptPath}`, overwriteErr);
					}
				}

				try {
					fs.rmSync(tempDir, { recursive: true, force: true });
				} catch (cleanErr) {
					console.error(`清理临时目录失败: ${tempDir}`, cleanErr);
				}
			}
		}

		if (repairedFiles.length > 0) {
			console.log(`已自动修复错误 PPT (${repairedFiles.length}/${pendingPptList.length}): ${repairedFiles.join(", ")}`);
		}
		if (skippedFiles.length > 0) {
			console.warn(
				`以下 PPT 无法修复或处理失败已跳过 (${skippedFiles.length}/${pendingPptList.length}): ${skippedFiles.join(", ")}`,
			);
		}
	} finally {
		if (dialogWatchdog && !dialogWatchdog.killed) {
			try {
				dialogWatchdog.kill();
			} catch {
				// 忽略终止守护进程失败
			}
		}

		try {
			fs.rmSync(watchdogDir, { recursive: true, force: true });
		} catch {
			// 忽略清理守护临时目录失败
		}

		// 导出后不退出 PowerPoint，但恢复原有的弹窗与安全级别设置
		if (app) {
			if (originalDisplayAlerts !== undefined) {
				try {
					app.DisplayAlerts = originalDisplayAlerts;
				} catch {
					// 忽略恢复失败
				}
			}
			if (originalAutomationSecurity !== undefined) {
				try {
					app.AutomationSecurity = originalAutomationSecurity;
				} catch {
					// 忽略恢复失败
				}
			}
		}
	}
}
