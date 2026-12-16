import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import KeyboardArrowDownOutlinedIcon from "@mui/icons-material/KeyboardArrowDownOutlined";
import KeyboardArrowUpOutlinedIcon from "@mui/icons-material/KeyboardArrowUpOutlined";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import OutlinedInput from "@mui/material/OutlinedInput";
import type { FocusEventHandler, ReactNode } from "react";
import { useId } from "react";

export interface MuiNumberFieldProps extends Omit<BaseNumberField.Root.Props, "render" | "onBlur"> {
	label?: ReactNode;
	size?: "small" | "medium";
	error?: boolean;
	helperText?: ReactNode;
	fullWidth?: boolean;
	placeholder?: string;
	onBlur?: FocusEventHandler<HTMLInputElement>;
}

/**
 * 基于 Base UI NumberField 与 Material UI OutlinedInput 组合的数字输入框组件
 */
export function MuiNumberField({
	id: idProp,
	label,
	error,
	helperText,
	size = "medium",
	fullWidth = true,
	placeholder,
	onBlur,
	...other
}: MuiNumberFieldProps) {
	const generatedId = useId();
	const id = idProp ?? generatedId;

	return (
		<BaseNumberField.Root
			{...other}
			render={(props, state) => (
				<FormControl
					size={size}
					fullWidth={fullWidth}
					ref={props.ref}
					disabled={state.disabled}
					required={state.required}
					error={error}
					variant="outlined"
				>
					{props.children}
				</FormControl>
			)}
		>
			<BaseNumberField.ScrubArea render={<span />} />
			{label && <InputLabel htmlFor={id}>{label}</InputLabel>}
			<BaseNumberField.Input
				id={id}
				render={(props, state) => (
					<OutlinedInput
						label={label}
						inputRef={props.ref}
						value={state.inputValue}
						placeholder={placeholder}
						onChange={props.onChange}
						onKeyUp={props.onKeyUp}
						onKeyDown={props.onKeyDown}
						onFocus={props.onFocus}
						slotProps={{
							input: {
								...props,
								autoComplete: "off",
								onBlur: (e) => {
									props.onBlur?.(e);
									onBlur?.(e);
								},
							},
						}}
						endAdornment={
							<InputAdornment
								position="end"
								sx={{
									flexDirection: "column",
									maxHeight: "unset",
									alignSelf: "stretch",
									borderLeft: "1px solid",
									borderColor: "divider",
									ml: 0,
									"& button": {
										py: 0,
										flex: 1,
										borderRadius: 0.5,
									},
								}}
							>
								<BaseNumberField.Increment render={<IconButton size={size} aria-label="增加" />}>
									<KeyboardArrowUpOutlinedIcon fontSize={size} sx={{ transform: "translateY(2px)" }} />
								</BaseNumberField.Increment>
								<BaseNumberField.Decrement render={<IconButton size={size} aria-label="减少" />}>
									<KeyboardArrowDownOutlinedIcon fontSize={size} sx={{ transform: "translateY(-2px)" }} />
								</BaseNumberField.Decrement>
							</InputAdornment>
						}
						sx={{ pr: 0 }}
					/>
				)}
			/>
			{helperText && <FormHelperText>{helperText}</FormHelperText>}
		</BaseNumberField.Root>
	);
}
