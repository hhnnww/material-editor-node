import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { AdLayerNamesPanel } from "./ad-layer-names-panel";
import { AdTextReplacementsPanel } from "./ad-text-replacements-panel";

export function AdLayersPage() {
	const [activeTab, setActiveTab] = useState<"layers" | "replacements">("layers");

	return (
		<Stack spacing={3}>
			<Stack spacing={0.5}>
				<Typography variant="h5">广告图层名管理</Typography>
				<Typography variant="body2" color="text.secondary">
					基于 SQLite 持久化存储，修改后在 Photoshop / AI 导出与删除广告操作中实时生效。
				</Typography>
			</Stack>

			<Paper>
				<Tabs
					value={activeTab}
					onChange={(_e, next: "layers" | "replacements") => setActiveTab(next)}
					aria-label="广告规则分类"
				>
					<Tab value="layers" label="广告图层黑名单" />
					<Tab value="replacements" label="文字关键词替换" />
				</Tabs>
			</Paper>

			{activeTab === "layers" ? <AdLayerNamesPanel /> : <AdTextReplacementsPanel />}
		</Stack>
	);
}
