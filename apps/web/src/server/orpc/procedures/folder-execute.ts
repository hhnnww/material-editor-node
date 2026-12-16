import path from "node:path";
import { os } from "@orpc/server";
import z from "zod";
import { FUN_创建文件夹 } from "#/server/services/folder/init/create-folder";
import { FUN_EPS文件转AI文件 } from "#/server/services/folder/operations/convert-eps-to-ai";
import { FUN_图片转PSD } from "#/server/services/folder/operations/convert-image-to-psd";
import { FUN_复制效果图片到剪切板 } from "#/server/services/folder/operations/copy-effect-to-clipboard";
import { FUN_复制到预览图 } from "#/server/services/folder/operations/copy-to-preview";
import { FUN_享设计制作预览图 } from "#/server/services/folder/operations/create-design006-preview";
import { FUN_删除广告文件 } from "#/server/services/folder/operations/delete-ad-files";
import { FUN_删除文件夹内所有图片 } from "#/server/services/folder/operations/delete-all-material-images";
import { FUN_删除EPS文件 } from "#/server/services/folder/operations/delete-eps-files";
import { FUN_删除没有预览图的PSD文件 } from "#/server/services/folder/operations/delete-psd-without-preview";
import { FUN_AI导出图片 } from "#/server/services/folder/operations/export-ai-images";
import { FUN_PPT导出图片 } from "#/server/services/folder/operations/export-pptx-images";
import { FUN_PSD导出图片 } from "#/server/services/folder/operations/export-psd-images";
import { unzipFiles } from "#/server/services/folder/operations/extract-zip";
import { FUN_子目录移动到根目录 } from "#/server/services/folder/operations/flatten-subfolders-to-root";
import { FUN_遮盖图片二维码 } from "#/server/services/folder/operations/mask-material-qrcodes";
import { moveRootMaterialsToSubfolders } from "#/server/services/folder/operations/move-root-materials-to-subfolders";
import { moveImagesToEffectFolder } from "#/server/services/folder/operations/move-to-effect-folder";
import { FUN_移动到数字目录 } from "#/server/services/folder/operations/move-to-numbered-folder";
import { FUN_移动到根目录 } from "#/server/services/folder/operations/move-to-root";
import { FUN_打开没有预览图的AI文件 } from "#/server/services/folder/operations/open-ai-without-preview";
import { FUN_打开桌面上传文件夹 } from "#/server/services/folder/operations/open-desktop-upload-folder";
import { FUN_打开文件夹 } from "#/server/services/folder/operations/open-folder";
import { FUN_打开没有预览图的PPT文件 } from "#/server/services/folder/operations/open-ppt-without-preview";
import { FUN_打开没有预览图的PSD文件 } from "#/server/services/folder/operations/open-psd-without-preview";
import { FUN_打开素材大目录 } from "#/server/services/folder/operations/open-shop-root-folder";
import { FUN_PSD_删除广告_导出图片 } from "#/server/services/folder/operations/remove-psd-ad-and-export";
import { FUN_文件重命名 } from "#/server/services/folder/operations/rename-files";
import { FUN_子目录图片重命名 } from "#/server/services/folder/operations/rename-subfolder-images";
import { FUN_子文件夹源文件重命名 } from "#/server/services/folder/operations/rename-subfolder-sources";
import { FUN_子目录重命名 } from "#/server/services/folder/operations/rename-subfolders";
import { FUN_享设计文件夹重构 } from "#/server/services/folder/operations/restructure-design006-folder";
import { FUN_子目录图片横向排列 } from "#/server/services/folder/operations/stitch-subfolder-images-horizontal";
import { FUN_裁剪PNG透明边框 } from "#/server/services/folder/operations/trim-png-transparency";
import { FUN_素材图水印 } from "#/server/services/folder/operations/watermark-material-images";

export const ORPC_文件夹操作 = os
	.input(
		z.object({
			rootPath: z.string(),
			shopName: z.string(),
			actionName: z.string(),
		}),
	)
	.handler(async (ctx) => {
		const folderStructure = FUN_创建文件夹(ctx.input.rootPath);
		console.log(`正在执行操作: ${ctx.input.actionName}`);

		const actionName = ctx.input.actionName;

		switch (actionName) {
			case "打开素材文件夹":
				FUN_打开文件夹(folderStructure.materialPath);
				break;
			case "打开效果图文件夹":
				FUN_打开文件夹(folderStructure.effectPath);
				break;
			case "移动到根目录":
				FUN_移动到根目录([
					folderStructure.materialPath,
					folderStructure.previewPath,
					path.join(folderStructure.thumbPath, "预览图"),
				]);
				break;
			case "移动到效果图":
				await moveImagesToEffectFolder(
					folderStructure.materialPath,
					folderStructure.effectPath,
					folderStructure.thumbPath,
				);
				break;
			case "解压ZIP":
				unzipFiles(folderStructure.materialPath);
				break;
			case "文件重命名":
				FUN_文件重命名(folderStructure.materialPath, ctx.input.shopName);
				break;
			case "删除广告文件":
				FUN_删除广告文件(folderStructure.materialPath);
				break;
			case "PSD导出图片":
				await FUN_PSD导出图片(folderStructure.materialPath, false, ctx.input.shopName);
				break;
			case "复制到预览图":
				await FUN_复制到预览图(folderStructure.materialPath, folderStructure.previewPath, folderStructure.thumbPath);
				break;
			case "删除素材文件夹内所有图片":
				FUN_删除文件夹内所有图片([folderStructure.materialPath]);
				break;
			case "删除预览图":
				FUN_删除文件夹内所有图片([folderStructure.previewPath, `${folderStructure.thumbPath}/预览图`]);
				break;
			case "删除效果图":
				FUN_删除文件夹内所有图片([folderStructure.effectPath, `${folderStructure.thumbPath}/效果图`]);
				break;
			case "删除没有预览图的PSD文件":
				FUN_删除没有预览图的PSD文件(folderStructure.materialPath);
				break;
			case "PPT导出图片":
				await FUN_PPT导出图片(folderStructure.materialPath);
				break;
			case "打开没有预览图的PPT文件":
				FUN_打开没有预览图的PPT文件(folderStructure.materialPath);
				break;
			case "子目录内容移动到根":
				FUN_子目录移动到根目录(folderStructure.materialPath);
				break;
			case "根目录素材移动到子文件夹":
				moveRootMaterialsToSubfolders(folderStructure.materialPath);
				break;
			case "子目录重命名":
				FUN_子目录重命名(folderStructure.materialPath, ctx.input.shopName);
				break;
			case "享设计文件夹重构":
				FUN_享设计文件夹重构(folderStructure.materialPath);
				break;
			case "子文件夹源文件重命名":
				FUN_子文件夹源文件重命名(folderStructure.materialPath);
				break;
			case "打开没有预览图的AI文件":
				FUN_打开没有预览图的AI文件(folderStructure.materialPath);
				break;
			case "AI导出图片":
				await FUN_AI导出图片(folderStructure.materialPath, false);
				break;
			case "享设计制作预览图":
				await FUN_享设计制作预览图(folderStructure.materialPath);
				break;
			case "图片转PSD":
				FUN_图片转PSD(folderStructure.materialPath);
				break;
			case "打开没有预览图的PSD文件":
				FUN_打开没有预览图的PSD文件(folderStructure.materialPath);
				break;
			case "打开桌面上传文件夹":
				FUN_打开桌面上传文件夹();
				break;
			case "打开小夕素材大目录":
				FUN_打开素材大目录("小夕素材");
				break;
			case "打开饭桶设计大目录":
				FUN_打开素材大目录("饭桶设计");
				break;
			case "打开泡泡素材大目录":
				FUN_打开素材大目录("泡泡素材");
				break;
			case "子目录图片重命名":
				FUN_子目录图片重命名(folderStructure.materialPath);
				break;
			case "PSD导出图片—插入广告":
				await FUN_PSD导出图片(folderStructure.materialPath, true, ctx.input.shopName);
				break;
			case "AI导出图片-插入广告":
				await FUN_AI导出图片(folderStructure.materialPath, true);
				break;
			case "素材图水印":
				await FUN_素材图水印(folderStructure.materialPath, ctx.input.shopName);
				break;
			case "PSD删除广告_导出图片":
				await FUN_PSD_删除广告_导出图片(folderStructure.materialPath, ctx.input.shopName);
				break;
			case "删除EPS文件":
				FUN_删除EPS文件(folderStructure.materialPath);
				break;
			case "移动到数字目录":
				FUN_移动到数字目录({
					folderList: [
						folderStructure.materialPath,
						folderStructure.previewPath,
						path.join(folderStructure.thumbPath, "预览图"),
					],
				});
				break;
			case "子目录图片横向拼接":
				FUN_子目录图片横向排列({ materialPath: folderStructure.materialPath });
				break;
			case "EPS文件转AI文件":
				await FUN_EPS文件转AI文件({
					materialPath: folderStructure.materialPath,
				});
				break;
			case "复制效果图":
				FUN_复制效果图片到剪切板({
					effectPath: folderStructure.effectPath,
				});
				break;
			case "裁剪PNG透明边框":
				await FUN_裁剪PNG透明边框(folderStructure.materialPath);
				break;
			case "遮盖图片二维码":
				await FUN_遮盖图片二维码(folderStructure.materialPath, folderStructure.effectPath, folderStructure.thumbPath);
				break;
		}

		return { success: true, actionName: ctx.input.actionName, refresh: false };
	});
