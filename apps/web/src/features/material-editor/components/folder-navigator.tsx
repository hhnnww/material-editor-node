import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";

export function MAF_上下文件夹(props: { handPath: (newPath: string) => void }) {
	const store = useMafStore();
	const nav = store.serverResInfo?.folderNav;
	const prevLabel = `${nav?.prevStem ?? ""} 上一个文件夹`.trim();
	const nextLabel = `下一个文件夹 ${nav?.nextStem ?? ""}`.trim();

	return (
		<Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }} aria-label="文件夹导航">
			<Button
				variant="text"
				startIcon={<ArrowBackOutlinedIcon fontSize="small" />}
				disabled={!nav?.prevPath}
				onClick={() => props.handPath(nav?.prevPath || "")}
			>
				{prevLabel}
			</Button>
			<Button variant="text" disabled={!nav?.currentPath} onClick={() => props.handPath(nav?.currentPath || "")}>
				{nav?.currentStem || "当前文件夹"}
			</Button>
			<Button
				variant="text"
				endIcon={<ArrowForwardOutlinedIcon fontSize="small" />}
				disabled={!nav?.nextPath}
				onClick={() => props.handPath(nav?.nextPath || "")}
			>
				{nextLabel}
			</Button>
		</Stack>
	);
}
