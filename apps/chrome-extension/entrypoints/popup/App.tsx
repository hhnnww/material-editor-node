import Button from "@mui/material/Button";
import { ThemeProvider } from "@mui/material/styles";
import { RotateCcw } from "lucide-react";
import { muiTheme } from "@/utils/theme";

const PENDING_RELOAD_TAB_KEY = "pendingReloadTabId";

function App() {
	const handleReloadExtension = async () => {
		try {
			const [activeTab] = await browser.tabs.query({
				active: true,
				currentWindow: true,
			});
			if (activeTab?.id !== undefined) {
				await browser.storage.local.set({
					[PENDING_RELOAD_TAB_KEY]: activeTab.id,
				});
			}
		} catch {
			// 忽略查询失败，仍执行重载
		}
		browser.runtime.reload();
	};

	return (
		<ThemeProvider theme={muiTheme}>
			<div style={{ padding: "12px" }}>
				<Button
					variant="contained"
					disableElevation
					startIcon={<RotateCcw size={15} />}
					onClick={handleReloadExtension}
					sx={{
						textTransform: "none",
						borderRadius: "9999px",
						height: "36px",
						px: 2.5,
						fontSize: "13px",
						fontWeight: 500,
						whiteSpace: "nowrap",
					}}
				>
					重载插件
				</Button>
			</div>
		</ThemeProvider>
	);
}

export default App;
