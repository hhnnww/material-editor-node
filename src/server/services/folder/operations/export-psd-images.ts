import winax from "winax";
import { getActiveAdLayerNames } from "#/server/services/ad-rules/ad-rules.service";
import { FUN_当前PSD导出PNG } from "#/server/services/folder/photoshop/export-current-psd-png";
import { FUN_PSD_插入广告 } from "#/server/services/folder/photoshop/insert-psd-ad";
import { FUN_判断源文件是否有素材图 } from "#/server/services/folder/utils/has-source-preview";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

/**
 * 遍历指定目录下的 PSD/PSB 文件并导出为 PNG 图片
 * @param materialPath 素材根目录路径
 * @param insertAd 是否插入广告二维码
 * @param shopName 店铺名称（用于查找对应的二维码）
 */
export async function FUN_PSD导出图片(materialPath: string, insertAd: boolean, shopName: string) {
	const psdFileList = FUN_递归遍历文件夹(materialPath, [".psd", ".psb"]);

	if (psdFileList.length === 0) return;

	const activeAdLayerNames = await getActiveAdLayerNames();
	const adLayerNameSet = new Set(activeAdLayerNames.map((name) => name.trim().toLowerCase()));
	const app = new winax.Object("Photoshop.Application.200");

	for (const psdPath of psdFileList) {
		// 检查是否已存在同名图片
		const isExist = FUN_判断源文件是否有素材图({ materialFile: psdPath });

		if (isExist) {
			console.log(`跳过已存在图片的PSD: ${psdPath}`); // 如果图片已存在，则跳过该 PSD 的处理
			continue;
		}

		console.log(`正在导出 PSD: ${psdPath}`); // 开始执行导出流程
		const doc = app.Open(psdPath);

		// 获取第一个图层，如果名字匹配则隐藏
		const firstLayer = doc.Layers.Item(1);
		if (firstLayer && adLayerNameSet.has(String(firstLayer.Name).trim().toLowerCase())) {
			firstLayer.Visible = false;
		}

		FUN_当前PSD导出PNG({ materialPath: psdPath, app });

		if (insertAd) {
			FUN_PSD_插入广告(shopName);
		}

		if (insertAd) {
			doc.Close(1);
		} else {
			doc.Close(2);
		}
	}
}
