import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import type { ReactNode } from "react";
import { appTheme } from "./theme";

export function MuiProvider({ children }: { children: ReactNode }) {
	return (
		<ThemeProvider theme={appTheme}>
			<CssBaseline />
			{children}
		</ThemeProvider>
	);
}
