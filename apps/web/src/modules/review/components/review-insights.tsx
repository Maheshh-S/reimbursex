"use client";

import { Badge, Button, Input } from "@reimbursex/ui";
import {
	AlertTriangleIcon,
	CheckCircle2Icon,
	ReceiptIcon,
	ShieldAlertIcon,
	WalletIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/trpc/react";

function formatInr(amount: number): string {
	return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function ReviewInsights({ reportId }: { reportId: string }) {
	const utils = api.useUtils();
	const { data: review } = api.report.review.useQuery({ id: reportId });
	const { data: insights } = api.report.insights.useQuery({ id: reportId });
	const [utr, setUtr] = useState("");

	useEffect(() => {
		if (insights?.payoutReference !== undefined) {
			setUtr(insights.payoutReference ?? "");
		}
	}, [insights?.payoutReference]);

	const { mutate: saveUtr, isPending: savingUtr } =
		api.report.setPayoutReference.useMutation({
			onSuccess: () => {
				toast.success("Settlement reference saved");
				void utils.report.insights.invalidate({ id: reportId });
			},
			onError: () => {
				toast.error("Failed to save settlement reference");
			},
		});

	if (!insights) return null;

	const showUtr =
		review?.report.status === "ACCEPTED" || review?.report.status === "PAID";
	const hasAlerts =
		insights.duplicates.length > 0 ||
		insights.gstins.length > 0 ||
		insights.budget?.budgetLimit !== null ||
		showUtr;

	if (!hasAlerts) return null;

	const budget = insights.budget;
	const pct = Math.min(budget?.utilizationPct ?? 0, 100);
	const barColor = budget?.overBudget
		? "bg-red-500"
		: (budget?.utilizationPct ?? 0) >= 80
			? "bg-amber-500"
			: "bg-emerald-500";

	return (
		<section className="mt-8 space-y-3 rounded-lg border bg-muted/20 p-4">
			<div className="flex items-center justify-between">
				<h3 className="font-semibold text-sm">Finance &amp; Compliance Checks</h3>
				{insights.duplicates.length === 0 ? (
					<Badge className="gap-1" variant="secondary">
						<CheckCircle2Icon className="size-3 text-emerald-600" />
						No duplicates detected
					</Badge>
				) : (
					<Badge className="gap-1" variant="destructive">
						<AlertTriangleIcon className="size-3" />
						{insights.duplicates.length} potential duplicate
						{insights.duplicates.length > 1 ? "s" : ""}
					</Badge>
				)}
			</div>

			{budget && budget.budgetLimit !== null && (
				<div className="space-y-1.5 rounded-md border bg-background p-3">
					<div className="flex items-center justify-between text-xs">
						<span className="flex items-center gap-1.5 font-medium">
							<WalletIcon className="size-3.5 text-muted-foreground" />
							{budget.tag} — {budget.title} Budget
						</span>
						<span
							className={
								budget.overBudget
									? "font-semibold text-red-600"
									: "text-muted-foreground"
							}
						>
							{formatInr(budget.currentSpend)} / {formatInr(budget.budgetLimit)} (
							{budget.utilizationPct ?? 0}%)
						</span>
					</div>
					<div className="h-2 w-full overflow-hidden rounded-full bg-muted">
						<div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
					</div>
				</div>
			)}

			{insights.duplicates.length > 0 && (
				<div className="space-y-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
					<p className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
						<ShieldAlertIcon className="size-3.5" />
						Potential Duplicate Claims Detected
					</p>
					<ul className="space-y-1 pl-5 text-muted-foreground">
						{insights.duplicates.map((d) => (
							<li className="list-disc" key={d.reportId}>
								<strong>#{d.tag}</strong> ({d.title}) — {d.reason}
							</li>
						))}
					</ul>
				</div>
			)}

			{insights.gstins.length > 0 && (
				<div className="flex flex-wrap items-center gap-2 text-xs">
					<span className="flex items-center gap-1 text-muted-foreground">
						<ReceiptIcon className="size-3.5" />
						GSTIN:
					</span>
					{insights.gstins.map((g) => (
						<Badge key={g.gstin} variant={g.valid ? "secondary" : "destructive"}>
							{g.gstin} • {g.valid ? "Valid checksum" : "Invalid checksum"}
						</Badge>
					))}
				</div>
			)}

			{showUtr && (
				<div className="flex flex-col gap-2 rounded-md border bg-background p-3 sm:flex-row sm:items-center">
					<div className="min-w-0 flex-1">
						<p className="font-medium text-xs">Settlement UTR / Payout Reference</p>
						<p className="text-[11px] text-muted-foreground">
							Record UPI UTR, IMPS reference, or Razorpay payout ID.
						</p>
					</div>
					<div className="flex items-center gap-2">
						<Input
							className="h-8 w-52 text-xs"
							onChange={(e) => setUtr(e.target.value)}
							placeholder="e.g. UTR431209871234"
							value={utr}
						/>
						<Button
							disabled={savingUtr}
							onClick={() =>
								saveUtr({ id: reportId, payoutReference: utr.trim() || null })
							}
							size="sm"
							type="button"
							variant="outline"
						>
							{savingUtr ? "Saving..." : "Save UTR"}
						</Button>
					</div>
				</div>
			)}
		</section>
	);
}
