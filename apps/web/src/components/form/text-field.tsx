import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MuiTextField from "@mui/material/TextField";
import type { InputHTMLAttributes } from "react";
import { useFieldContext } from "#/components/form/form-context";

function stripLeadingPrefix(value: string, prefix: string): string {
	let result = value;
	while (prefix && result.startsWith(prefix)) {
		result = result.slice(prefix.length);
	}
	return result;
}

export function TextField(
	props: {
		label: string;
		col: number;
		prefix?: string;
	} & Omit<InputHTMLAttributes<HTMLInputElement>, "color" | "size" | "prefix">,
) {
	const { label, col, prefix, type, placeholder, disabled, readOnly, required, min, max, step, name, id } = props;
	const field = useFieldContext<string | number>();
	const errorMessage = field.state.meta.errors?.filter(Boolean).map(String).join("；") || undefined;

	const rawValue = field.state.value ?? "";
	const displayValue =
		type === "number"
			? Number(field.state.value ?? 0)
			: prefix
				? stripLeadingPrefix(String(rawValue), prefix)
				: rawValue;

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
				value={displayValue}
				onChange={(e) => {
					if (type === "number") {
						field.handleChange(Number(e.target.value));
					} else if (prefix) {
						field.handleChange(`${prefix}${stripLeadingPrefix(e.target.value, prefix)}`);
					} else {
						field.handleChange(e.target.value);
					}
				}}
				onBlur={field.handleBlur}
				autoComplete="off"
				error={Boolean(errorMessage)}
				helperText={errorMessage}
				slotProps={{
					input: prefix
						? {
								startAdornment: <InputAdornment position="start">{prefix}</InputAdornment>,
							}
						: undefined,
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
