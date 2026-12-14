import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { useToastStack } from "#/components/arc/toast-stack/toast-stack";
import { useAppForm } from "#/components/form/create-form";
import { orpc } from "#/lib/orpc-client";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { MAF_效果图列表 } from "#/features/material-editor/components/effect-image-list";
import { MAF_预览图列表 } from "#/features/material-editor/components/preview-image-list";
import { MAF_制作首图_子表单_首图信息 } from "#/features/material-editor/components/cover-info-form";
import { maf_制作首图_表单参数 } from "#/features/material-editor/schemas/cover-form.schema";

export function MAF_制作首图() {
	const store = useMafStore();
	const { toast } = useToastStack();
	const mutation = useMutation(
		orpc.cover.generate.mutationOptions({
			onSuccess: () => {
				toast({
					type: "success",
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

			{store.serverResInfo?.effectImageList && store.serverResInfo.effectImageList.length > 0 && <MAF_效果图列表 form={form} effectImageList={store.serverResInfo?.effectImageList} />}

			{store.serverResInfo?.previewImageList && store.serverResInfo.previewImageList.length > 0 && <MAF_预览图列表 form={form} previewImageList={store.serverResInfo?.previewImageList} />}
		</>
	);
}
