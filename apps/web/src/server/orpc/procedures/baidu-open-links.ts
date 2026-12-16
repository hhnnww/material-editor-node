import { execFile } from "node:child_process";
import { os } from "@orpc/server";
import { z } from "zod";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const baiduUrlSchema = z
	.string()
	.url("链接格式不正确")
	.refine((url) => /^https?:\/\/pan\.baidu\.com\//i.test(url), "仅允许打开百度网盘链接");

/**
 * 通过 Windows 系统默认浏览器批量打开百度网盘链接（绕过浏览器批量弹窗拦截）
 */
export const baiduOpenLinks = os
	.input(
		z.object({
			urls: z.array(baiduUrlSchema).min(1, "至少需要一个百度网盘链接"),
			delayMs: z.number().int().min(0).max(2000).default(150),
		}),
	)
	.handler(async ({ input }) => {
		for (let i = 0; i < input.urls.length; i++) {
			const url = input.urls[i];
			await new Promise<void>((resolve, reject) => {
				execFile("rundll32.exe", ["url.dll,FileProtocolHandler", url], (error) => {
					if (error) reject(error);
					else resolve();
				});
			});
			if (i < input.urls.length - 1 && input.delayMs > 0) {
				await sleep(input.delayMs);
			}
		}

		return {
			openedCount: input.urls.length,
		};
	});
