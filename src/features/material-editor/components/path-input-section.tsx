import { useAppForm } from "#/components/form/create-form";
import { useLoadRootPathMutation } from "#/features/material-editor/hooks/use-load-material-path";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { MAF_路径输入子表单 } from "#/features/material-editor/components/path-input-form";
import { maf_路径输入表单参数 } from "#/features/material-editor/schemas/path-input.schema";

export function MAF_路径输入() {
	const loaderRootPathMutation = useLoadRootPathMutation();
	const form = useAppForm({
		...maf_路径输入表单参数,
		onSubmit: async (ctx) => {
			useMafStore.setState((state) => {
				state.shopName = ctx.value.shopName;
				state.rootPath = ctx.value.rootPath;
			});

			return await loaderRootPathMutation.mutateAsync({
				rootPath: ctx.value.rootPath,
				shopName: ctx.value.shopName,
			});
		},
	});

	return <MAF_路径输入子表单 form={form} />;
}
