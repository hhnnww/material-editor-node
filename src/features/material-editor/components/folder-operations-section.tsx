import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { InferRouterInputs } from "@orpc/server";
import { useMutation } from "@tanstack/react-query";
import { ButtonGroup } from "#/components/arc/button-group/button-group";
import { useToastStack } from "#/components/arc/toast-stack/toast-stack";
import { useAppForm } from "#/components/form/create-form";
import { orpc } from "#/lib/orpc-client";
import type { ORPC_文件夹操作 } from "#/server/orpc/procedures/folder-execute";
import { useLoadRootPathMutation } from "#/features/material-editor/hooks/use-load-material-path";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { MAFButtonList } from "#/features/material-editor/components/folder-operation-buttons";

/**
 * 文件夹操作组件
 *
 * 提供了一系列按钮，用于对当前选中的素材文件夹执行各种自动化操作（如移动、重命名、解压、导出图片等）。
 */
export function MafFolderOperations() {
	const { toast } = useToastStack();
	const loadFolderMutation = useLoadRootPathMutation();
	const mutation = useMutation(
		orpc.folder.executeOperation.mutationOptions({
			onSuccess: async (ctx) => {
				toast({
					type: "success",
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
	const store = useMafStore();
	return (
		<div className="item-box">
			<h2 className="col-span-12">文件夹操作</h2>

			{MAFButtonList.map((items, index) => {
				const isDangerRow = items.every((item) => item.confirm);
				return (
					<div className="col-span-12" key={index.toString()}>
						<ButtonGroup
							label={`文件夹操作组 ${index + 1}`}
							collapseLabels={false}
							style={
								isDangerRow
									? {
											borderColor: "color-mix(in oklab, var(--danger) 35%, var(--border))",
											color: "var(--danger)",
										}
									: undefined
							}
							items={items.map((item) => {
								const isCurrentPending = mutation.isPending && form.getFieldValue("actionName") === item.name;
								return {
									id: item.name,
									label: item.name,
									disabled: isCurrentPending,
									icon: isCurrentPending ? <HugeiconsIcon icon={Loading03Icon} size={16} strokeWidth={1.75} className="animate-spin" /> : item.icon,
									onSelect: async () => {
										if (item.confirm && !confirm(`确定要 ${item.name}`)) {
											return;
										}
										form.setFieldValue("actionName", item.name);
										form.setFieldValue("shopName", store.shopName);
										form.setFieldValue("rootPath", store.rootPath);
										await form.handleSubmit();
									},
								};
							})}
						/>
					</div>
				);
			})}
		</div>
	);
}
