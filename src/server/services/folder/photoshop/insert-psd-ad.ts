import fs from "node:fs";
import path from "node:path";
import winax from "winax";

export function resolveShopQrPath(shopName: string): string | null {
	const qrDir = path.join(process.cwd(), "public", "二维码");
	if (!fs.existsSync(qrDir)) return null;

	const qrFiles = fs.readdirSync(qrDir).filter((f) => f.toLowerCase().endsWith(".jpg"));
	for (const qrFile of qrFiles) {
		const qrStem = path.basename(qrFile, path.extname(qrFile));
		if (shopName === qrStem) {
			return path.join(qrDir, qrFile);
		}
	}
	return null;
}

export function FUN_PSD_插入广告(shopName: string, options?: { app?: winax.Object; qrPath?: string | null }) {
	const qrPath = options?.qrPath !== undefined ? options.qrPath : resolveShopQrPath(shopName);
	if (!qrPath) return;

	const app = options?.app ?? new winax.Object("Photoshop.Application");
	const doc = app.activeDocument;

	// 使用 ActionManager 执行 Place (置入) 命令
	const idPlc = app.CharIDToTypeID("Plc ");
	const desc = new winax.Object("Photoshop.ActionDescriptor");
	const idnull = app.CharIDToTypeID("null");
	desc.PutPath(idnull, qrPath);
	const idFTms = app.CharIDToTypeID("FTms");
	const idQCSt = app.CharIDToTypeID("QCSt");
	const idQcsa = app.CharIDToTypeID("Qcsa");
	desc.PutEnumerated(idFTms, idQCSt, idQcsa);
	app.ExecuteAction(idPlc, desc, 3); // 3 = DialogModes.NO

	// 置入新图层后，该图层会自动变为 ActiveLayer，直接修改其 Name 即可
	doc.ActiveLayer.Name = "淘宝扫码-加入会员-全店免费";
}
