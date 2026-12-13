"use client";

import {
	Button,
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Skeleton,
} from "@reimbursex/ui";
import { useQueries, useSuspenseQuery } from "@tanstack/react-query";
import { Share2Icon, TriangleAlertIcon } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { toast } from "sonner";
import { StatusIcons } from "@/lib/icons";
import { getPublicRuntimeEnv } from "@/lib/runtime-env/public";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { generateEPCCode } from "../lib/epc-code";

function ReviewPay({
	reportId,
	...props
}: React.ComponentProps<typeof Button> & {
	reportId: string;
}) {
	const tHeader = useTranslations("modules.review.header");
	const utils = api.useUtils();
	const [open, setOpen] = useState(false);

	const [financialQuery, reportQuery] = useQueries({
		queries: [
			utils.report.financialSummary.queryOptions({ id: reportId }),
			utils.report.review.queryOptions({ id: reportId }),
		],
	});

	const { mutate: setStatus, isPending: isUpdatingStatus } =
		api.report.transition.useMutation({
			onMutate: () => {
				toast.info(tHeader("statusUpdating"));
			},
			onSuccess: () => {
				setOpen(false);
				toast.success(tHeader("statusUpdated"));
				void utils.report.review.invalidate({ id: reportId });
				void utils.report.financialSummary.invalidate({ id: reportId });
				// The transition appends a report.status_changed audit row, so the
				// activity feed stays stale until this is refetched.
				void utils.audit.history.invalidate({ id: reportId });
			},
			onError: () => {
				toast.error(tHeader("statusUpdateError"));
			},
		});

	const { mutate: simulateRazorpay, isPending: isSimulatingRazorpay } =
		api.report.simulateRazorpayPayout.useMutation({
			onMutate: () => {
				toast.info("Initiating Razorpay Test Mode payout...");
			},
			onSuccess: (res) => {
				setOpen(false);
				toast.success(`Paid via Razorpay Test (${res.payoutReference})`);
				void utils.report.review.invalidate({ id: reportId });
				void utils.report.financialSummary.invalidate({ id: reportId });
				void utils.report.insights.invalidate({ id: reportId });
				void utils.audit.history.invalidate({ id: reportId });
			},
			onError: () => {
				toast.error("Razorpay test payout failed");
			},
		});

	if (financialQuery.isPending || reportQuery.isPending) {
		return <Button {...props} disabled />;
	}

	return (
		<Dialog data-slot="report-pay" onOpenChange={setOpen} open={open}>
			<DialogTrigger render={<Button {...props} />} />
			<DialogContent className={"sm:max-w-lg"}>
				<DialogHeader>
					<DialogTitle>{tHeader("payDialogTitle")}</DialogTitle>
					<DialogDescription>{tHeader("payDialogDescription")}</DialogDescription>
				</DialogHeader>
				<DialogBody>
					{financialQuery.error || reportQuery.error ? (
						<ReportEPCCodeError />
					) : (
						<Suspense fallback={<ReportEPCCodeLoading />}>
							<ErrorBoundary fallbackRender={(_error) => <ReportEPCCodeError />}>
								<div>
									<p className="mb-2 font-semibold text-slate-800">
										{tHeader("giroCodeLabel")}
									</p>
									<div className="w-full max-w-32">
										<ReportEPCCode
											config={{
												amount: financialQuery.data.totalAmount,
												iban: financialQuery.data.iban ?? "",
												name: financialQuery.data.ownerName ?? "",
												tag: reportQuery.data.report.tag,
											}}
										/>
									</div>
									<p className="mt-2 text-muted-foreground text-xs">
										{tHeader("giroCodeHint")}
									</p>
								</div>
							</ErrorBoundary>
						</Suspense>
					)}
				</DialogBody>

				<DialogFooter className="sm:flex-col">
					<Button
						disabled={
							isUpdatingStatus ||
							!reportQuery.data ||
							reportQuery.data.report.status === "ACCEPTED"
						}
						onClick={() => {
							setStatus({ id: reportId, status: "ACCEPTED", notify: true });
						}}
						variant={"outline"}
					>
						{tHeader("markAcceptedAction")}
						<StatusIcons.ACCEPTED />
					</Button>
					<Button
						disabled={isUpdatingStatus || isSimulatingRazorpay || !reportQuery.data}
						onClick={() => {
							setStatus({ id: reportId, status: "PAID", notify: true });
						}}
					>
						{tHeader("markPaidAction")}
						<StatusIcons.PAID />
					</Button>
					<DemoRazorpayButton
						disabled={isUpdatingStatus || isSimulatingRazorpay || !reportQuery.data}
						isSimulating={isSimulatingRazorpay}
						onPay={() => simulateRazorpay({ id: reportId })}
					/>
					<ShareAuditLinkButton reportId={reportId} />
					<p className="text-muted-foreground text-xs">
						{tHeader("markPaidWarning")}
					</p>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function ShareAuditLinkButton({ reportId }: { reportId: string }) {
	const shareQuery = api.report.getShareLink.useQuery({ id: reportId });

	async function handleCopy() {
		if (!shareQuery.data?.path) return;
		const url = `${window.location.origin}${shareQuery.data.path}`;
		await navigator.clipboard.writeText(url);
		toast.success("Verified read-only audit link copied!");
	}

	return (
		<Button
			disabled={!shareQuery.data}
			onClick={() => void handleCopy()}
			variant="outline"
		>
			<Share2Icon className="size-4" />
			Share Audit Link
		</Button>
	);
}

function DemoRazorpayButton({
	disabled,
	isSimulating,
	onPay,
}: {
	disabled: boolean;
	isSimulating: boolean;
	onPay: () => void;
}) {
	const [enabled, setEnabled] = useState(false);

	useEffect(() => {
		setEnabled(getPublicRuntimeEnv().demoMode);
	}, []);

	if (!enabled) return null;

	return (
		<Button disabled={disabled} onClick={onPay} variant="outline">
			{isSimulating ? "Processing Razorpay..." : "Pay via Razorpay (Test Mode)"}
		</Button>
	);
}

function ReportEPCCode({
	config,
	className,
	...props
}: React.ComponentProps<"div"> & {
	config: {
		iban: string;
		amount: number;
		name: string;
		tag: number;
	};
}) {
	const utils = api.useUtils();

	const { data: epcCode } = useSuspenseQuery({
		queryKey: [
			"report-epc-code",
			config.iban,
			config.amount,
			config.name,
			config.tag,
		],
		queryFn: () => {
			// Throw rather than return a sentinel: a placeholder string would reach
			// next/image as a src and render a broken image, where an error surfaces
			// the ReportEPCCodeError fallback the boundary above already provides.
			if (config.iban.trim() === "" || config.name.trim() === "") {
				throw new Error("Missing payout details for the EPC QR code");
			}

			return generateEPCCode({
				...config,
				tag: config.tag.toString(),
				validateIban: (iban) =>
					utils.client.bankingDetails.validateIban.query({ iban }),
			});
		},
		staleTime: Number.POSITIVE_INFINITY,
		retry: 1,
	});

	if (!epcCode || epcCode === "") {
		throw new Error("Unable to generate EPC QRCode");
	}

	return (
		<div className={cn("", className)} data-slot="report-epc-code" {...props}>
			<Image alt="UPI QR Code" height={1024} src={epcCode} width={1024} />
		</div>
	);
}

function ReportEPCCodeLoading({
	className,
	...props
}: React.ComponentProps<typeof Skeleton>) {
	return (
		<Skeleton
			className={cn("aspect-square w-full", className)}
			data-slot="epc-code-loading"
			{...props}
		/>
	);
}

function ReportEPCCodeError({
	className,
	message,
	...props
}: React.ComponentProps<"div"> & {
	message?: string;
}) {
	const tHeader = useTranslations("modules.review.header");

	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center rounded-sm bg-zinc-50 px-4 py-6",
				className,
			)}
			data-slot="epc-code-error"
			{...props}
		>
			<TriangleAlertIcon className="mb-4 size-5 text-amber-500" />
			<p className="text-center font-medium text-sm text-zinc-800">
				{tHeader("epcCodeErrorTitle")}
			</p>
			<p className="mt-0.5 text-center text-muted-foreground text-xs">
				{tHeader("epcCodeErrorDescription")}
			</p>
		</div>
	);
}

export { ReviewPay };
