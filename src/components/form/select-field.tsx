import { Select } from "#/components/arc/select/select";
import { useFieldContext } from "#/components/form/form-context";

export function SelectField(props: { label: string; col: number; options: string[] }) {
	const field = useFieldContext<string>();
	return (
		<div className={`col-span-${props.col}`}>
			<Select
				label={props.label}
				placeholder={props.label}
				value={field.state.value}
				onValueChange={(e) => {
					if (e) {
						field.handleChange(e);
					}
				}}
				options={props.options.map((item) => ({ value: item, label: item }))}
			/>
		</div>
	);
}
