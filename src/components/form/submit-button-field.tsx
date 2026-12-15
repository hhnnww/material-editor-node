import TouchAppRoundedIcon from "@mui/icons-material/TouchAppRounded";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import type { ReactNode } from "react";
import { useFormContext } from "#/components/form/form-context";

export function SubmitButtonField(props: { label: string; icon?: ReactNode }) {
	const form = useFormContext();

	return (
		<Grid size={12}>
			<form.Subscribe selector={(state) => state.isSubmitting}>
				{(isSubmitting) => (
					<Button
						variant="contained"
						loading={isSubmitting}
						loadingPosition="start"
						type="button"
						startIcon={props.icon ?? <TouchAppRoundedIcon fontSize="small" />}
						onClick={() => {
							void form.handleSubmit();
						}}
					>
						{props.label}
					</Button>
				)}
			</form.Subscribe>
		</Grid>
	);
}
