import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { InferRouterInputs } from "@orpc/server";
import { useMutation } from "@tanstack/react-query";
import { useAppForm } from "#/components/form/create-form";
import { useToast } from "#/components/mui/toast-provider";
import { MAFButtonList } from "#/features/material-editor/components/folder-operation-buttons";
import { useLoadRootPathMutation } from "#/features/material-editor/hooks/use-load-material-path";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { orpc } from "#/lib/orpc-client";
import type { ORPC_文件夹操作 } from "#/server/orpc/procedures/folder-execute";

/**
 * 文件夹操作组件
 *
 * 提供了一系列按钮，用于对当前选中的素材文件夹执行各种自动化操作（如移动、重命名、解压、导出图片等）。
 */
export function MafFolderOperations() {
	const { toast } = useToast();
	const loadFolderMutation = useLoadRootPathMutation();
	const store = useMafStore();
	const mutation = useMutation(
		orpc.folder.executeOperation.mutationOptions({
			onSuccess: async (ctx) => {
				toast({
					severity: "success",
					title: `${ctx.actionName} 操作成功`,
				});
				await loadFolderMutation.mutateAsync({
					rootPath: store.rootPath,
					shopName: store.shopName,
				});
			},
		}),
	);
	const form = useAppForm({
		defaultValues: {
			actionName: "",
			rootPath: "",
			shopName: "",
		} as InferRouterInputs<typeof ORPC_文件夹操作>,

		onSubmit: async (ctx) => {
			return await mutation.mutateAsync(ctx.value);
		},
	});

	return (
		<Paper sx={{ p: 3 }}>
			<Stack spacing={2}>
				<Typography variant="h6">文件夹操作</Typography>

				{MAFButtonList.map((items, index) => {
					const isDangerRow = items.every((item) => item.confirm);
					return (
						<ButtonGroup
							key={index.toString()}
							variant="outlined"
							color={isDangerRow ? "error" : "primary"}
							aria-label={`文件夹操作组 ${index + 1}`}
							sx={{ flexWrap: "wrap", rowGap: 1 }}
						>
							{items.map((item) => {
								const isCurrentPending = mutation.isPending && form.getFieldValue("actionName") === item.name;
								return (
									<Button
										key={item.name}
										loading={isCurrentPending}
										loadingPosition="start"
										startIcon={item.icon}
										onClick={async () => {
											if (item.confirm && !confirm(`确定要 ${item.name}`)) {
												return;
											}
											form.setFieldValue("actionName", item.name);
											form.setFieldValue("shopName", store.shopName);
											form.setFieldValue("rootPath", store.rootPath);
											await form.handleSubmit();
										}}
									>
										{item.name}
									</Button>
								);
							})}
						</ButtonGroup>
					);
				})}
			</Stack>
		</Paper>
	);
}
