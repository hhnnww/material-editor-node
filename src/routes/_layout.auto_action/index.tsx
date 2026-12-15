import Stack from "@mui/material/Stack";
import { createFileRoute } from "@tanstack/react-router";
import { COM_自动处理面板 } from "#/features/batch-processor/components/auto-process-panel";
import { COM_下载目录移动到素材目录 } from "#/features/batch-processor/components/move-downloads-form";

export const Route = createFileRoute("/_layout/auto_action/")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<Stack spacing={3}>
			<COM_下载目录移动到素材目录 />
			<COM_自动处理面板 />
		</Stack>
	);
}
