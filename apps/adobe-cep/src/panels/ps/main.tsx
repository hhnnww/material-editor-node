import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PsPanel } from "./ps-panel";

const rootEl = document.getElementById("root");
if (rootEl) {
	createRoot(rootEl).render(
		<StrictMode>
			<PsPanel />
		</StrictMode>,
	);
}
