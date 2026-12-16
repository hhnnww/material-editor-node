import path from "node:path";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const target = process.env.CEP_TARGET === "ai" ? "ai" : "ps";
const entryHtml = target === "ai" ? "ai.html" : "ps.html";

export default defineConfig({
	base: "./",
	plugins: [viteReact(), viteSingleFile()],
	build: {
		outDir: path.resolve(import.meta.dirname, "dist", target),
		emptyOutDir: true,
		target: "es2020",
		cssCodeSplit: false,
		assetsInlineLimit: 100_000_000,
		rollupOptions: {
			input: path.resolve(import.meta.dirname, entryHtml),
		},
	},
});
