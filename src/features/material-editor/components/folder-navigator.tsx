import { ArrowLeft02Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ButtonGroup } from "#/components/arc/button-group/button-group";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";

export function MAF_上下文件夹(props: { handPath: (newPath: string) => void }) {
	const store = useMafStore();
	const nav = store.serverResInfo?.folderNav;
	const nextLabel = `下一个文件夹 ${nav?.nextStem ?? ""}`.trim();

	return (
		<ButtonGroup
			label="文件夹导航"
			collapseLabels={false}
			items={[
				{
					id: "prev",
					label: `${nav?.prevStem ?? ""} 上一个文件夹`.trim(),
					icon: <HugeiconsIcon icon={ArrowLeft02Icon} size={16} strokeWidth={1.75} />,
					disabled: !nav?.prevPath,
					onSelect: () => props.handPath(nav?.prevPath || ""),
				},
				{
					id: "current",
					label: nav?.currentStem || "当前文件夹",
					disabled: !nav?.currentPath,
					onSelect: () => props.handPath(nav?.currentPath || ""),
				},
				{
					id: "next",
					label: nextLabel,
					content: (
						<span className="inline-flex items-center gap-2">
							<span>{nextLabel}</span>
							<HugeiconsIcon icon={ArrowRight02Icon} size={16} strokeWidth={1.75} />
						</span>
					),
					disabled: !nav?.nextPath,
					onSelect: () => props.handPath(nav?.nextPath || ""),
				},
			]}
		/>
	);
}
