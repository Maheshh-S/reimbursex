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
	const [autoApproveBelow, setAutoApproveBelow] = useState<string>("");
	const [multiLevelAbove, setMultiLevelAbove] = useState<string>("");
	const [receiptCap, setReceiptCap] = useState<string>("");
	const [travelCap, setTravelCap] = useState<string>("");
	const [foodCap, setFoodCap] = useState<string>("");
	const [enforceBudgetCap, setEnforceBudgetCap] = useState(false);
	const [preventSelfApproval, setPreventSelfApproval] = useState(true);

	useEffect(() => {
		if (!policiesQuery.data) return;
		setReceiptRequiredAbove(
			policiesQuery.data.receiptRequiredAbove != null
				? String(policiesQuery.data.receiptRequiredAbove)
				: "",
		);
		setAutoApproveBelow(
			policiesQuery.data.autoApproveBelow != null
				? String(policiesQuery.data.autoApproveBelow)
				: "",
		);
		setMultiLevelAbove(
			policiesQuery.data.multiLevelAbove != null
				? String(policiesQuery.data.multiLevelAbove)
				: "",
		);
		const caps = policiesQuery.data.categoryCaps;
		setReceiptCap(caps?.RECEIPT != null ? String(caps.RECEIPT) : "");
		setTravelCap(caps?.TRAVEL != null ? String(caps.TRAVEL) : "");
		setFoodCap(caps?.FOOD != null ? String(caps.FOOD) : "");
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

	function parseOptionalNum(raw: string): number | null {
		const trimmed = raw.trim();
		if (trimmed === "") return null;
		const num = Number(trimmed);
		return Number.isNaN(num) || num < 0 ? Number.NaN : num;
	}

	function handleSave(e: React.FormEvent) {
		e.preventDefault();
		const numericThreshold = parseOptionalNum(receiptRequiredAbove);
		const numericAutoApprove = parseOptionalNum(autoApproveBelow);
		const numericMultiLevel = parseOptionalNum(multiLevelAbove);
		const numericReceiptCap = parseOptionalNum(receiptCap);
		const numericTravelCap = parseOptionalNum(travelCap);
		const numericFoodCap = parseOptionalNum(foodCap);

		if (
			[
				numericThreshold,
				numericAutoApprove,
				numericMultiLevel,
				numericReceiptCap,
				numericTravelCap,
				numericFoodCap,
			].some((v) => v !== null && Number.isNaN(v))
		) {
			toast.error("All policy thresholds must be valid non-negative numbers");
			return;
		}
		updateMutation.mutate({
			receiptRequiredAbove: numericThreshold,
			autoApproveBelow: numericAutoApprove,
			multiLevelAbove: numericMultiLevel,
			categoryCaps: {
				RECEIPT: numericReceiptCap,
				TRAVEL: numericTravelCap,
				FOOD: numericFoodCap,
			},
			enforceBudgetCap,
			preventSelfApproval,
		});
	}

	return (
		<form
			className="mt-6 space-y-5 rounded-xl border bg-card p-6"
			data-tour="org-policy-guardrails"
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

				<div className="space-y-1.5 rounded-lg border p-4">
					<label className="font-medium text-sm" htmlFor="auto-approve-input">
						Auto-approve claims below (base currency)
					</label>
					<p className="text-muted-foreground text-xs">
						Claims at or below this total pass straight to Accepted if policy checks
						pass.
					</p>
					<Input
						id="auto-approve-input"
						inputMode="decimal"
						onChange={(e) => setAutoApproveBelow(e.target.value)}
						placeholder="e.g. 250"
						value={autoApproveBelow}
					/>
				</div>

				<div className="space-y-1.5 rounded-lg border p-4">
					<label className="font-medium text-sm" htmlFor="multi-level-input">
						Require Owner sign-off above (Multi-Level)
					</label>
					<p className="text-muted-foreground text-xs">
						Claims at or above this amount require final Owner approval.
					</p>
					<Input
						id="multi-level-input"
						inputMode="decimal"
						onChange={(e) => setMultiLevelAbove(e.target.value)}
						placeholder="e.g. 25000"
						value={multiLevelAbove}
					/>
				</div>

				<div className="space-y-3 rounded-lg border p-4">
					<p className="font-medium text-sm">Per-Category Expense Caps</p>
					<div className="grid grid-cols-3 gap-2">
						<div>
							<label className="text-muted-foreground text-xs" htmlFor="cap-receipt">
								Receipt
							</label>
							<Input
								id="cap-receipt"
								inputMode="decimal"
								onChange={(e) => setReceiptCap(e.target.value)}
								placeholder="None"
								value={receiptCap}
							/>
						</div>
						<div>
							<label className="text-muted-foreground text-xs" htmlFor="cap-travel">
								Travel
							</label>
							<Input
								id="cap-travel"
								inputMode="decimal"
								onChange={(e) => setTravelCap(e.target.value)}
								placeholder="None"
								value={travelCap}
							/>
						</div>
						<div>
							<label className="text-muted-foreground text-xs" htmlFor="cap-food">
								Food
							</label>
							<Input
								id="cap-food"
								inputMode="decimal"
								onChange={(e) => setFoodCap(e.target.value)}
								placeholder="None"
								value={foodCap}
							/>
						</div>
					</div>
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
