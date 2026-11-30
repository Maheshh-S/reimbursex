"use client";

import { Input } from "@reimbursex/ui";
import type * as React from "react";

export interface IbanInputProps
	extends Omit<
		React.ComponentProps<typeof Input>,
		"onChange" | "value" | "maxLength"
	> {
	value: string;
	onChange: (value: string) => void;
}

/**
 * Input component for Indian payout details (UPI ID or Bank Account / IFSC).
 */
export function IbanInput({ value, onChange, ...props }: IbanInputProps) {
	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		onChange(e.target.value);
	};

	return (
		<Input
			{...props}
			autoComplete="off"
			maxLength={64}
			onChange={handleChange}
			placeholder="maheshh06@ybl or 50100482910421 / HDFC0001234"
			value={value}
		/>
	);
}
