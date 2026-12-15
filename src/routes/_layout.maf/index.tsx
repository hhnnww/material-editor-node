import Stack from "@mui/material/Stack";
import { createFileRoute } from "@tanstack/react-router";
import { MAF_制作首图 } from "#/features/material-editor/components/cover-editor-section";
import { MAF_制作详情 } from "#/features/material-editor/components/detail-editor-section";
import { MafFolderOperations } from "#/features/material-editor/components/folder-operations-section";
import { MafMaterialInfo } from "#/features/material-editor/components/material-info-section";
import { MAF_路径输入 } from "#/features/material-editor/components/path-input-section";
import { MafPublishToTaobao } from "#/features/material-editor/components/taobao-publish-section";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";

export const Route = createFileRoute("/_layout/maf/")({
	component: RouteComponent,
});

function RouteComponent() {
	const store = useMafStore();
	return (
		<Stack spacing={3}>
			<MAF_路径输入 />

			{store.serverResInfo && (
				<>
					<MafFolderOperations />
					<MafPublishToTaobao />
					<MafMaterialInfo />
					<MAF_制作详情 />
					<MAF_制作首图 />
				</>
			)}
		</Stack>
	);
}
