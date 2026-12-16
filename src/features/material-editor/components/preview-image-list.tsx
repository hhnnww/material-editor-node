import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import HighlightOffOutlinedIcon from "@mui/icons-material/HighlightOffOutlined";
import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useMutation } from "@tanstack/react-query";
import { withForm } from "#/components/form/create-form";
import { useLoadRootPathMutation } from "#/features/material-editor/hooks/use-load-material-path";
import { maf_制作首图_表单参数 } from "#/features/material-editor/schemas/cover-form.schema";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";
import { orpc } from "#/lib/orpc-client";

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
			<Paper sx={{ p: 3 }}>
				<Grid container spacing={2.5} sx={{ alignItems: "flex-end" }}>
					<Grid size={12}>
						<Typography variant="h6">预览图列表</Typography>
					</Grid>

					<Grid size={12}>
						<ButtonGroup variant="outlined" aria-label="预览图列表操作">
							<Button
								startIcon={<CheckCircleOutlineOutlinedIcon fontSize="small" />}
								onClick={() => {
									const currentImages = form.getFieldValue("imageList") || [];
									previewImageList?.forEach((item) => {
										const exists = currentImages.some(
											(selected: { imagePath: string }) => selected.imagePath === item.imagePath,
										);
										if (!exists) {
											form.pushFieldValue("imageList", item);
										}
									});
								}}
							>
								全选
							</Button>
							<Button
								startIcon={<HighlightOffOutlinedIcon fontSize="small" />}
								onClick={() => {
									form.clearFieldValues("imageList");
								}}
							>
								清空
							</Button>
						</ButtonGroup>
					</Grid>

					{previewImageList?.map((item) => (
						<form.Subscribe selector={(state) => state.values.imageList} key={item.imagePath}>
							{(child) => {
								const selectedIndex = child.findIndex(
									(selected: { imagePath: string }) => selected.imagePath === item.imagePath,
								);
								const isSelected = selectedIndex !== -1;

								return (
									<Grid size={{ xs: 6, sm: 4, md: 2 }}>
										<Card
											sx={
												isSelected
													? { outline: "2px solid", outlineColor: "primary.main", outlineOffset: "4px" }
													: undefined
											}
										>
											<CardActionArea
												onClick={() => {
													if (isSelected) {
														form.removeFieldValue("imageList", selectedIndex);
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
												<CardMedia
													component="img"
													image={`/__local_disk_stream__/${item.thumbPath}?time=${Date.now()}`}
													alt={item.imagePath}
												/>
												<CardContent>
													<Typography variant="caption" noWrap component="div">
														{item.materialName.toUpperCase()}
													</Typography>
												</CardContent>
											</CardActionArea>
											<CardActions>
												<Button
													variant="text"
													color="error"
													size="small"
													loading={deleImageMutation.isPending && deleImageMutation.variables?.includes(item.imagePath)}
													loadingPosition="start"
													startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
													onClick={async () => {
														if (selectedIndex > -1) {
															form.removeFieldValue("imageList", selectedIndex);
														}
														return await deleImageMutation.mutateAsync([
															item.materialImagePath,
															item.imagePath,
															item.thumbPath,
														]);
													}}
												>
													删除图片
												</Button>
											</CardActions>
										</Card>
									</Grid>
								);
							}}
						</form.Subscribe>
					))}
				</Grid>
			</Paper>
		);
	},
});
