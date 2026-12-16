import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { vitePluginLocalImage } from "#/lib/vite-plugin-local-image";

const config = defineConfig({
	optimizeDeps: {
		exclude: ["winax", "@resvg/resvg-js", "@libsql/client", "zxing-wasm"],
	},
	ssr: {
		external: ["winax", "@resvg/resvg-js", "@libsql/client", "zxing-wasm"],
	},
	build: {
		rolldownOptions: {
			external: ["winax", "@libsql/client"],
		},
	},
	resolve: { tsconfigPaths: true },
	plugins: [
		vitePluginLocalImage(),
		devtools(),
		nitro({
			rollupConfig: { external: [/^@sentry\//] },
		}),
		tanstackStart(),
		viteReact(),
	],
});

export default config;
