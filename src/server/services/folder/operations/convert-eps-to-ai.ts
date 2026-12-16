import fs from "node:fs";
import path from "node:path";
import winax from "winax";
import { TerminalProgress, yieldEventLoop } from "#/server/services/folder/utils/terminal-progress";
import { FUN_递归遍历文件夹 } from "#/server/services/folder/utils/walk-directory";

/**
 * 遍历指定目录下的 EPS 文件并将其转换为 AI 格式
 * @param props.materialPath 素材根目录路径
 */
export const FUN_EPS文件转AI文件 = async (props: { materialPath: string }) => {
	const epsFileList = FUN_递归遍历文件夹(props.materialPath, [".eps"]);

	if (epsFileList.length === 0) return;

	const pendingEpsFiles = epsFileList.filter((epsPath) => {
		const fileDir = path.dirname(epsPath);
		const fileStem = path.basename(epsPath, path.extname(epsPath));
		const aiPath = path.join(fileDir, `${fileStem}.ai`);
		return !fs.existsSync(aiPath);
	});
	const skipped = epsFileList.length - pendingEpsFiles.length;

	if (pendingEpsFiles.length === 0) {
		console.log(`[EPS转AI] 所有 ${epsFileList.length} 个 EPS 文件均已存在对应 AI 文件，无需处理`);
		return;
	}

	try {
		const app = new winax.Object("Illustrator.Application");
		app.UserInteractionLevel = -1; // 忽略警告

		const progress = new TerminalProgress({
			label: "EPS转AI",
			total: pendingEpsFiles.length,
			skipped,
		});

		try {
			for (const epsPath of pendingEpsFiles) {
				progress.startItem(epsPath);
				await yieldEventLoop();
				try {
					const fileDir = path.dirname(epsPath);
					const fileStem = path.basename(epsPath, path.extname(epsPath));
					const aiPath = path.join(fileDir, `${fileStem}.ai`);

					const doc = app.Open(epsPath);

					const aiSaveOptions = new winax.Object("Illustrator.IllustratorSaveOptions");
					doc.SaveAs(aiPath, aiSaveOptions);

					// 关闭文档 (2 = SaveOptions.DONOTCHANGES)
					doc.Close(2);
					progress.tick(true);
				} catch (err) {
					progress.logError(`转换单个文件失败: ${epsPath}`, err);
					progress.tick(false);
				}
				await yieldEventLoop();
			}
		} finally {
			progress.finish();
		}
	} catch (error) {
		console.error("调用 Illustrator 失败，请确保已安装 Illustrator", error);
	}
};
