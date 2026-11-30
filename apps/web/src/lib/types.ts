import type { Dialog as DialogPrimitive } from "@base-ui/react";
import type { Expense } from "@reimbursex/db";

export type ClientExpense = Omit<Expense, "amount"> & {
	amount: number;
};

export interface WithHandle<P = unknown> {
	handle: ReturnType<typeof DialogPrimitive.createHandle<P>>;
}
