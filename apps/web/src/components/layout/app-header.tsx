import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import CollectionsOutlinedIcon from "@mui/icons-material/CollectionsOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import LayersClearOutlinedIcon from "@mui/icons-material/LayersClearOutlined";
import LinkOutlinedIcon from "@mui/icons-material/LinkOutlined";
import Paper from "@mui/material/Paper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import type { ReactElement } from "react";

type NavPath = "/" | "/maf" | "/auto_action" | "/baidu_links" | "/ad_layers";

const HEADER_OPTIONS: { value: NavPath; label: string; icon: ReactElement }[] = [
	{
		value: "/",
		label: "首页",
		icon: <HomeOutlinedIcon fontSize="small" />,
	},
	{
		value: "/maf",
		label: "素材编辑",
		icon: <CollectionsOutlinedIcon fontSize="small" />,
	},
	{
		value: "/auto_action",
		label: "批处理",
		icon: <AutoFixHighOutlinedIcon fontSize="small" />,
	},
	{
		value: "/baidu_links",
		label: "网盘链接",
		icon: <LinkOutlinedIcon fontSize="small" />,
	},
	{
		value: "/ad_layers",
		label: "广告图层管理",
		icon: <LayersClearOutlinedIcon fontSize="small" />,
	},
];

export function LayHeader() {
	const navigate = useNavigate();
	const router = useRouter();
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	const activeValue: NavPath =
		HEADER_OPTIONS.find((item) => (item.value === "/" ? pathname === "/" : pathname.startsWith(item.value)))?.value ??
		"/";

	return (
		<Paper component="nav" aria-label="主导航">
			<Tabs
				value={activeValue}
				onChange={(_event, next: NavPath) => {
					void navigate({ to: next });
				}}
				aria-label="主导航"
				variant="scrollable"
				scrollButtons="auto"
			>
				{HEADER_OPTIONS.map((item) => (
					<Tab
						key={item.value}
						value={item.value}
						label={item.label}
						icon={item.icon}
						iconPosition="start"
						onMouseEnter={() => {
							void router.preloadRoute({ to: item.value });
						}}
						onFocus={() => {
							void router.preloadRoute({ to: item.value });
						}}
					/>
				))}
			</Tabs>
		</Paper>
	);
}
