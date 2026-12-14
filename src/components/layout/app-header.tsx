import { Home01Icon, ImagePlayIcon, Link01Icon, WorkflowCircle01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import SegmentedControl from "#/components/arc/segmented-control/segmented-control";

type NavPath = "/" | "/maf" | "/auto_action" | "/baidu_links";

const HEADER_OPTIONS: { value: NavPath; label: string; accessory: React.ReactNode }[] = [
	{
		value: "/",
		label: "首页",
		accessory: <HugeiconsIcon icon={Home01Icon} size={15} strokeWidth={1.75} />,
	},
	{
		value: "/maf",
		label: "素材编辑",
		accessory: <HugeiconsIcon icon={ImagePlayIcon} size={15} strokeWidth={1.75} />,
	},
	{
		value: "/auto_action",
		label: "批处理",
		accessory: <HugeiconsIcon icon={WorkflowCircle01Icon} size={15} strokeWidth={1.75} />,
	},
	{
		value: "/baidu_links",
		label: "网盘链接",
		accessory: <HugeiconsIcon icon={Link01Icon} size={15} strokeWidth={1.75} />,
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
		<nav aria-label="主导航">
			<SegmentedControl
				label="主导航"
				options={HEADER_OPTIONS}
				value={activeValue}
				onValueChange={(next) => {
					void navigate({ to: next as NavPath });
				}}
				onOptionIntent={(next) => {
					void router.preloadRoute({ to: next as NavPath });
				}}
			/>
		</nav>
	);
}
