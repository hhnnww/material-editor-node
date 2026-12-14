import { os } from "@orpc/server";
import z from "zod";
import { FUN_保存图片 } from "#/server/services/image/save-image";
import { FUN_清空上传文件夹 } from "#/server/services/image/clear-upload-folder";
import { XQ_制作数据图 } from "#/server/services/detail/create-data-sheet";

export const ORPC_制作数据图 = os
	.input(
		z.array(
			z.object({
				name: z.string(),
				content: z.string(),
			}),
		),
	)
	.handler(async (ctx) => {
		await FUN_清空上传文件夹();
		console.log(ctx.input);
		const dataBg = await XQ_制作数据图(ctx.input);
		await FUN_保存图片(dataBg, "xq_1", false);
		return { success: true };
	});
