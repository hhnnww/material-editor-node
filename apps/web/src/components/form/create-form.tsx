import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "#/components/form/form-context";
import { NumberField } from "#/components/form/number-field";
import { SelectField } from "#/components/form/select-field";
import { SubmitButtonField } from "#/components/form/submit-button-field";
import { TextField } from "#/components/form/text-field";

export const { useAppForm, withForm } = createFormHook({
	fieldComponents: {
		TextField,
		NumberField,
		SelectField,
	},
	formComponents: {
		SubmitButtonField,
	},
	fieldContext,
	formContext,
});
