import { os } from "@orpc/server";
import z from "zod";
import { FUN_删除文件 } from "#/server/services/folder/operations/delete-files";

export const ORPC_删除文件 = os.input(z.array(z.string())).handler(async ({ input }) => {
	FUN_删除文件(input);

	return { success: true };
});
