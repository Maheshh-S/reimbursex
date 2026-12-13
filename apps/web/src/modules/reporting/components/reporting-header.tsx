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
import {
	CalendarIcon,
	DownloadIcon,
	FileCode2Icon,
	FileSpreadsheetIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";
import {
	buildAccountingJournalCsv,
	buildTallyPrimeXml,
} from "@/lib/accounting-export";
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

	function downloadFile(content: string, filename: string, mimeType: string) {
		const blob = new Blob([content], { type: mimeType });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = filename;
		link.click();
		URL.revokeObjectURL(url);
	}

	async function fetchRows() {
		return utils.reporting.export.fetch({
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
	}

	async function handleExportFormat(formatType: "csv" | "tally" | "journal") {
		setIsExporting(true);
		try {
			const rows = await fetchRows();
			if (!rows.length) {
				toast.info("No expense rows found for the selected date range.");
				return;
			}
			if (formatType === "tally") {
				downloadFile(
					buildTallyPrimeXml(rows),
					"reimbursex-tally-prime-vouchers.xml",
					"application/xml;charset=utf-8;",
				);
				toast.success(`Exported ${rows.length} Tally Prime vouchers`);
				return;
			}
			if (formatType === "journal") {
				downloadFile(
					buildAccountingJournalCsv(rows),
					"reimbursex-zoho-quickbooks-journal.csv",
					"text/csv;charset=utf-8;",
				);
				toast.success(`Exported ${rows.length} journal entries`);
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
				"Amount",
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
			downloadFile(
				csv,
				"reimbursex-accounting-export.csv",
				"text/csv;charset=utf-8;",
			);
			toast.success(`Exported ${rows.length} accounting rows`);
		} catch {
			toast.error("Failed to export accounting data");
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
				<div className="flex flex-wrap items-center justify-center gap-2">
					<DatePickerWithRange />
					<Button
						disabled={isExporting}
						onClick={() => handleExportFormat("csv")}
						variant="outline"
					>
						<DownloadIcon className="size-4" />
						{isExporting ? "Exporting…" : t("exportButton")}
					</Button>
					<Button
						disabled={isExporting}
						onClick={() => handleExportFormat("tally")}
						variant="outline"
					>
						<FileCode2Icon className="size-4" />
						Tally XML
					</Button>
					<Button
						disabled={isExporting}
						onClick={() => handleExportFormat("journal")}
						variant="outline"
					>
						<FileSpreadsheetIcon className="size-4" />
						Zoho / QB Journal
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
