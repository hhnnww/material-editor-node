import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Scripts } from "@tanstack/react-router";
import { ToastStack, ToastStackProvider } from "#/components/arc/toast-stack/toast-stack";
import appCss from "../styles.css?url";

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
		links: [
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	shellComponent: RootDocument,
	notFoundComponent: () => <>404</>,
	errorComponent: () => <>Error</>,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="zh-CN" data-theme="dark" className="dark">
			<head>
				<HeadContent />
			</head>
			<body>
				<ToastStackProvider>
					{children}
					<ToastStack position="bottom-center" />
				</ToastStackProvider>
				<Scripts />
			</body>
		</html>
	);
}
