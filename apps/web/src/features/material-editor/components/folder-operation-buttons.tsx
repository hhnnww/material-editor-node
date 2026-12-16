import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import ApprovalOutlinedIcon from "@mui/icons-material/ApprovalOutlined";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import BrushOutlinedIcon from "@mui/icons-material/BrushOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import CleaningServicesOutlinedIcon from "@mui/icons-material/CleaningServicesOutlined";
import CompareArrowsOutlinedIcon from "@mui/icons-material/CompareArrowsOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import CropOutlinedIcon from "@mui/icons-material/CropOutlined";
import DeleteForeverOutlinedIcon from "@mui/icons-material/DeleteForeverOutlined";
import DeleteSweepOutlinedIcon from "@mui/icons-material/DeleteSweepOutlined";
import DriveFileMoveOutlinedIcon from "@mui/icons-material/DriveFileMoveOutlined";
import DriveFileRenameOutlineOutlinedIcon from "@mui/icons-material/DriveFileRenameOutlineOutlined";
import DriveFolderUploadOutlinedIcon from "@mui/icons-material/DriveFolderUploadOutlined";
import EditNoteOutlinedIcon from "@mui/icons-material/EditNoteOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import FolderZipOutlinedIcon from "@mui/icons-material/FolderZipOutlined";
import FormatListNumberedOutlinedIcon from "@mui/icons-material/FormatListNumberedOutlined";
import GridViewOutlinedIcon from "@mui/icons-material/GridViewOutlined";
import HideImageOutlinedIcon from "@mui/icons-material/HideImageOutlined";
import IosShareOutlinedIcon from "@mui/icons-material/IosShareOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import PermMediaOutlinedIcon from "@mui/icons-material/PermMediaOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import QrCode2OutlinedIcon from "@mui/icons-material/QrCode2Outlined";
import SlideshowOutlinedIcon from "@mui/icons-material/SlideshowOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import ViewColumnOutlinedIcon from "@mui/icons-material/ViewColumnOutlined";
import VolumeOffOutlinedIcon from "@mui/icons-material/VolumeOffOutlined";

export const MAFButtonList = [
	[
		{ name: "打开素材文件夹", icon: <FolderOpenOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "打开效果图文件夹", icon: <PhotoLibraryOutlinedIcon fontSize="small" />, confirm: false },
	],
	[
		{ name: "打开桌面上传文件夹", icon: <DriveFolderUploadOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "打开小夕素材大目录", icon: <StorefrontOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "打开泡泡素材大目录", icon: <StorefrontOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "打开饭桶设计大目录", icon: <StorefrontOutlinedIcon fontSize="small" />, confirm: false },
	],
	[
		{ name: "移动到根目录", icon: <DriveFileMoveOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "解压ZIP", icon: <FolderZipOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "删除广告文件", icon: <VolumeOffOutlinedIcon fontSize="small" />, confirm: false },
		{
			name: "文件重命名",
			icon: <DriveFileRenameOutlineOutlinedIcon fontSize="small" />,
			confirm: false,
		},
		{
			name: "移动到数字目录",
			icon: <FormatListNumberedOutlinedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[
		{ name: "子目录内容移动到根", icon: <UploadFileOutlinedIcon fontSize="small" />, confirm: false },
		{
			name: "根目录素材移动到子文件夹",
			icon: <CreateNewFolderOutlinedIcon fontSize="small" />,
			confirm: false,
		},
		{ name: "子目录重命名", icon: <DriveFileRenameOutlineOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "享设计文件夹重构", icon: <AccountTreeOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "子文件夹源文件重命名", icon: <EditNoteOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "子目录图片重命名", icon: <PermMediaOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "享设计制作预览图", icon: <GridViewOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "子目录图片横向拼接", icon: <ViewColumnOutlinedIcon fontSize="small" />, confirm: false },
	],
	[
		{ name: "AI导出图片", icon: <BrushOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "AI导出图片-插入广告", icon: <CampaignOutlinedIcon fontSize="small" />, confirm: false },
		{
			name: "EPS文件转AI文件",
			icon: <CompareArrowsOutlinedIcon fontSize="small" />,
			confirm: false,
		},
		{
			name: "删除EPS文件",
			icon: <DeleteSweepOutlinedIcon fontSize="small" />,
			confirm: false,
		},
		{
			name: "打开没有预览图的AI文件",
			icon: <HideImageOutlinedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[
		{ name: "PSD导出图片", icon: <AutoFixHighOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "PSD导出图片—插入广告", icon: <CampaignOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "PSD删除广告_导出图片", icon: <CleaningServicesOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "图片转PSD", icon: <LayersOutlinedIcon fontSize="small" />, confirm: false },
		{
			name: "打开没有预览图的PSD文件",
			icon: <HideImageOutlinedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[
		{ name: "PPT导出图片", icon: <SlideshowOutlinedIcon fontSize="small" />, confirm: false },
		{
			name: "打开没有预览图的PPT文件",
			icon: <HideImageOutlinedIcon fontSize="small" />,
			confirm: false,
		},
	],
	[
		{ name: "裁剪PNG透明边框", icon: <CropOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "遮盖图片二维码", icon: <QrCode2OutlinedIcon fontSize="small" />, confirm: false },
	],
	[{ name: "素材图水印", icon: <ApprovalOutlinedIcon fontSize="small" />, confirm: false }],
	[
		{ name: "复制到预览图", icon: <AddPhotoAlternateOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "移动到效果图", icon: <IosShareOutlinedIcon fontSize="small" />, confirm: false },
		{ name: "复制效果图", icon: <ContentCopyOutlinedIcon fontSize="small" />, confirm: false },
	],
	[
		{
			name: "删除素材文件夹内所有图片",
			icon: <DeleteForeverOutlinedIcon fontSize="small" />,
			confirm: true,
		},
		{ name: "删除预览图", icon: <DeleteForeverOutlinedIcon fontSize="small" />, confirm: true },
		{ name: "删除效果图", icon: <DeleteForeverOutlinedIcon fontSize="small" />, confirm: true },
		{
			name: "删除没有预览图的PSD文件",
			icon: <DeleteForeverOutlinedIcon fontSize="small" />,
			confirm: true,
		},
	],
];
