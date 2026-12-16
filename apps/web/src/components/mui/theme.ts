import { createTheme } from "@mui/material/styles";

const FONT_FAMILY = [
	'"Google Sans"',
	'"Google Sans Flex"',
	'"Chiron GoRound TC"',
	"-apple-system",
	"BlinkMacSystemFont",
	'"Segoe UI"',
	'"Microsoft YaHei"',
	"sans-serif",
].join(", ");

export const appTheme = createTheme({
	cssVariables: true,
	palette: {
		mode: "dark",
	},
	typography: {
		fontFamily: FONT_FAMILY,
		fontWeightLight: "normal",
		fontWeightRegular: "normal",
		fontWeightMedium: "normal",
		fontWeightBold: "bold",
		allVariants: {
			fontWeight: "normal",
		},
	},
});
