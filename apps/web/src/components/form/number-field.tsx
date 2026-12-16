import Grid from "@mui/material/Grid";
import type { ReactNode } from "react";
import { useFieldContext } from "#/components/form/form-context";
import { MuiNumberField } from "#/components/mui/number-field";

export interface FormNumberFieldProps {
	label: string;
	col: number;
	min?: number;
	max?: number;
	step?: number;
	smallStep?: number;
	largeStep?: number;
	disabled?: boolean;
	readOnly?: boolean;
	required?: boolean;
	placeholder?: string;
	helperText?: ReactNode;
	size?: "small" | "medium";
	id?: string;
	name?: string;
}

export function NumberField(props: FormNumberFieldProps) {
	const {
		label,
		col,
		min,
		max,
		step,
		smallStep,
		largeStep,
		disabled,
		readOnly,
		required,
		placeholder,
		helperText,
		size,
		id,
		name,
	} = props;

	const field = useFieldContext<number>();
	const errorMessage = field.state.meta.errors?.filter(Boolean).map(String).join("；") || undefined;

	return (
		<Grid size={{ xs: 12, md: col }}>
			<MuiNumberField
				id={id}
				name={name ?? field.name}
				label={label}
				min={min}
				max={max}
				step={step}
				smallStep={smallStep}
				largeStep={largeStep}
				disabled={disabled}
				readOnly={readOnly}
				required={required}
				placeholder={placeholder}
				size={size}
				value={field.state.value ?? null}
				onValueChange={(value) => {
					field.handleChange(value ?? min ?? 0);
				}}
				onBlur={field.handleBlur}
				error={Boolean(errorMessage)}
				helperText={errorMessage ?? helperText}
			/>
		</Grid>
	);
}
