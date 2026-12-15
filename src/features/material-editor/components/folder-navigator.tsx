import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";

export function MAF_上下文件夹(props: { handPath: (newPath: string) => void }) {
	const store = useMafStore();
	const nav = store.serverResInfo?.folderNav;
	const prevLabel = `${nav?.prevStem ?? ""} 上一个文件夹`.trim();
	const nextLabel = `下一个文件夹 ${nav?.nextStem ?? ""}`.trim();

	return (
		<ButtonGroup variant="outlined" aria-label="文件夹导航" sx={{ flexWrap: "wrap" }}>
			<Button
				startIcon={<ArrowBackRoundedIcon fontSize="small" />}
				disabled={!nav?.prevPath}
				onClick={() => props.handPath(nav?.prevPath || "")}
			>
				{prevLabel}
			</Button>
			<Button disabled={!nav?.currentPath} onClick={() => props.handPath(nav?.currentPath || "")}>
				{nav?.currentStem || "当前文件夹"}
			</Button>
			<Button
				endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
				disabled={!nav?.nextPath}
				onClick={() => props.handPath(nav?.nextPath || "")}
			>
				{nextLabel}
			</Button>
		</ButtonGroup>
	);
}
