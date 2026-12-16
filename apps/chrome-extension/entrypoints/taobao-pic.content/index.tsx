import { createRoot } from "react-dom/client";
import { TaobaoPicPanel } from "./taobao-panel";

export default defineContentScript({
	matches: ["https://sucai.wangpu.taobao.com/select.htm**"],
	runAt: "document_end",
	main(ctx) {
		const ui = createIntegratedUi(ctx, {
			position: "overlay",
			anchor: "body",
			onMount(container) {
				container.style.setProperty("position", "fixed", "important");
				container.style.setProperty("top", "0", "important");
				container.style.setProperty("left", "0", "important");
				container.style.setProperty("width", "0", "important");
				container.style.setProperty("height", "0", "important");
				container.style.setProperty("z-index", "2147483647", "important");
				container.style.setProperty("transform", "none", "important");
				container.style.setProperty("filter", "none", "important");
				container.style.setProperty("isolation", "auto", "important");

				const rootElement = document.createElement("div");
				rootElement.style.setProperty("position", "fixed", "important");
				rootElement.style.setProperty("z-index", "2147483647", "important");
				container.append(rootElement);

				const root = createRoot(rootElement);
				root.render(<TaobaoPicPanel />);
				return root;
			},
			onRemove(root) {
				root?.unmount();
			},
		});

		ui.mount();
	},
});
