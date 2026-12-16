import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const APP_ROOT = path.resolve(import.meta.dirname, "..");

const LINKS = [
	{
		id: "com.material-editor.cep.ps",
		target: path.resolve(APP_ROOT, "dist", "ps"),
	},
	{
		id: "com.material-editor.cep.ai",
		target: path.resolve(APP_ROOT, "dist", "ai"),
	},
];

function toPosixPath(p) {
	return p.replace(/\\/g, "/");
}

function encodeAiaHex(str) {
	const buf = Buffer.from(str, "utf8");
	const hex = buf.toString("hex");
	const lines = [];
	for (let i = 0; i < hex.length; i += 64) {
		lines.push(hex.slice(i, i + 64));
	}
	return { len: buf.length, lines };
}

function formatAiaStringBlock(str, indent) {
	const { len, lines } = encodeAiaHex(str);
	const body = lines.map((line) => `${indent}\t${line}`).join("\n");
	return `[ ${len}\n${body}\n${indent}]`;
}

function buildIllustratorAia() {
	const setName = "小夕素材助手";
	const actions = [
		{ name: "导出画板PNG并关闭", keyIndex: 5, menuItem: "小夕-导出画板PNG并关闭" },
		{ name: "选中对象创建画板", keyIndex: 2, menuItem: "小夕-选中对象创建画板" },
	];

	const actionBlocks = actions.map((act, idx) => {
		return `/action-${idx + 1} {
\t/name ${formatAiaStringBlock(act.name, "\t")}
\t/keyIndex ${act.keyIndex}
\t/colorIndex 0
\t/isOpen 1
\t/eventCount 1
\t/event-1 {
\t\t/useRulersIn1stQuadrant 0
\t\t/internalName (adobe_commandManager)
\t\t/localizedName ${formatAiaStringBlock("访问菜单项", "\t\t")}
\t\t/isOpen 0
\t\t/isOn 1
\t\t/hasDialog 0
\t\t/parameterCount 2
\t\t/parameter-1 {
\t\t\t/key 1769238125
\t\t\t/showInPalette -1
\t\t\t/type (ustring)
\t\t\t/value ${formatAiaStringBlock("_0000000000000000", "\t\t\t")}
\t\t}
\t\t/parameter-2 {
\t\t\t/key 1818455661
\t\t\t/showInPalette -1
\t\t\t/type (ustring)
\t\t\t/value ${formatAiaStringBlock(act.menuItem, "\t\t\t")}
\t\t}
\t}
}`;
	});

	return `/version 3
/name ${formatAiaStringBlock(setName, "")}
/isOpen 1
/actionCount ${actions.length}
${actionBlocks.join("\n")}
`;
}

function installIllustratorActionFileWindows() {
	const aiaContent = buildIllustratorAia();
	const distAiaPath = path.resolve(APP_ROOT, "dist", "ai", "小夕素材助手.aia");
	fs.writeFileSync(distAiaPath, aiaContent, "utf8");
	console.log(`[CEP Action] Generated ${distAiaPath}`);

	const aiPresetActionsDir = "C:\\Program Files\\Adobe\\Adobe Illustrator 2026\\Presets\\zh_CN\\动作";
	if (fs.existsSync(aiPresetActionsDir)) {
		const dest = path.join(aiPresetActionsDir, "小夕素材助手.aia");
		try {
			fs.writeFileSync(dest, aiaContent, "utf8");
			console.log(`[CEP Action] Installed ${dest}`);
		} catch (err) {
			console.warn(`[CEP Action] Failed to write ${dest}: ${err.message}`);
		}
	}
}

function getCepExtensionsDir() {
	if (process.platform === "win32") {
		const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
		return path.join(appData, "Adobe", "CEP", "extensions");
	}
	return path.join(os.homedir(), "Library", "Application Support", "Adobe", "CEP", "extensions");
}

function enablePlayerDebugModeWindows() {
	const versions = ["11", "12", "13"];
	for (const ver of versions) {
		const key = `HKCU\\Software\\Adobe\\CSXS.${ver}`;
		execFileSync("reg", ["add", key, "/v", "PlayerDebugMode", "/t", "REG_SZ", "/d", "1", "/f"], {
			stdio: "pipe",
		});
		console.log(`[CEP Link] Enabled PlayerDebugMode=1 on ${key}`);
	}
}

function installShortcutScriptsWindows() {
	const aiHost = toPosixPath(path.resolve(APP_ROOT, "dist", "ai", "jsx", "host.jsx"));
	const psHost = toPosixPath(path.resolve(APP_ROOT, "dist", "ps", "jsx", "host.jsx"));

	const shortcutGroups = [
		{
			label: "Illustrator 2026",
			dir: "C:\\Program Files\\Adobe\\Adobe Illustrator 2026\\Presets\\zh_CN\\脚本",
			legacyFiles: ["ai-run.jsx", "ai-run-artboards.jsx"],
			files: [
				{
					name: "小夕-导出画板PNG并关闭.jsx",
					content: `$.evalFile("${aiHost}");\n$._MATERIAL_CEP_AI.exportArtboardsPng(1500, true, true);\n`,
				},
				{
					name: "小夕-选中对象创建画板.jsx",
					content: `$.evalFile("${aiHost}");\n$._MATERIAL_CEP_AI.addArtboardFromSelection();\n`,
				},
			],
		},
		{
			label: "Photoshop 2026",
			dir: "C:\\Program Files\\Adobe\\Adobe Photoshop 2026\\Presets\\Scripts",
			legacyFiles: ["psd-run.jsx", "psd-run-folder.jsx", "psd-run-root-layers.jsx"],
			files: [
				{
					name: "小夕-导出预览PNG并关闭.jsx",
					content: `$.evalFile("${psHost}");\n$._MATERIAL_CEP_PS.exportPreviewPng(2500, true, true, true);\n`,
				},
				{
					name: "小夕-导出预览PNG(保留文档).jsx",
					content: `$.evalFile("${psHost}");\n$._MATERIAL_CEP_PS.exportPreviewPng(2500, true, false, false);\n`,
				},
				{
					name: "小夕-导出顶层可见图层.jsx",
					content: `$.evalFile("${psHost}");\n$._MATERIAL_CEP_PS.exportRootLayers();\n`,
				},
			],
		},
	];

	for (const group of shortcutGroups) {
		if (!fs.existsSync(group.dir)) {
			console.log(`[CEP Shortcut] Skipped ${group.label} (dir not found: ${group.dir})`);
			continue;
		}
		for (const legacy of group.legacyFiles) {
			const legacyPath = path.join(group.dir, legacy);
			if (fs.existsSync(legacyPath)) {
				try {
					fs.unlinkSync(legacyPath);
					console.log(`[CEP Shortcut] Removed old ${legacyPath}`);
				} catch (err) {
					console.warn(`[CEP Shortcut] Failed to remove ${legacyPath}: ${err.message}`);
				}
			}
		}
		for (const file of group.files) {
			const dest = path.join(group.dir, file.name);
			try {
				fs.writeFileSync(dest, file.content, "utf8");
				console.log(`[CEP Shortcut] Updated ${dest}`);
			} catch (err) {
				console.warn(`[CEP Shortcut] Failed to write ${dest} (may require Administrator): ${err.message}`);
			}
		}
	}
}

const cepDir = getCepExtensionsDir();
fs.mkdirSync(cepDir, { recursive: true });

for (const item of LINKS) {
	if (!fs.existsSync(item.target)) {
		throw new Error(`Build output not found: ${item.target}. Please run "pnpm build:cep" first.`);
	}

	const linkPath = path.join(cepDir, item.id);
	if (fs.existsSync(linkPath)) {
		const stat = fs.lstatSync(linkPath);
		if (stat.isSymbolicLink()) {
			fs.unlinkSync(linkPath);
		} else {
			fs.rmSync(linkPath, { recursive: true, force: true });
		}
	}

	fs.symlinkSync(item.target, linkPath, process.platform === "win32" ? "junction" : "dir");
	console.log(`[CEP Link] Linked ${linkPath} -> ${item.target}`);
}

if (process.platform === "win32") {
	enablePlayerDebugModeWindows();
	installShortcutScriptsWindows();
	installIllustratorActionFileWindows();
}

console.log(
	"\n[CEP Link] Done! Restart Photoshop / Illustrator and open Window -> Extensions (legacy) -> 小夕素材助手.",
);
