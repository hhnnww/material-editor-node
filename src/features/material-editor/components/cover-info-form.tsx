import WallpaperOutlinedIcon from "@mui/icons-material/WallpaperOutlined";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { withForm } from "#/components/form/create-form";
import { setting } from "#/config";
import { maf_制作首图_表单参数 } from "#/features/material-editor/schemas/cover-form.schema";

export const MAF_制作首图_子表单_首图信息 = withForm({
	...maf_制作首图_表单参数,
	render: function Render({ form }) {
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
							<Typography variant="h6">制作首图</Typography>
						</Grid>
						<form.AppField name="title">{(field) => <field.TextField label="标题" col={2} />}</form.AppField>
						<form.AppField name="style">
							{(field) => <field.SelectField label="样式" col={2} options={setting.stStyleList} />}
						</form.AppField>
						<form.AppField name="layout">
							{(field) => <field.SelectField label="布局" options={setting.stLayoutList} col={2} />}
						</form.AppField>
						<form.AppField name="rows">
							{(field) => <field.NumberField label="栏数" col={2} min={1} max={20} step={1} />}
						</form.AppField>
						<form.AppField name="format">{(field) => <field.TextField label="格式" col={2} />}</form.AppField>
						<form.AppField name="background">
							{(field) => <field.TextField label="背景颜色" col={2} prefix="#" />}
						</form.AppField>
						<form.AppField name="borderRadius">
							{(field) => <field.NumberField label="小图圆角" col={2} min={0} max={100} step={5} />}
						</form.AppField>
						<form.AppField name="innerSpacing">
							{(field) => <field.NumberField label="内边距" col={2} min={0} max={100} step={5} />}
						</form.AppField>
						<form.AppField name="outerSpacing">
							{(field) => <field.NumberField label="外边距" col={2} min={0} max={100} step={5} />}
						</form.AppField>
						<form.AppField name="currentStem">{(field) => <field.TextField label="当前货号" col={2} />}</form.AppField>
						<form.AppField name="nameNum">
							{(field) => <field.NumberField label="保存名称" col={2} min={1} max={10} step={1} />}
						</form.AppField>
						<form.AppField name="shopName">{(field) => <field.TextField label="当前店铺" col={2} />}</form.AppField>
						<form.AppField name="imageOrder">
							{(field) => <field.SelectField label="排序" options={setting.stImageOrderList} col={2} />}
						</form.AppField>
						<form.AppForm>
							<form.SubmitButtonField label="制作首图" icon={<WallpaperOutlinedIcon fontSize="small" />} />
						</form.AppForm>
					</Grid>
				</Box>
			</Paper>
		);
	},
});
