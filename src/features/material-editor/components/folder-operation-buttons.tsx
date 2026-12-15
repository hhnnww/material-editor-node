import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import AddPhotoAlternateRoundedIcon from "@mui/icons-material/AddPhotoAlternateRounded";
import ApprovalRoundedIcon from "@mui/icons-material/ApprovalRounded";
import AutoFixHighRoundedIcon from "@mui/icons-material/AutoFixHighRounded";
import BrushRoundedIcon from "@mui/icons-material/BrushRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import CleaningServicesRoundedIcon from "@mui/icons-material/CleaningServicesRounded";
import CompareArrowsRoundedIcon from "@mui/icons-material/CompareArrowsRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import CreateNewFolderRoundedIcon from "@mui/icons-material/CreateNewFolderRounded";
import CropRoundedIcon from "@mui/icons-material/CropRounded";
import DeleteForeverRoundedIcon from "@mui/icons-material/DeleteForeverRounded";
import DeleteSweepRoundedIcon from "@mui/icons-material/DeleteSweepRounded";
import DriveFileMoveRoundedIcon from "@mui/icons-material/DriveFileMoveRounded";
import DriveFileRenameOutlineRoundedIcon from "@mui/icons-material/DriveFileRenameOutlineRounded";
import DriveFolderUploadRoundedIcon from "@mui/icons-material/DriveFolderUploadRounded";
import EditNoteRoundedIcon from "@mui/icons-material/EditNoteRounded";
import FolderOpenRoundedIcon from "@mui/icons-material/FolderOpenRounded";
import FolderZipRoundedIcon from "@mui/icons-material/FolderZipRounded";
import FormatListNumberedRoundedIcon from "@mui/icons-material/FormatListNumberedRounded";
import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import HideImageRoundedIcon from "@mui/icons-material/HideImageRounded";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import PermMediaRoundedIcon from "@mui/icons-material/PermMediaRounded";
import PhotoLibraryRoundedIcon from "@mui/icons-material/PhotoLibraryRounded";
import SlideshowRoundedIcon from "@mui/icons-material/SlideshowRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import ViewColumnRoundedIcon from "@mui/icons-material/ViewColumnRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";

export const MAFButtonList = [
	[
		{ name: "打开素材文件夹", icon: <FolderOpenRoundedIcon fontSize="small" />, confirm: false },
		{ name: "打开效果图文件夹", icon: <PhotoLibraryRoundedIcon fontSize="small" />, confirm: false },
	],
	[
		{ name: "打开桌面上传文件夹", icon: <DriveFolderUploadRoundedIcon fontSize="small" />, confirm: false },
		{ name: "打开小夕素材大目录", icon: <StorefrontRoundedIcon fontSize="small" />, confirm: false },
		{ name: "打开泡泡素材大目录", icon: <StorefrontRoundedIcon fontSize="small" />, confirm: false },
		{ name: "打开饭桶设计大目录", icon: <StorefrontRoundedIcon fontSize="small" />, confirm: false },
	],
	[
		{ name: "移动到根目录", icon: <DriveFileMoveRoundedIcon fontSize="small" />, confirm: false },
		{ name: "解压ZIP", icon: <FolderZipRoundedIcon fontSize="small" />, confirm: false },
		{ name: "删除广告文件", icon: <VolumeOffRoundedIcon fontSize="small" />, confirm: false },
		{
			name: "文件重命名",
			icon: <DriveFileRenameOutlineRoundedIcon fontSize="small" />,
			confirm: false,
		},
		{
			name: "移动到数字目录",
			icon: <FormatListNumberedRoundedIcon fontSize="small" />,
			confirm: false,
		},
		{
			name: "删除EPS文件",
			icon: <DeleteSweepRoundedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[
		{ name: "子目录内容移动到根", icon: <UploadFileRoundedIcon fontSize="small" />, confirm: false },
		{
			name: "根目录素材移动到子文件夹",
			icon: <CreateNewFolderRoundedIcon fontSize="small" />,
			confirm: false,
		},
		{ name: "子目录重命名", icon: <DriveFileRenameOutlineRoundedIcon fontSize="small" />, confirm: false },
		{ name: "享设计文件夹重构", icon: <AccountTreeRoundedIcon fontSize="small" />, confirm: false },
		{ name: "子文件夹源文件重命名", icon: <EditNoteRoundedIcon fontSize="small" />, confirm: false },
		{ name: "子目录图片重命名", icon: <PermMediaRoundedIcon fontSize="small" />, confirm: false },
		{ name: "享设计制作预览图", icon: <GridViewRoundedIcon fontSize="small" />, confirm: false },
		{ name: "子目录图片横向拼接", icon: <ViewColumnRoundedIcon fontSize="small" />, confirm: false },
	],
	[
		{ name: "AI导出图片", icon: <BrushRoundedIcon fontSize="small" />, confirm: false },
		{ name: "AI导出图片-插入广告", icon: <CampaignRoundedIcon fontSize="small" />, confirm: false },
		{
			name: "打开没有预览图的AI文件",
			icon: <HideImageRoundedIcon fontSize="small" />,
			confirm: false,
		},
		{
			name: "EPS文件转AI文件",
			icon: <CompareArrowsRoundedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[
		{ name: "PSD导出图片", icon: <AutoFixHighRoundedIcon fontSize="small" />, confirm: false },
		{ name: "PSD导出图片—插入广告", icon: <CampaignRoundedIcon fontSize="small" />, confirm: false },
		{ name: "PSD删除广告_导出图片", icon: <CleaningServicesRoundedIcon fontSize="small" />, confirm: false },
		{ name: "图片转PSD", icon: <LayersRoundedIcon fontSize="small" />, confirm: false },
		{
			name: "打开没有预览图的PSD文件",
			icon: <HideImageRoundedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[
		{ name: "PPT导出图片", icon: <SlideshowRoundedIcon fontSize="small" />, confirm: false },
		{
			name: "打开没有预览图的PPT文件",
			icon: <HideImageRoundedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[{ name: "裁剪PNG透明边框", icon: <CropRoundedIcon fontSize="small" />, confirm: false }],
	[{ name: "素材图水印", icon: <ApprovalRoundedIcon fontSize="small" />, confirm: false }],
	[
		{ name: "复制到预览图", icon: <AddPhotoAlternateRoundedIcon fontSize="small" />, confirm: false },
		{ name: "移动到效果图", icon: <IosShareRoundedIcon fontSize="small" />, confirm: false },
		{ name: "复制效果图", icon: <ContentCopyRoundedIcon fontSize="small" />, confirm: false },
	],
	[
		{
			name: "删除素材文件夹内所有图片",
			icon: <DeleteForeverRoundedIcon fontSize="small" />,
			confirm: true,
		},
		{ name: "删除预览图", icon: <DeleteForeverRoundedIcon fontSize="small" />, confirm: true },
		{ name: "删除效果图", icon: <DeleteForeverRoundedIcon fontSize="small" />, confirm: true },
	],
];
