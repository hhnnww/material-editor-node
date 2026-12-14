import { Input } from "#/components/arc/input/input";
import { useFieldContext } from "#/components/form/form-context";

export function TextField(
	props: {
		label: string;
		col: number;
	} & React.InputHTMLAttributes<HTMLInputElement>,
) {
	const { label, col, ...inputProps } = props;
	const field = useFieldContext<string | number>();
	const errorMessage = field.state.meta.errors?.filter(Boolean).map(String).join("；") || undefined;

	return (
		<div className={`col-span-${col}`}>
			<Input
				{...inputProps}
				label={label}
				value={props?.type === "number" ? Number(field.state.value) : field.state.value}
				onChange={(e) => {
					field.handleChange(props?.type === "number" ? Number(e.target.value) : e.target.value);
				}}
				onBlur={field.handleBlur}
				autoComplete="off"
				error={errorMessage}
			/>
		</div>
	);
}
