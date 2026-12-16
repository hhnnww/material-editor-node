import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAppForm } from "#/components/form/create-form";
import { useToast } from "#/components/mui/toast-provider";
import { MAF_制作首图_子表单_首图信息 } from "#/features/material-editor/components/cover-info-form";
import { MAF_效果图列表 } from "#/features/material-editor/components/effect-image-list";
import { MAF_预览图列表 } from "#/features/material-editor/components/preview-image-list";
import { maf_制作首图_表单参数 } from "#/features/material-editor/schemas/cover-form.schema";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { orpc } from "#/lib/orpc-client";

export function MAF_制作首图() {
	const store = useMafStore();
	const { toast } = useToast();
	const mutation = useMutation(
		orpc.cover.generate.mutationOptions({
			onSuccess: () => {
				toast({
					severity: "success",
					title: "制作首图成功",
				});
			},
		}),
	);

	const form = useAppForm({
		...maf_制作首图_表单参数,
		onSubmit: async (ctx) => {
			if (ctx.value.title === "") {
				alert("必须填写标题");
				return;
			}
			return mutation.mutateAsync(ctx.value);
		},
	});

	useEffect(() => {
		if (store.serverResInfo?.materialFormatWithCount.format) {
			form.setFieldValue("format", store.serverResInfo?.materialFormatWithCount.format);
			form.setFieldValue("currentStem", store.serverResInfo.folderNav.currentStem);
			form.setFieldValue("shopName", store.shopName);
			form.clearFieldValues("imageList");
			form.setFieldValue("title", "");
		}
	}, [store, form.setFieldValue, form.clearFieldValues]);

	return (
		<>
			<MAF_制作首图_子表单_首图信息 form={form} />

			{store.serverResInfo?.effectImageList && store.serverResInfo.effectImageList.length > 0 && (
				<MAF_效果图列表 form={form} effectImageList={store.serverResInfo?.effectImageList} />
			)}

			{store.serverResInfo?.previewImageList && store.serverResInfo.previewImageList.length > 0 && (
				<MAF_预览图列表 form={form} previewImageList={store.serverResInfo?.previewImageList} />
			)}
		</>
	);
}
