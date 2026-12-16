import Alert, { type AlertColor } from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Snackbar from "@mui/material/Snackbar";
import { createContext, type ReactNode, type SyntheticEvent, useCallback, useContext, useState } from "react";

export interface ToastInput {
	severity?: AlertColor;
	title: string;
	description?: string;
	duration?: number;
}

interface ToastState extends ToastInput {
	id: number;
	open: boolean;
}

interface ToastContextValue {
	toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
	const [current, setCurrent] = useState<ToastState | null>(null);

	const toast = useCallback((input: ToastInput) => {
		setCurrent({
			...input,
			id: Date.now(),
			open: true,
		});
	}, []);

	const handleClose = (_event?: SyntheticEvent | Event | null, reason?: string) => {
		if (reason === "clickaway") return;
		setCurrent((prev) => (prev ? { ...prev, open: false } : null));
	};

	return (
		<ToastContext.Provider value={{ toast }}>
			{children}
			<Snackbar
				key={current?.id}
				open={Boolean(current?.open)}
				autoHideDuration={current?.duration ?? 3500}
				onClose={handleClose}
				anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
			>
				<Alert onClose={handleClose} severity={current?.severity ?? "info"}>
					{current?.description ? (
						<>
							<AlertTitle>{current.title}</AlertTitle>
							{current.description}
						</>
					) : (
						current?.title
					)}
				</Alert>
			</Snackbar>
		</ToastContext.Provider>
	);
}

export function useToast() {
	const ctx = useContext(ToastContext);
	if (!ctx) {
		throw new Error("useToast must be used within ToastProvider");
	}
	return ctx;
}
