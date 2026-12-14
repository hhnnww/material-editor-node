import { os } from "@orpc/server";
import z from "zod";
import { FUN_保存图片 } from "#/server/services/image/save-image";
import { RUN_制作T500首图 } from "#/server/services/cover/styles/t500";
import { ST_1大1小 } from "#/server/services/cover/layouts/one-large-one-small";
import { ST_1大列2小列 } from "#/server/services/cover/layouts/one-large-col-two-small";
import { ST_列_固定尺寸 } from "#/server/services/cover/layouts/columns-fixed";
import { ST_列自适应 } from "#/server/services/cover/layouts/columns-auto";
import { ST_固定裁剪 } from "#/server/services/cover/layouts/fixed-crop";
import { ST_横版1221 } from "#/server/services/cover/layouts/landscape-1221";
import { ST_竖版1221 } from "#/server/services/cover/layouts/portrait-1221";
import { ST_行自适应 } from "#/server/services/cover/layouts/rows-auto";
import { RUN_制作黑鲸首图 } from "#/server/services/cover/styles/heijing";
import { ST_行固定尺寸 } from "#/server/services/cover/layouts/rows-fixed";

export const ORPC_制作首图 = os
	.input(
		z.object({
			title: z.string(),
			imageList: z.array(
				z.object({
					imagePath: z.string(),
					width: z.number(),
					height: z.number(),
					imageRatio: z.number(),
				}),
			),
			rows: z.number(),
			innerSpacing: z.number(),
			outerSpacing: z.number(),
			style: z.string(),
			layout: z.string(),
			borderRadius: z.number(),
			format: z.string(),
			background: z.string(),
			shopName: z.string(),
			currentStem: z.string(),
			nameNum: z.number(),
			imageOrder: z.enum(["有序", "随机"]).default("有序"),
		}),
	)
	.handler(async (ctx) => {
		const imageList = ctx.input.imageOrder === "随机" ? ST_打乱图片列表(ctx.input.imageList) : ctx.input.imageList;
		const input = { ...ctx.input, imageList };

		const layoutMap: Record<string, () => Promise<Buffer>> = {
			ST_固定裁剪: async () => await ST_固定裁剪({ ...input }),
			ST_1大_1小: async () => await ST_1大1小({ ...input }),
			ST_横版_1221: async () => await ST_横版1221({ ...input }),
			ST_列_自适应: async () => await ST_列自适应(input),
			ST_1大列2小列: async () => await ST_1大列2小列(input),
			ST_行_自适应: async () => await ST_行自适应(input),
			ST_行_固定尺寸: async () => await ST_行固定尺寸(input),
			ST_列_固定尺寸: async () => await ST_列_固定尺寸(input),
			ST_竖版_1221: async () => await ST_竖版1221(input),
		};

		const layoutIm = await layoutMap[ctx.input.layout]();

		if (ctx.input.style === "黑鲸") {
			const st = await RUN_制作黑鲸首图({
				bg: layoutIm,
				title: ctx.input.title,
				format: ctx.input.format === "psd" ? "ps" : ctx.input.format === "pptx" ? "ppt" : ctx.input.format,
				background: ctx.input.background,
				shopName: ctx.input.shopName,
				currentStem: ctx.input.currentStem,
			});
			await FUN_保存图片(st, `st_${ctx.input.nameNum}`, false);
		} else if (ctx.input.style === "T500") {
			const st = await RUN_制作T500首图({
				bg: layoutIm,
				title: ctx.input.title,
				format: ctx.input.format,
				background: ctx.input.background,
				shopName: ctx.input.shopName,
				currentStem: ctx.input.currentStem,
			});
			await FUN_保存图片(st, `st_${ctx.input.nameNum}`, false);
		}

		return ctx.input;
	});

function ST_打乱图片列表<T>(list: T[]): T[] {
	return [...list]
		.map((item) => ({ item, random: Math.random() }))
		.sort((a, b) => a.random - b.random)
		.map(({ item }) => item);
}
