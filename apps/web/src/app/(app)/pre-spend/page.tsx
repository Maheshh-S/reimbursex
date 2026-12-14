"use client";

import { Badge, Button } from "@reimbursex/ui";
import { ArrowRightIcon, CheckIcon, PlusIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CurrencyAmount } from "@/components/currency-amount";
import { api } from "@/trpc/react";

export default function PreSpendPage() {
	const router = useRouter();
	const utils = api.useUtils();
	const { data: requests = [], isLoading } = api.preSpend.list.useQuery();
	const { data: costUnitsData } = api.costUnit.list.useQuery({});
	const costUnits = costUnitsData?.costUnits ?? [];

	const [title, setTitle] = useState("");
	const [purpose, setPurpose] = useState("");
	const [estimatedAmount, setEstimatedAmount] = useState("");
	const [currency, setCurrency] = useState("INR");
	const [costCenterId, setCostCenterId] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>("ALL");

	const filteredRequests =
		statusFilter === "ALL"
			? requests
			: requests.filter((r) => r.status === statusFilter);

	const pendingCount = requests.filter((r) => r.status === "PENDING").length;
	const approvedCount = requests.filter((r) => r.status === "APPROVED").length;
	const convertedCount = requests.filter((r) => r.status === "CONVERTED").length;

	const createMutation = api.preSpend.create.useMutation({
		onSuccess: () => {
			toast.success("Pre-spend request submitted");
			setTitle("");
			setPurpose("");
			setEstimatedAmount("");
			void utils.preSpend.list.invalidate();
		},
		onError: (e) => toast.error(e.message),
	});

	const reviewMutation = api.preSpend.review.useMutation({
		onSuccess: () => {
			toast.success("Pre-spend request updated");
			void utils.preSpend.list.invalidate();
		},
		onError: (e) => toast.error(e.message),
	});

	const convertMutation = api.preSpend.convertToReport.useMutation({
		onSuccess: ({ reportId }) => {
			toast.success("Converted to draft expense report");
			router.push(`/reports/${reportId}`);
		},
		onError: (e) => toast.error(e.message),
	});

	return (
		<div className="mx-auto max-w-5xl space-y-8 p-6">
			<div>
				<h1 className="font-bold text-2xl tracking-tight">
					Pre-Spend &amp; Travel Approvals
				</h1>
				<p className="mt-1 text-muted-foreground text-sm">
					Request budget sign-off before booking travel, software, or club purchases
					— or let Claude submit via{" "}
					<code className="font-mono text-xs">request_pre_spend</code>.
				</p>
			</div>

			<form
				className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2"
				data-tour="prespend-form"
				onSubmit={(e) => {
					e.preventDefault();
					const amt = Number.parseFloat(estimatedAmount);
					if (!title.trim() || !Number.isFinite(amt) || amt <= 0) {
						toast.error("Enter a valid title and amount");
						return;
					}
					createMutation.mutate({
						title: title.trim(),
						purpose: purpose.trim() || undefined,
						estimatedAmount: amt,
						currency,
						costCenterId: costCenterId || undefined,
					});
				}}
			>
				<div>
					<label className="font-medium text-xs" htmlFor="ps-title">
						Title
					</label>
					<input
						className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
						id="ps-title"
						onChange={(e) => setTitle(e.target.value)}
						placeholder="Bengaluru DevConf Travel & Stay"
						required
						value={title}
					/>
				</div>
				<div className="grid grid-cols-[1fr_90px] gap-2">
					<div>
						<label className="font-medium text-xs" htmlFor="ps-amount">
							Estimated Amount
						</label>
						<input
							className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
							id="ps-amount"
							min="1"
							onChange={(e) => setEstimatedAmount(e.target.value)}
							placeholder="8500"
							required
							step="0.01"
							type="number"
							value={estimatedAmount}
						/>
					</div>
					<div>
						<label className="font-medium text-xs" htmlFor="ps-currency">
							Currency
						</label>
						<select
							className="mt-1 w-full rounded-lg border bg-background px-2 py-2 text-sm"
							id="ps-currency"
							onChange={(e) => setCurrency(e.target.value)}
							value={currency}
						>
							{["INR", "USD", "EUR", "GBP", "AED", "SGD"].map((c) => (
								<option key={c} value={c}>
									{c}
								</option>
							))}
						</select>
					</div>
				</div>
				<div>
					<label className="font-medium text-xs" htmlFor="ps-cc">
						Cost Center (optional)
					</label>
					<select
						className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
						id="ps-cc"
						onChange={(e) => setCostCenterId(e.target.value)}
						value={costCenterId}
					>
						<option value="">Select Cost Center…</option>
						{costUnits.map((cc: { id: string; tag: string; title: string }) => (
							<option key={cc.id} value={cc.id}>
								{cc.tag} · {cc.title}
							</option>
						))}
					</select>
				</div>
				<div>
					<label className="font-medium text-xs" htmlFor="ps-purpose">
						Purpose / Notes
					</label>
					<input
						className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
						id="ps-purpose"
						onChange={(e) => setPurpose(e.target.value)}
						placeholder="Train tickets + 1 night hotel"
						value={purpose}
					/>
				</div>
				<div className="sm:col-span-2">
					<Button disabled={createMutation.isPending} type="submit">
						<PlusIcon className="size-4" />
						{createMutation.isPending ? "Submitting…" : "Submit Pre-Spend Request"}
					</Button>
				</div>
			</form>

			<div className="grid gap-3 sm:grid-cols-3">
				<div className="rounded-xl border bg-card p-4">
					<p className="text-muted-foreground text-xs">Pending Review</p>
					<p className="mt-1 font-bold text-2xl">{pendingCount}</p>
				</div>
				<div className="rounded-xl border bg-card p-4">
					<p className="text-muted-foreground text-xs">Approved &amp; Ready</p>
					<p className="mt-1 font-bold text-2xl">{approvedCount}</p>
				</div>
				<div className="rounded-xl border bg-card p-4">
					<p className="text-muted-foreground text-xs">Converted to Claims</p>
					<p className="mt-1 font-bold text-2xl">{convertedCount}</p>
				</div>
			</div>

			<div className="space-y-3" data-tour="prespend-list">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="font-semibold text-base">Requests</h2>
					<div className="flex flex-wrap gap-1.5">
						{(["ALL", "PENDING", "APPROVED", "CONVERTED", "REJECTED"] as const).map(
							(st) => (
								<Button
									key={st}
									onClick={() => setStatusFilter(st)}
									size="sm"
									type="button"
									variant={statusFilter === st ? "default" : "outline"}
								>
									{st}
								</Button>
							),
						)}
					</div>
				</div>
				{isLoading ? (
					<p className="text-muted-foreground text-sm">Loading requests…</p>
				) : filteredRequests.length === 0 ? (
					<p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground text-sm">
						No pre-spend requests in this filter.
					</p>
				) : (
					filteredRequests.map((req) => (
						<div
							className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4"
							key={req.id}
						>
							<div>
								<div className="flex items-center gap-2">
									<span className="font-semibold text-sm">{req.title}</span>
									<Badge variant="outline">{req.status}</Badge>
								</div>
								<p className="mt-1 text-muted-foreground text-xs">
									{req.requester.name} •{" "}
									<CurrencyAmount
										amount={req.estimatedAmount}
										baseCurrency={req.currency}
									/>
									{req.costCenter
										? ` • ${req.costCenter.tag} (${req.costCenter.title})`
										: ""}
								</p>
								{req.purpose ? (
									<p className="mt-1 text-muted-foreground text-xs">{req.purpose}</p>
								) : null}
							</div>
							<div className="flex items-center gap-2">
								{req.status === "PENDING" ? (
									<>
										<Button
											disabled={reviewMutation.isPending}
											onClick={() =>
												reviewMutation.mutate({
													id: req.id,
													decision: "APPROVED",
												})
											}
											size="sm"
											variant="outline"
										>
											<CheckIcon className="size-4" />
											Approve
										</Button>
										<Button
											disabled={reviewMutation.isPending}
											onClick={() =>
												reviewMutation.mutate({
													id: req.id,
													decision: "REJECTED",
												})
											}
											size="sm"
											variant="outline"
										>
											<XIcon className="size-4" />
											Reject
										</Button>
									</>
								) : null}
								{req.status === "APPROVED" ? (
									<Button
										disabled={convertMutation.isPending}
										onClick={() => convertMutation.mutate({ id: req.id })}
										size="sm"
									>
										Convert to Report
										<ArrowRightIcon className="size-4" />
									</Button>
								) : null}
								{req.status === "CONVERTED" && req.convertedReportId ? (
									<Button
										onClick={() => router.push(`/reports/${req.convertedReportId}`)}
										size="sm"
										variant="outline"
									>
										View Report
										<ArrowRightIcon className="size-4" />
									</Button>
								) : null}
							</div>
						</div>
					))
				)}
			</div>
		</div>
	);
}
