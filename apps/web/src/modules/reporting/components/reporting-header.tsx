"use client";

import {
	Button,
	Calendar,
	Field,
	Popover,
	PopoverContent,
	PopoverTrigger,
	Separator,
} from "@reimbursex/ui";
import { format } from "date-fns";
import { CalendarIcon, DownloadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { useReportingStore } from "../state/reporting.store";

function ReportingHeader({
	className,
	...props
}: React.ComponentProps<"section">) {
	const t = useTranslations("modules.reporting.header");
	const dates = useReportingStore((state) => state.dates);
	const [isExporting, setIsExporting] = useState(false);
	const utils = api.useUtils();

	async function handleExportCsv() {
		setIsExporting(true);
		try {
			const rows = await utils.reporting.export.fetch({
				filters:
					dates?.start && dates?.end
						? {
								logic: "and",
								rules: [
									{
										field: "createdAt",
										op: "between",
										value: {
											start: dates.start,
											end: dates.end,
										},
									},
								],
							}
						: undefined,
			});
			if (!rows.length) {
				toast.info("No expense rows found for the selected date range.");
				return;
			}
			const headers = [
				"Report Tag",
				"Report Title",
				"Status",
				"Owner",
				"Cost Center",
				"Expense Type",
				"Description",
				"Start Date",
				"End Date",
				"Amount (INR)",
			];
			const csvLines = rows.map((row) =>
				[
					`#${row.reportTag}`,
					`"${row.reportTitle.replaceAll('"', '""')}"`,
					row.reportStatus,
					`"${row.ownerName.replaceAll('"', '""')}"`,
					`"${row.costUnitTitle.replaceAll('"', '""')}"`,
					row.expenseType,
					`"${(row.expenseDescription ?? "").replaceAll('"', '""')}"`,
					new Date(row.expenseStartDate).toISOString().slice(0, 10),
					new Date(row.expenseEndDate).toISOString().slice(0, 10),
					row.expenseAmount,
				].join(","),
			);
			const csv = [headers.join(","), ...csvLines].join("\n");
			const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = `reimbursex-accounting-export.csv`;
			link.click();
			URL.revokeObjectURL(url);
			toast.success(`Exported ${rows.length} accounting rows`);
		} catch {
			toast.error("Failed to export accounting CSV");
		} finally {
			setIsExporting(false);
		}
	}

	return (
		<section
			className={cn("container", className)}
			data-slot="reporting-header"
			{...props}
		>
			<div className="flex flex-wrap justify-between gap-4">
				<h1 className="font-semibold text-2xl text-slate-800">{t("title")}</h1>
				<div className="flex items-center justify-center gap-4">
					<DatePickerWithRange />
					<Button disabled={isExporting} onClick={handleExportCsv} variant="outline">
						<DownloadIcon className="size-4" />
						{isExporting ? "Exporting…" : t("exportButton")}
					</Button>
				</div>
			</div>

			<Separator className={"mt-4"} />
		</section>
	);
}

export function DatePickerWithRange() {
	const t = useTranslations("modules.reporting.header.datePicker");

	const dates = useReportingStore((state) => state.dates);
	const setDates = useReportingStore((state) => state.setDates);

	return (
		<Field className="w-60">
			<Popover>
				<PopoverTrigger
					render={
						<Button
							className="justify-start px-2.5 font-normal"
							disableAnimation
							id="date-picker-range"
							variant="outline"
						>
							<CalendarIcon data-icon="inline-start" />
							{dates?.start ? (
								dates.end ? (
									<>
										{format(dates.start, "LLL dd, y")} - {format(dates.end, "LLL dd, y")}
									</>
								) : (
									format(dates.start, "LLL dd, y")
								)
							) : (
								<span>{t("placeholder")}</span>
							)}
						</Button>
					}
				/>
				<PopoverContent align="start" className="w-auto p-0">
					<Calendar
						defaultMonth={dates?.start}
						mode="range"
						numberOfMonths={2}
						onSelect={(dates) => {
							if (!dates?.from || !dates.to) {
								return;
							}

							setDates({
								start: dates?.from,
								end: dates?.to,
							});
						}}
						selected={{ from: dates.start, to: dates.end }}
					/>
				</PopoverContent>
			</Popover>
		</Field>
	);
}

export { ReportingHeader };
