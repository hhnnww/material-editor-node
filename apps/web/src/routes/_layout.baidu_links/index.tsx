import { createFileRoute } from "@tanstack/react-router";
import { BaiduLinksPage } from "#/features/baidu-links";

export const Route = createFileRoute("/_layout/baidu_links/")({
	component: BaiduLinksPage,
});
