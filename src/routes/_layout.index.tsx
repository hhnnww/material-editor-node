import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_layout/")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<Paper sx={{ p: 3 }}>
			<Typography variant="h6">素材编辑 NODE 1.0</Typography>
			<Typography variant="body2" sx={{ color: "text.secondary", mt: 1 }}>
				请通过顶部导航栏切换至素材编辑、批处理或网盘链接工具。
			</Typography>
		</Paper>
	);
}
