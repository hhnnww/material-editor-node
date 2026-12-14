import { baiduOpenLinks } from "./procedures/baidu-open-links";
import { orpcGetAllDirectoryList } from "./procedures/batch-list-directories";
import { orpcMaterialAutoMake } from "./procedures/batch-move-downloads";
import { ORPC_制作首图 } from "./procedures/cover-generate";
import { ORPC_制作数据图 } from "./procedures/detail-data-sheet";
import { ORPC_制作详情 } from "./procedures/detail-generate";
import { ORPC_文件夹操作 } from "./procedures/folder-execute";
import { ORPC_删除文件 } from "./procedures/material-delete-files";
import { ORPC_加载素材 } from "./procedures/material-load";
import { orpcMaterialScrpy } from "./procedures/scraper-download";

/**
 * 按业务领域分组的 oRPC 根路由
 */
export const appRouter = {
	material: {
		load: ORPC_加载素材,
		deleteFiles: ORPC_删除文件,
	},
	folder: {
		executeOperation: ORPC_文件夹操作,
	},
	cover: {
		generate: ORPC_制作首图,
	},
	detail: {
		generate: ORPC_制作详情,
		generateDataSheet: ORPC_制作数据图,
	},
	batch: {
		moveDownloads: orpcMaterialAutoMake,
		listDirectories: orpcGetAllDirectoryList,
	},
	scraper: {
		download: orpcMaterialScrpy,
	},
	baidu: {
		openLinks: baiduOpenLinks,
	},
};

export type AppRouter = typeof appRouter;
export default appRouter;
