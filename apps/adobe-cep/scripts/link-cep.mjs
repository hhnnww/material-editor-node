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
}

console.log(
	"\n[CEP Link] Done! Restart Photoshop / Illustrator and open Window -> Extensions (legacy) -> 小夕素材助手.",
);
