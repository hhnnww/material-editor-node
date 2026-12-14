import { Tap01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";
import { Button } from "#/components/arc/button/button";
import { useFormContext } from "#/components/form/form-context";

export function SubmitButtonField(props: { label: string; icon?: ReactNode }) {
	const form = useFormContext();

	return (
		<div className="col-span-12">
			<form.Subscribe selector={(state) => state.isSubmitting}>
				{(isSubmitting) => (
					<Button
						variant="primary"
						loading={isSubmitting}
						type="submit"
						onClick={async () => {
							await form.handleSubmit();
						}}
					>
						{props?.icon ? props.icon : <HugeiconsIcon icon={Tap01Icon} size={16} strokeWidth={1.75} />}
						{props.label}
					</Button>
				)}
			</form.Subscribe>
		</div>
	);
}
