import { createFileRoute } from "@tanstack/react-router";
import { AdLayersPage } from "#/features/ad-layers";

export const Route = createFileRoute("/_layout/ad_layers/")({
	component: AdLayersPage,
});
