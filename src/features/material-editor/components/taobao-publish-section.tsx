import RocketLaunchOutlinedIcon from "@mui/icons-material/RocketLaunchOutlined";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";
import { useAppForm } from "#/components/form/create-form";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";

export function MafPublishToTaobao() {
	const store = useMafStore();
	const form = useAppForm({
		defaultValues: { title: "" },
		onSubmit: async (ctx) => {
			const title = ctx.value.title;
			await navigator.clipboard.writeText(`${title}${store.serverResInfo?.folderNav.currentStem || ""}`);
			window.open("https://item.upload.taobao.com/sell/publish.htm?catId=201160807", "_blank");
		},
	});
	useEffect(() => {
		if (store.serverResInfo) {
			form.setFieldValue("title", "");
		}
	}, [form.setFieldValue, store.serverResInfo]);

	return (
		<Paper sx={{ p: 3 }}>
			<Box
				component="form"
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					void form.handleSubmit();
				}}
			>
				<Grid container spacing={2}>
					<Grid size={12}>
						<Typography variant="h6">发布到淘宝</Typography>
					</Grid>
					<form.AppField name="title">{(field) => <field.TextField col={12} label="发布标题" />}</form.AppField>
					<form.AppForm>
						<form.SubmitButtonField label="发布到淘宝" icon={<RocketLaunchOutlinedIcon fontSize="small" />} />
					</form.AppForm>
				</Grid>
			</Box>
		</Paper>
	);
}
