import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import MuiTextField from "@mui/material/TextField";
import { useFieldContext } from "#/components/form/form-context";

export function SelectField(props: { label: string; col: number; options: string[] }) {
	const field = useFieldContext<string>();
	const errorMessage = field.state.meta.errors?.filter(Boolean).map(String).join("；") || undefined;
	const value = props.options.includes(field.state.value) ? field.state.value : "";

	return (
		<Grid size={{ xs: 12, md: props.col }}>
			<MuiTextField
				fullWidth
				select
				label={props.label}
				value={value}
				onChange={(e) => {
					const next = e.target.value;
					if (next) {
						field.handleChange(next);
					}
				}}
				onBlur={field.handleBlur}
				error={Boolean(errorMessage)}
				helperText={errorMessage}
			>
				{props.options.map((item) => (
					<MenuItem key={item} value={item}>
						{item}
					</MenuItem>
				))}
			</MuiTextField>
		</Grid>
	);
}
