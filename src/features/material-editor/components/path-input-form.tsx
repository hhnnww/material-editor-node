import { DropdownMenu, type DropdownItem } from "#/components/arc/dropdown-menu/dropdown-menu";
import { FormField } from "#/components/arc/form-field/form-field";
import { withForm } from "#/components/form/create-form";
import { setting } from "#/config";
import { useLoadRootPathMutation } from "#/features/material-editor/hooks/use-load-material-path";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { getLocalStorage } from "#/features/material-editor/store/recent-paths.storage";
import { MAF_上下文件夹 } from "#/features/material-editor/components/folder-navigator";
import { maf_路径输入表单参数 } from "#/features/material-editor/schemas/path-input.schema";

export const MAF_路径输入子表单 = withForm({
	...maf_路径输入表单参数,
	render: function Render({ form }) {
		const store = useMafStore();
		const rootPathList = getLocalStorage();
		const mutation = useLoadRootPathMutation();

		const setPath = async (newPath: string) => {
			form.setFieldValue("rootPath", newPath);
			await mutation.mutateAsync({
				rootPath: newPath,
				shopName: useMafStore.getState().shopName,
			});
		};

		const recentMenuItems: DropdownItem[] = [];
		rootPathList?.forEach((item, groupIndex) => {
			item.rootPath.forEach((path, pathIndex) => {
				recentMenuItems.push({
					label: `[${item.shopName}] ${path}`,
					separatorBefore: groupIndex > 0 && pathIndex === 0,
					onSelect: async () => {
						form.setFieldValue("rootPath", path);
						form.setFieldValue("shopName", item.shopName);
						await mutation.mutateAsync({
							rootPath: path,
							shopName: item.shopName,
						});
					},
				});
			});
		});

		return (
			<form
				className="item-box"
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					form.handleSubmit();
				}}
			>
				<h2 className="col-span-12">路径输入</h2>

				<form.AppField name="shopName">{(field) => <field.SelectField label="店铺名" col={2} options={setting.shopList} />}</form.AppField>

				<form.AppField name="rootPath">{(field) => <field.TextField label="路径" col={8} />}</form.AppField>

				<div className="col-span-2">
					<FormField label="选择最近菜单">
						<DropdownMenu
							label="最近使用的路径"
							items={
								recentMenuItems.length > 0
									? recentMenuItems
									: [{ label: "暂无历史路径", disabled: true }]
							}
						/>
					</FormField>
				</div>

				<form.AppForm>
					<form.SubmitButtonField label="加载文件夹" />
				</form.AppForm>

				{store.serverResInfo && (
					<div className="col-span-12">
						<MAF_上下文件夹 handPath={setPath} />
					</div>
				)}
			</form>
		);
	},
});
