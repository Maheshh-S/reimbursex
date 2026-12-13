"use client";

import { Button, Input, Switch } from "@reimbursex/ui";
import { ShieldCheckIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/trpc/react";

export function OrgPolicyGuardrailsCard() {
	const utils = api.useUtils();
	const policiesQuery = api.settings.getPolicies.useQuery();
	const [receiptRequiredAbove, setReceiptRequiredAbove] = useState<string>("");
	const [enforceBudgetCap, setEnforceBudgetCap] = useState(false);
	const [preventSelfApproval, setPreventSelfApproval] = useState(true);

	useEffect(() => {
		if (!policiesQuery.data) return;
		setReceiptRequiredAbove(
			policiesQuery.data.receiptRequiredAbove != null
				? String(policiesQuery.data.receiptRequiredAbove)
				: "",
		);
		setEnforceBudgetCap(policiesQuery.data.enforceBudgetCap);
		setPreventSelfApproval(policiesQuery.data.preventSelfApproval);
	}, [policiesQuery.data]);

	const updateMutation = api.settings.updatePolicies.useMutation({
		onSuccess: () => {
			void utils.settings.getPolicies.invalidate();
			toast.success("Finance policy guardrails saved");
		},
		onError: (err) => toast.error(err.message),
	});

	function handleSave(e: React.FormEvent) {
		e.preventDefault();
		const parsedThreshold = receiptRequiredAbove.trim();
		const numericThreshold =
			parsedThreshold === "" ? null : Number(parsedThreshold);
		if (
			numericThreshold !== null &&
			(Number.isNaN(numericThreshold) || numericThreshold < 0)
		) {
			toast.error("Receipt threshold must be a valid non-negative INR amount");
			return;
		}
		updateMutation.mutate({
			receiptRequiredAbove: numericThreshold,
			enforceBudgetCap,
			preventSelfApproval,
		});
	}

	return (
		<form
			className="mt-6 space-y-5 rounded-xl border bg-card p-6"
			onSubmit={handleSave}
		>
			<div className="flex items-start justify-between gap-4">
				<div>
					<div className="flex items-center gap-2">
						<ShieldCheckIcon className="size-4 text-primary" />
						<h3 className="font-semibold text-base">Finance Policy Guardrails</h3>
					</div>
					<p className="mt-1 text-muted-foreground text-xs">
						Enforced automatically across both the web workspace and Claude / Cursor
						MCP submissions.
					</p>
				</div>
				<Button
					disabled={updateMutation.isPending || policiesQuery.isLoading}
					size="sm"
					type="submit"
				>
					{updateMutation.isPending ? "Saving…" : "Save Guardrails"}
				</Button>
			</div>

			<div className="grid gap-4 sm:grid-cols-2">
				<div className="space-y-1.5 rounded-lg border p-4">
					<label className="font-medium text-sm" htmlFor="receipt-threshold-input">
						Require receipt attachment above (₹ INR)
					</label>
					<p className="text-muted-foreground text-xs">
						Leave blank to allow receipt-free submissions, or set e.g.{" "}
						<code className="font-mono">500</code>.
					</p>
					<Input
						id="receipt-threshold-input"
						inputMode="decimal"
						onChange={(e) => setReceiptRequiredAbove(e.target.value)}
						placeholder="e.g. 500"
						value={receiptRequiredAbove}
					/>
				</div>

				<div className="space-y-4 rounded-lg border p-4">
					<div className="flex items-center justify-between gap-4">
						<div>
							<p className="font-medium text-sm">Enforce Cost Center Budget Cap</p>
							<p className="text-muted-foreground text-xs">
								Block submissions that push a Cost Center over its budget.
							</p>
						</div>
						<Switch
							checked={enforceBudgetCap}
							onCheckedChange={setEnforceBudgetCap}
						/>
					</div>

					<div className="flex items-center justify-between gap-4 border-t pt-3">
						<div>
							<p className="font-medium text-sm">Prevent Self-Approval</p>
							<p className="text-muted-foreground text-xs">
								Require another admin to approve or mark paid when 2+ admins exist.
							</p>
						</div>
						<Switch
							checked={preventSelfApproval}
							onCheckedChange={setPreventSelfApproval}
						/>
					</div>
				</div>
			</div>
		</form>
	);
}
