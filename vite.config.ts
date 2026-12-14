import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { vitePluginLocalImage } from "#/lib/vite-plugin-local-image";

const config = defineConfig({
	optimizeDeps: {
		exclude: ["winax", "@resvg/resvg-js"],
	},
	ssr: {
		external: ["winax", "@resvg/resvg-js"],
	},
	build: {
		rolldownOptions: {
			external: ["winax"],
		},
	},
	resolve: { tsconfigPaths: true },
	plugins: [
		vitePluginLocalImage(),
		devtools(),
		nitro({
			rollupConfig: { external: [/^@sentry\//] },
		}),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
	],
});

export default config;
