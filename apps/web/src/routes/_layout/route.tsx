import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LayHeader } from "#/components/layout/app-header";

export const Route = createFileRoute("/_layout")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<Container maxWidth={false} sx={{ py: 3, px: { xs: 2, sm: 3, md: 4 } }}>
			<Stack spacing={3}>
				<LayHeader />
				<Outlet />
			</Stack>
		</Container>
	);
}
