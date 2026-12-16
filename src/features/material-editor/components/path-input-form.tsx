import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import KeyboardArrowDownOutlinedIcon from "@mui/icons-material/KeyboardArrowDownOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { Fragment, useState } from "react";
import { withForm } from "#/components/form/create-form";
import { setting } from "#/config";
import { MAF_上下文件夹 } from "#/features/material-editor/components/folder-navigator";
import { useLoadRootPathMutation } from "#/features/material-editor/hooks/use-load-material-path";
import { maf_路径输入表单参数 } from "#/features/material-editor/schemas/path-input.schema";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { getLocalStorage } from "#/features/material-editor/store/recent-paths.storage";

export const MAF_路径输入子表单 = withForm({
	...maf_路径输入表单参数,
	render: function Render({ form }) {
		const store = useMafStore();
		const rootPathList = getLocalStorage();
		const mutation = useLoadRootPathMutation();
		const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);

		const setPath = async (newPath: string) => {
			form.setFieldValue("rootPath", newPath);
			await mutation.mutateAsync({
				rootPath: newPath,
				shopName: useMafStore.getState().shopName,
			});
		};

		const hasRecentPaths = Boolean(rootPathList?.some((item) => item.rootPath.length > 0));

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
					<Grid container spacing={2} sx={{ alignItems: "center" }}>
						<Grid size={12}>
							<Typography variant="h6">路径输入</Typography>
						</Grid>

						<form.AppField name="shopName">
							{(field) => <field.SelectField label="店铺名" col={2} options={setting.shopList} />}
						</form.AppField>

						<form.AppField name="rootPath">{(field) => <field.TextField label="路径" col={8} />}</form.AppField>

						<Grid size={{ xs: 12, md: 2 }}>
							<Button
								fullWidth
								variant="outlined"
								startIcon={<HistoryOutlinedIcon />}
								endIcon={<KeyboardArrowDownOutlinedIcon />}
								onClick={(e) => setMenuAnchorEl(e.currentTarget)}
							>
								最近路径
							</Button>
							<Menu anchorEl={menuAnchorEl} open={Boolean(menuAnchorEl)} onClose={() => setMenuAnchorEl(null)}>
								{!hasRecentPaths ? (
									<MenuItem disabled>暂无历史路径</MenuItem>
								) : (
									rootPathList?.map((item, groupIndex) => (
										<Fragment key={item.shopName}>
											{groupIndex > 0 && <Divider />}
											<ListSubheader>{item.shopName}</ListSubheader>
											{item.rootPath.map((path) => (
												<MenuItem
													key={`${item.shopName}-${path}`}
													onClick={() => {
														setMenuAnchorEl(null);
														form.setFieldValue("rootPath", path);
														form.setFieldValue("shopName", item.shopName);
														void mutation.mutateAsync({
															rootPath: path,
															shopName: item.shopName,
														});
													}}
												>
													{path}
												</MenuItem>
											))}
										</Fragment>
									))
								)}
							</Menu>
						</Grid>

						<form.AppForm>
							<form.SubmitButtonField label="加载文件夹" />
						</form.AppForm>

						{store.serverResInfo && (
							<Grid size={12}>
								<MAF_上下文件夹 handPath={setPath} />
							</Grid>
						)}
					</Grid>
				</Box>
			</Paper>
		);
	},
});
