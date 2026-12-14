import {
	ArrowUpToLineIcon,
	FileRemoveIcon,
	FolderArchiveIcon,
	FolderInputIcon,
	FolderOpenIcon,
	FolderSyncIcon,
	ImageAdd02Icon,
	ImageCropIcon,
	ImageDelete02Icon,
	ImagePlayIcon,
	ImageUploadIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

const iconProps = { size: 16, strokeWidth: 1.75 };

export const MAFButtonList = [
	[
		{ name: "打开素材文件夹", icon: <HugeiconsIcon icon={FolderOpenIcon} {...iconProps} />, confirm: false },
		{ name: "打开效果图文件夹", icon: <HugeiconsIcon icon={FolderOpenIcon} {...iconProps} /> },
	],
	[
		{ name: "打开桌面上传文件夹", icon: <HugeiconsIcon icon={FolderOpenIcon} {...iconProps} />, confirm: false },
		{ name: "打开小夕素材大目录", icon: <HugeiconsIcon icon={FolderOpenIcon} {...iconProps} />, confirm: false },
		{ name: "打开泡泡素材大目录", icon: <HugeiconsIcon icon={FolderOpenIcon} {...iconProps} />, confirm: false },
		{ name: "打开饭桶设计大目录", icon: <HugeiconsIcon icon={FolderOpenIcon} {...iconProps} />, confirm: false },
	],
	[
		{ name: "移动到根目录", icon: <HugeiconsIcon icon={ArrowUpToLineIcon} {...iconProps} />, confirm: false },
		{ name: "解压ZIP", icon: <HugeiconsIcon icon={FolderArchiveIcon} {...iconProps} />, confirm: false },
		{ name: "删除广告文件", icon: <HugeiconsIcon icon={FileRemoveIcon} {...iconProps} />, confirm: false },
		{
			name: "文件重命名",
			icon: <HugeiconsIcon icon={FolderSyncIcon} {...iconProps} />,
			confirm: false,
		},
		{ name: "移动到数字目录", icon: <HugeiconsIcon icon={FolderSyncIcon} {...iconProps} />, confirm: false },
		{
			name: "删除EPS文件",
			icon: <HugeiconsIcon icon={FileRemoveIcon} {...iconProps} />,
			confirm: false,
		},
	],
	[
		{ name: "子目录内容移动到根", icon: <HugeiconsIcon icon={ArrowUpToLineIcon} {...iconProps} />, confirm: false },
		{ name: "根目录素材移动到子文件夹", icon: <HugeiconsIcon icon={FolderInputIcon} {...iconProps} />, confirm: false },
		{ name: "子目录重命名", icon: <HugeiconsIcon icon={FolderSyncIcon} {...iconProps} />, confirm: false },
		{ name: "享设计文件夹重构", icon: <HugeiconsIcon icon={FolderInputIcon} {...iconProps} />, confirm: false },
		{ name: "子文件夹源文件重命名", icon: <HugeiconsIcon icon={FolderSyncIcon} {...iconProps} />, confirm: false },
		{ name: "子目录图片重命名", icon: <HugeiconsIcon icon={ImagePlayIcon} {...iconProps} />, confirm: false },
		{ name: "享设计制作预览图", icon: <HugeiconsIcon icon={ImageAdd02Icon} {...iconProps} />, confirm: false },
		{ name: "子目录图片横向拼接", icon: <HugeiconsIcon icon={ImageAdd02Icon} {...iconProps} />, confirm: false },
	],
	[
		{ name: "AI导出图片", icon: <HugeiconsIcon icon={ImageAdd02Icon} {...iconProps} />, confirm: false },
		{ name: "AI导出图片-插入广告", icon: <HugeiconsIcon icon={ImageAdd02Icon} {...iconProps} />, confirm: false },
		{ name: "打开没有预览图的AI文件", icon: <HugeiconsIcon icon={ImageUploadIcon} {...iconProps} />, confirm: false },
		{ name: "EPS文件转AI文件", icon: <HugeiconsIcon icon={ImageUploadIcon} {...iconProps} />, confirm: false },
	],
	[
		{ name: "PSD导出图片", icon: <HugeiconsIcon icon={ImagePlayIcon} {...iconProps} />, confirm: false },
		{ name: "PSD导出图片—插入广告", icon: <HugeiconsIcon icon={ImagePlayIcon} {...iconProps} />, confirm: false },
		{ name: "PSD删除广告_导出图片", icon: <HugeiconsIcon icon={ImagePlayIcon} {...iconProps} />, confirm: false },
		{ name: "图片转PSD", icon: <HugeiconsIcon icon={ImagePlayIcon} {...iconProps} />, confirm: false },
		{ name: "打开没有预览图的PSD文件", icon: <HugeiconsIcon icon={ImagePlayIcon} {...iconProps} />, confirm: false },
	],
	[{ name: "PPT导出图片", icon: <HugeiconsIcon icon={ImagePlayIcon} {...iconProps} />, confirm: false }],
	[{ name: "裁剪PNG透明边框", icon: <HugeiconsIcon icon={ImageCropIcon} {...iconProps} />, confirm: false }],
	[{ name: "素材图水印", icon: <HugeiconsIcon icon={ImageUploadIcon} {...iconProps} />, confirm: false }],
	[
		{ name: "复制到预览图", icon: <HugeiconsIcon icon={ImageAdd02Icon} {...iconProps} />, confirm: false },
		{ name: "移动到效果图", icon: <HugeiconsIcon icon={ImageUploadIcon} {...iconProps} />, confirm: false },
		{ name: "复制效果图", icon: <HugeiconsIcon icon={ImageUploadIcon} {...iconProps} />, confirm: false },
	],
	[
		{ name: "删除素材文件夹内所有图片", icon: <HugeiconsIcon icon={ImageDelete02Icon} {...iconProps} />, confirm: true },
		{ name: "删除预览图", icon: <HugeiconsIcon icon={ImageDelete02Icon} {...iconProps} />, confirm: true },
		{ name: "删除效果图", icon: <HugeiconsIcon icon={ImageDelete02Icon} {...iconProps} />, confirm: true },
	],
];
