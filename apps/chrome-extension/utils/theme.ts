import { createTheme } from "@mui/material/styles";

export const M3 = {
	surface: "#FFFFFF",
	surfaceContainerLowest: "#FFFFFF",
	surfaceContainerLow: "#F8FAFD",
	surfaceContainer: "#F0F4F9",
	surfaceContainerHigh: "#E9EEF6",
	primary: "#6750A4",
	primaryHover: "#735EAB",
	primaryContainer: "#D3E3FD",
	onPrimaryContainer: "#041E49",
	onSurface: "#1F1F1F",
	onSurfaceVariant: "#444746",
	outlineVariant: "#E1E3E1",
	divider: "#EDF1F7",
	successContainer: "#C4EED0",
	onSuccessContainer: "#072711",
	fontFamily:
		'"Chiron GoRound TC", "Google Sans", "Roboto", "PingFang SC", "Microsoft YaHei", sans-serif',
} as const;

export const muiTheme = createTheme({
	palette: {
		primary: {
			main: M3.primary,
			dark: M3.primaryHover,
			contrastText: "#FFFFFF",
		},
	},
	typography: {
		fontFamily: M3.fontFamily,
	},
});
