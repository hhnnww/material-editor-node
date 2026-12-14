import { CancelCircleIcon, CheckmarkCircle02Icon, ImageDelete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "#/components/arc/button/button";
import { withForm } from "#/components/form/create-form";
import { orpc } from "#/lib/orpc-client";
import { useLoadRootPathMutation } from "#/features/material-editor/hooks/use-load-material-path";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { maf_制作首图_表单参数 } from "#/features/material-editor/schemas/cover-form.schema";

export const MAF_预览图列表 = withForm({
	...maf_制作首图_表单参数,
	props: {
		previewImageList: useMafStore.getState().serverResInfo?.previewImageList,
	},
	render: function Render({ form, previewImageList }) {
		const store = useMafStore();
		const loadRootPathMutation = useLoadRootPathMutation();
		const deleImageMutation = useMutation(
			orpc.material.deleteFiles.mutationOptions({
				onSuccess: async () => {
					await loadRootPathMutation.mutateAsync({
						rootPath: store.rootPath,
						shopName: store.shopName,
					});
				},
			}),
		);
		return (
			<div className="item-box items-end">
				<h2 className="col-span-12">预览图列表</h2>
				<div className="col-span-12 flex gap-2">
					<Button
						variant="secondary"
						onClick={() => {
							const currentImages = form.getFieldValue("imageList") || [];
							previewImageList?.forEach((item) => {
								const exists = currentImages.some((selected: { imagePath: string }) => selected.imagePath === item.imagePath);
								if (!exists) {
									form.pushFieldValue("imageList", item);
								}
							});
						}}
					>
						<HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} strokeWidth={1.75} />
						全选
					</Button>
					<Button
						variant="secondary"
						onClick={() => {
							form.clearFieldValues("imageList");
						}}
					>
						<HugeiconsIcon icon={CancelCircleIcon} size={16} strokeWidth={1.75} />
						清空
					</Button>
				</div>
				{previewImageList?.map((item) => {
					return (
						<form.Subscribe selector={(state) => state.values.imageList} key={item.imagePath}>
							{(child) => (
								<div className="col-span-2 flex flex-col items-start gap-2">
									<button
										type="button"
										className=""
										onClick={() => {
											if (child.findIndex((selected: { imagePath: string }) => selected.imagePath === item.imagePath) !== -1) {
												form.removeFieldValue(
													"imageList",
													child.findIndex((selected: { imagePath: string }) => selected.imagePath === item.imagePath),
												);
											} else {
												form.pushFieldValue("imageList", {
													imagePath: item.imagePath,
													height: item.height,
													imageRatio: item.imageRatio,
													width: item.width,
												});
											}
										}}
									>
										<img src={`/__local_disk_stream__/${item.thumbPath}?time=${Date.now()}`} alt={item.imagePath} className={`p-2 ${child.some((selected: { imagePath: string }) => selected.imagePath === item.imagePath) ? "bg-blue-500" : "bg-transparent"}`} />
									</button>
									<div className="">{item.materialName.toUpperCase()}</div>
									<Button
										variant="danger"
										size="sm"
										onClick={async () => {
											const index = child.findIndex((selected) => selected.imagePath === item.imagePath);
											if (index > -1) {
												form.removeFieldValue("imageList", index);
											}
											return await deleImageMutation.mutateAsync([item.materialImagePath, item.imagePath, item.thumbPath]);
										}}
									>
										<HugeiconsIcon icon={ImageDelete02Icon} size={16} strokeWidth={1.75} />
										删除图片
									</Button>
								</div>
							)}
						</form.Subscribe>
					);
				})}
			</div>
		);
	},
});
