import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useMutation } from "@tanstack/react-query";
import { useAppForm } from "#/components/form/create-form";
import { useToast } from "#/components/mui/toast-provider";
import { maf_详情表单参数 } from "#/features/material-editor/schemas/detail-form.schema";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { orpc } from "#/lib/orpc-client";

export function MAF_制作详情() {
	const { toast } = useToast();
	const mutation = useMutation(
		orpc.detail.generate.mutationOptions({
			onSuccess: () => {
				toast({
					severity: "success",
					title: "制作详情成功",
				});
			},
		}),
	);
	const makdDate = useMutation(orpc.detail.generateDataSheet.mutationOptions());

	const store = useMafStore();
	const form = useAppForm({
		...maf_详情表单参数,
		onSubmit: async (ctx) => {
			if (!store.serverResInfo?.effectImageList || !store.serverResInfo.previewImageList) {
				alert("必须先加载图片");
				return;
			}
			await makdDate.mutateAsync(
				[
					{
						name: "商家编码",
						content: `${store.serverResInfo.folderNav.currentStem} (对应网盘编号)`,
					},
					{
						name: "素材格式",
						content: store.serverResInfo.materialFormatWithCount.formatTitle,
					},
					{
						name: "素材数量",
						content: store.serverResInfo.materialFormatWithCount.countTitle,
					},
					{
						name: "素材大小",
						content: `${store.serverResInfo.materialFormatWithCount.size} (可按需下载)`,
					},
					{
						name: "发货方式",
						content: "本店仅支持百度网盘实时发货 不支持其他任何方式",
					},
					{
						name: "发货时间",
						content: "24小时机器人值守 拍下后全自动秒发货",
					},
				].concat(
					store.shopName === "泡泡素材"
						? [
								{
									name: "PSD文件",
									content: "本店PSD文件不分层，购买前请知晓。",
								},
							]
						: [],
				),
			);
			return await mutation.mutateAsync({
				...ctx.value,
				effectImageList: store.serverResInfo?.effectImageList,
				previewImageList: store.serverResInfo.previewImageList,
			});
		},
	});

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
						<Typography variant="h6">制作详情</Typography>
					</Grid>

					<form.AppField name="rows">
						{(field) => <field.NumberField label="栏数" col={2} min={1} max={5} step={1} />}
					</form.AppField>

					<form.AppField name="制作效果图">
						{(field) => <field.SelectField label="制作效果图" options={["制作", "不制作"]} col={2} />}
					</form.AppField>

					<form.AppField name="制作预览图">
						{(field) => <field.SelectField label="制作预览图" options={["制作", "不制作"]} col={2} />}
					</form.AppField>

					<form.AppField name="borderRadius">
						{(field) => <field.NumberField label="小图圆角" col={2} min={0} max={50} step={5} />}
					</form.AppField>

					<form.AppField name="innerSpacing">
						{(field) => <field.NumberField label="内边距" col={2} min={0} max={100} step={5} />}
					</form.AppField>

					<form.AppField name="outerSpacing">
						{(field) => <field.NumberField label="外边距" col={2} min={0} max={100} step={5} />}
					</form.AppField>

					<form.AppForm>
						<form.SubmitButtonField label="制作详情" icon={<ViewQuiltOutlinedIcon fontSize="small" />} />
					</form.AppForm>
				</Grid>
			</Box>
		</Paper>
	);
}
