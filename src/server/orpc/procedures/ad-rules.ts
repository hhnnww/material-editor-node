import { os } from "@orpc/server";
import z from "zod";
import {
	batchCreateAdLayerNames,
	createAdLayerName,
	createAdTextReplacement,
	deleteAdLayerNames,
	deleteAdTextReplacement,
	listAdLayerNames,
	listAdTextReplacements,
	updateAdLayerName,
	updateAdTextReplacement,
} from "#/server/services/ad-rules/ad-rules.service";

export const adRulesRouter = {
	listLayerNames: os.handler(async () => {
		return listAdLayerNames();
	}),
	createLayerName: os
		.input(
			z.object({
				name: z.string().min(1, "请输入广告图层名"),
				enabled: z.boolean().optional(),
			}),
		)
		.handler(async ({ input }) => {
			return createAdLayerName(input);
		}),
	batchCreateLayerNames: os
		.input(
			z.object({
				names: z.array(z.string()),
			}),
		)
		.handler(async ({ input }) => {
			return batchCreateAdLayerNames(input.names);
		}),
	updateLayerName: os
		.input(
			z.object({
				id: z.number().int().positive(),
				name: z.string().min(1).optional(),
				enabled: z.boolean().optional(),
			}),
		)
		.handler(async ({ input }) => {
			return updateAdLayerName(input);
		}),
	deleteLayerNames: os
		.input(
			z.object({
				ids: z.array(z.number().int().positive()).min(1),
			}),
		)
		.handler(async ({ input }) => {
			return deleteAdLayerNames(input.ids);
		}),
	listTextReplacements: os.handler(async () => {
		return listAdTextReplacements();
	}),
	createTextReplacement: os
		.input(
			z.object({
				ori: z.string().min(1, "请输入原关键词"),
				dst: z.string(),
				enabled: z.boolean().optional(),
			}),
		)
		.handler(async ({ input }) => {
			return createAdTextReplacement(input);
		}),
	updateTextReplacement: os
		.input(
			z.object({
				id: z.number().int().positive(),
				ori: z.string().min(1).optional(),
				dst: z.string().optional(),
				enabled: z.boolean().optional(),
			}),
		)
		.handler(async ({ input }) => {
			return updateAdTextReplacement(input);
		}),
	deleteTextReplacement: os
		.input(
			z.object({
				id: z.number().int().positive(),
			}),
		)
		.handler(async ({ input }) => {
			return deleteAdTextReplacement(input.id);
		}),
};
