import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useAppForm } from "#/components/form/create-form";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";

/**
 * 素材信息组件
 *
 * 显示当前选中素材的统计信息，包括文件总数、格式、大小等。
 */
export function MafMaterialInfo() {
	const store = useMafStore();
	const form = useAppForm({
		defaultValues: store.serverResInfo?.materialFormatWithCount,
	});

	return (
		<Paper sx={{ p: 3 }}>
			<Box component="form">
				<Grid container spacing={2}>
					<Grid size={12}>
						<Typography variant="h6">素材信息</Typography>
					</Grid>

					<form.AppField name="count">{(field) => <field.TextField label="总数" col={2} />}</form.AppField>

					<form.AppField name="countTitle">{(field) => <field.TextField label="素材数量" col={2} />}</form.AppField>

					<form.AppField name="format">{(field) => <field.TextField label="素材格式" col={2} />}</form.AppField>

					<form.AppField name="formatTitle">{(field) => <field.TextField label="格式标题" col={2} />}</form.AppField>

					<form.AppField name="size">{(field) => <field.TextField label="素材大小" col={2} />}</form.AppField>
				</Grid>
			</Box>
		</Paper>
	);
}
