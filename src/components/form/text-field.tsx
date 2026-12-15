import Grid from "@mui/material/Grid";
import MuiTextField from "@mui/material/TextField";
import type { InputHTMLAttributes } from "react";
import { useFieldContext } from "#/components/form/form-context";

export function TextField(
	props: {
		label: string;
		col: number;
	} & Omit<InputHTMLAttributes<HTMLInputElement>, "color" | "size">,
) {
	const { label, col, type, placeholder, disabled, readOnly, required, min, max, step, name, id } = props;
	const field = useFieldContext<string | number>();
	const errorMessage = field.state.meta.errors?.filter(Boolean).map(String).join("；") || undefined;

	return (
		<Grid size={{ xs: 12, md: col }}>
			<MuiTextField
				fullWidth
				id={id}
				name={name ?? field.name}
				label={label}
				type={type}
				placeholder={placeholder}
				disabled={disabled}
				required={required}
				value={type === "number" ? Number(field.state.value ?? 0) : (field.state.value ?? "")}
				onChange={(e) => {
					field.handleChange(type === "number" ? Number(e.target.value) : e.target.value);
				}}
				onBlur={field.handleBlur}
				autoComplete="off"
				error={Boolean(errorMessage)}
				helperText={errorMessage}
				slotProps={{
					htmlInput: {
						min,
						max,
						step,
						readOnly,
					},
				}}
			/>
		</Grid>
	);
}
