import { os } from "@orpc/server";
import z from "zod";
import { FUN_创建文件夹 } from "#/server/services/folder/init/create-folder";
import { FUN_验证文件夹 } from "#/server/services/folder/init/validate-folder";
import { generateThumbnailsFromEffects } from "#/server/services/folder/operations/generate-effect-thumbnails";
import { FUN_获取上下文件夹 } from "#/server/services/folder/info/get-adjacent-folders";
import { FUN_获取效果图 } from "#/server/services/folder/info/get-effect-images";
import { FUN_获取素材格式 } from "#/server/services/folder/info/get-material-format";
import { FUN_获取预览图 } from "#/server/services/folder/info/get-preview-images";

export const ORPC_加载素材 = os
	.input(
		z.object({
			rootPath: z.string(),
			shopName: z.string(),
		}),
	)
	.handler(async (ctx) => {
		const res = FUN_验证文件夹(ctx.input.rootPath);
		if (!res.success) {
			throw new Error(res.message);
		}
		const folderStructure = FUN_创建文件夹(ctx.input.rootPath);
		const effectImageList = await FUN_获取效果图(folderStructure.effectPath, folderStructure.thumbPath);
		const previewImageList = await FUN_获取预览图({
			materialPath: folderStructure.materialPath,
			previewPath: folderStructure.previewPath,
			thumbPath: folderStructure.thumbPath,
		});
		const materialFormatWithCount = FUN_获取素材格式(folderStructure.materialPath);
		const folderNav = await FUN_获取上下文件夹(ctx.input.rootPath);
		await generateThumbnailsFromEffects(folderStructure.effectPath, folderStructure.thumbPath);
		return {
			folderStructure,
			effectImageList,
			previewImageList,
			materialFormatWithCount,
			folderNav,
			refresh: true,
			shopName: ctx.input.shopName,
			rootPath: ctx.input.rootPath,
		};
	});
