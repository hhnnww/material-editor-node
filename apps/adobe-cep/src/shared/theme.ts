import { createTheme } from "@mui/material/styles";
import type { HostThemeInfo } from "../cep/types";

const FONT_FAMILY = ["-apple-system", "BlinkMacSystemFont", '"Segoe UI"', '"Microsoft YaHei"', "sans-serif"].join(", ");

export function createCepTheme(hostTheme: HostThemeInfo) {
	const isDark = hostTheme.mode === "dark";
	return createTheme({
		palette: {
			mode: hostTheme.mode,
			primary: {
				main: isDark ? "#64B5F6" : "#1976D2",
			},
			background: {
				default: hostTheme.backgroundColor,
				paper: isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.04)",
			},
		},
		shape: {
			borderRadius: 6,
		},
		typography: {
			fontFamily: FONT_FAMILY,
			fontSize: 12,
			fontWeightLight: "normal",
			fontWeightRegular: "normal",
			fontWeightMedium: "normal",
			fontWeightBold: "bold",
			allVariants: {
				fontWeight: "normal",
			},
		},
		components: {
			MuiButton: {
				styleOverrides: {
					root: {
						textTransform: "none",
						fontWeight: "normal",
					},
				},
			},
		},
	});
}
