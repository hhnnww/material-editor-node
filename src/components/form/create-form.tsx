import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "#/components/form/form-context";
import { SelectField } from "#/components/form/select-field";
import { SubmitButtonField } from "#/components/form/submit-button-field";
import { TextField } from "#/components/form/text-field";

export const { useAppForm, withForm } = createFormHook({
	fieldComponents: {
		TextField,
		SelectField,
	},
	formComponents: {
		SubmitButtonField,
	},
	fieldContext,
	formContext,
});
