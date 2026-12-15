import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { MuiProvider } from "#/components/mui/mui-provider";
import { ToastProvider } from "#/components/mui/toast-provider";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				title: "素材编辑 NODE 1.0",
			},
		],
	}),
	shellComponent: RootDocument,
	notFoundComponent: () => <>404</>,
	errorComponent: () => <>Error</>,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="zh-CN" suppressHydrationWarning>
			<head>
				<HeadContent />
			</head>
			<body>
				<MuiProvider>
					<ToastProvider>{children}</ToastProvider>
				</MuiProvider>
				<Scripts />
			</body>
		</html>
	);
}
