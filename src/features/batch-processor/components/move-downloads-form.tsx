import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useMutation } from "@tanstack/react-query";
import { useAppForm } from "#/components/form/create-form";
import { setting } from "#/config";
import { useAutoAction } from "#/features/batch-processor/store/batch-processor.store";
import { orpc } from "#/lib/orpc-client";

/**
 * Download Directory to Material Directory Component
 *
 * 自动将下载目录中的素材移动并重命名到指定的素材库目录，并更新全局状态。
 */
export const COM_下载目录移动到素材目录 = () => {
	const mutation = useMutation(
		orpc.batch.moveDownloads.mutationOptions({
			onSuccess: async (ctx) => {
				useAutoAction.setState((state) => {
					state.dstPath = form.getFieldValue("dstPath");
					state.firstNum = ctx.firstNum;
					state.shopName = form.getFieldValue("shopName");
				});
			},
		}),
	);

	const form = useAppForm({
		defaultValues: {
			shopName: "泡泡素材",
			oriPath: "F:\\DOWN\\xhs",
			dstPath: "F:\\泡泡素材\\3000-3999",
		},

		onSubmit: async (ctx) => {
			await mutation.mutateAsync(ctx.value);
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
						<Typography variant="h6">移动素材到素材文件夹</Typography>
					</Grid>

					<form.AppField name="shopName">
						{(field) => <field.SelectField col={2} label="店铺选择" options={setting.shopList} />}
					</form.AppField>

					<form.AppField name="oriPath">{(field) => <field.TextField col={5} label="下载文件夹" />}</form.AppField>

					<form.AppField name="dstPath">{(field) => <field.TextField col={5} label="素材文件夹" />}</form.AppField>

					<form.AppForm>
						<form.SubmitButtonField label="自动批处理" />
					</form.AppForm>
				</Grid>
			</Box>
		</Paper>
	);
};
