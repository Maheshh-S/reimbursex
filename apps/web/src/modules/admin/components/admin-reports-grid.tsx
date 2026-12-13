"use client";

import {
	Avatar,
	AvatarFallback,
	AvatarImage,
	Button,
	Grid,
	GridBody,
	GridCell,
	GridFooter,
	GridHead,
	GridHeader,
	GridRow,
	getPinningStyles,
} from "@reimbursex/ui";
import { keepPreviousData } from "@tanstack/react-query";
import type {
	ColumnFiltersState,
	RowSelectionState,
	SortingState,
	Updater,
	VisibilityState,
} from "@tanstack/react-table";
import {
	flexRender,
	getCoreRowModel,
	useReactTable,
} from "@tanstack/react-table";
import {
	CheckCheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	DownloadIcon,
	IndianRupeeIcon,
	XIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { COST_UNIT_COLORS } from "@/lib/colors/cost-units";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { ADMIN_REPORTS_PAGE_SIZE } from "../lib/constants";
import { createAdminReportsColumns } from "../lib/create-columns";
import { buildReportGridFilters } from "../lib/grid-filters";
import { buildReportGridSorting } from "../lib/grid-sorting";
import type { AdminReport } from "../lib/types";
import { AdminReportsGridToolbar } from "./admin-reports-grid-toolbar";

function AdminReportsGrid({
	className,
	...props
}: React.ComponentProps<"div">) {
	// translations
	const t = useTranslations("modules.admin.grid");
	const tColumns = useTranslations("modules.admin.columns");

	// grid state
	const [page, setPage] = useState<number>(1);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [sorting, setSorting] = useState<SortingState>([]);
	const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

	// queries
	const [filterOptions] = api.reportFilters.options.useSuspenseQuery();

	const queryFilters = useMemo(
		() => buildReportGridFilters(columnFilters),
		[columnFilters],
	);
	const querySorting = useMemo(() => buildReportGridSorting(sorting), [sorting]);

	const reportsQuery = api.report.list.useQuery(
		{
			scope: "all",
			filters: queryFilters,
			page,
			pageSize: ADMIN_REPORTS_PAGE_SIZE,
			sorting: querySorting,
		},
		{ placeholderData: keepPreviousData },
	);

	const { data } = reportsQuery;

	// grid
	const columns = useMemo(
		() =>
			createAdminReportsColumns({
				t: tColumns,
				costUnitOptions: filterOptions.costUnits.map((option) => ({
					...option,
					render: (costUnit) => (
						<span className="flex items-center gap-1.5 truncate whitespace-nowrap">
							<span
								className="block size-2 shrink-0 rounded-xs"
								style={{ backgroundColor: COST_UNIT_COLORS[option.color].fill }}
							/>

							<span className="text-muted-foreground">{costUnit.tag}</span>
							<span className="font-medium">{costUnit.title}</span>
						</span>
					),
					// `label` is the cost unit tag, so only the title has to be added
					// to make the option searchable by tag *and* title.
					searchValue: option.data.title,
				})),
				ownerOptions: filterOptions.owners.map((option) => ({
					...option,
					render: (owner) => (
						<span className="flex items-center gap-2">
							<Avatar className="size-5">
								<AvatarImage src={owner.image ?? undefined} />
								<AvatarFallback>{owner.name.charAt(0)}</AvatarFallback>
							</Avatar>
							<span>{owner.name}</span>
						</span>
					),
					// `label` is the owner name, so only the email has to be added.
					searchValue: option.data.email,
				})),
			}),
		[filterOptions, tColumns],
	);

	const grid = useReactTable<AdminReport>({
		autoResetPageIndex: false,
		manualFiltering: true,
		manualSorting: true,
		data: data?.reports ?? [],
		columns,
		state: {
			columnFilters,
			sorting,
			rowSelection,
			columnVisibility,
		},
		onColumnFiltersChange: (updater: Updater<ColumnFiltersState>) => {
			const next =
				typeof updater === "function" ? updater(columnFilters) : updater;
			setColumnFilters(next);
			setPage(1);
		},
		onRowSelectionChange: setRowSelection,
		onSortingChange: (updater: Updater<SortingState>) => {
			const next = typeof updater === "function" ? updater(sorting) : updater;
			setSorting(next);
			setPage(1);
		},
		onColumnVisibilityChange: setColumnVisibility,
		getCoreRowModel: getCoreRowModel(),
	});

	const visibleColumnCount = grid.getVisibleFlatColumns().length;
	const selectedRows = grid.getSelectedRowModel().rows;
	const selectedIds = selectedRows.map((row) => row.original.id);
	const utils = api.useUtils();
	const bulkMutation = api.report.bulkTransition.useMutation({
		onSuccess: (res) => {
			setRowSelection({});
			void utils.report.list.invalidate();
			if (res.updatedCount > 0) {
				toast.success(
					`Updated ${res.updatedCount} report${res.updatedCount === 1 ? "" : "s"}${res.skippedCount > 0 ? ` (${res.skippedCount} skipped)` : ""}.`,
				);
			} else if (res.errors.length > 0) {
				toast.error(res.errors[0]);
			}
		},
		onError: (err) => toast.error(err.message),
	});

	function exportSelectedCsv() {
		const header = [
			"Tag",
			"Title",
			"Status",
			"Owner",
			"Cost Center",
			"Amount (INR)",
		];
		const lines = selectedRows.map((row) => {
			const r = row.original;
			return [
				`#${r.tag}`,
				`"${r.title.replaceAll('"', '""')}"`,
				r.status,
				`"${r.owner.name.replaceAll('"', '""')}"`,
				`"${r.costUnit.tag} ${r.costUnit.title.replaceAll('"', '""')}"`,
				r.sum,
			].join(",");
		});
		const csv = [header.join(","), ...lines].join("\n");
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = `reimbursex-selected-reports.csv`;
		link.click();
		URL.revokeObjectURL(url);
	}

	return (
		<div className={className} data-slot="admin-reports-grid" {...props}>
			<AdminReportsGridToolbar className="container" table={grid} />
			{selectedIds.length > 0 ? (
				<div className="container mb-3">
					<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 px-4 py-2.5 text-sm">
						<span className="font-medium">
							{selectedIds.length} report{selectedIds.length === 1 ? "" : "s"} selected
						</span>
						<div className="flex flex-wrap items-center gap-2">
							<Button
								disabled={bulkMutation.isPending}
								onClick={() =>
									bulkMutation.mutate({ ids: selectedIds, status: "ACCEPTED" })
								}
								size="sm"
								variant="outline"
							>
								<CheckCheckIcon className="size-3.5" />
								Approve Selected
							</Button>
							<Button
								disabled={bulkMutation.isPending}
								onClick={() => {
									const ref = window.prompt(
										"Optional batch UTR / payout reference for all selected reports:",
										"",
									);
									if (ref === null) return;
									bulkMutation.mutate({
										ids: selectedIds,
										status: "PAID",
										payoutReference: ref.trim() || undefined,
									});
								}}
								size="sm"
							>
								<IndianRupeeIcon className="size-3.5" />
								Mark Selected Paid
							</Button>
							<Button onClick={exportSelectedCsv} size="sm" variant="outline">
								<DownloadIcon className="size-3.5" />
								Export CSV
							</Button>
							<Button onClick={() => setRowSelection({})} size="sm" variant="ghost">
								<XIcon className="size-3.5" />
								Clear
							</Button>
						</div>
					</div>
				</div>
			) : null}
			<Grid
				className={cn("border-t data-[loading=true]:opacity-50")}
				data-loading={reportsQuery.isFetching}
			>
				<GridHeader>
					{grid.getHeaderGroups().map((group) => (
						<GridRow className="border-b" key={group.id}>
							{group.headers.map((header) => {
								return (
									<GridHead
										className="p-0"
										key={header.id}
										style={{ ...getPinningStyles(header.column) }}
									>
										{header.isPlaceholder
											? null
											: flexRender(header.column.columnDef.header, header.getContext())}
									</GridHead>
								);
							})}
						</GridRow>
					))}
				</GridHeader>
				<GridBody>
					{grid.getRowModel().rows?.length ? (
						grid.getRowModel().rows.map((row) => (
							<GridRow className="group/row" key={row.id}>
								{row.getVisibleCells().map((cell) => (
									<GridCell key={cell.id} style={{ ...getPinningStyles(cell.column) }}>
										{flexRender(cell.column.columnDef.cell, cell.getContext())}
									</GridCell>
								))}
							</GridRow>
						))
					) : (
						<GridRow>
							<GridCell className="h-24 text-center" colSpan={visibleColumnCount}>
								{t("noResults")}
							</GridCell>
						</GridRow>
					)}
				</GridBody>
				<GridFooter>
					<GridRow>
						<GridCell colSpan={visibleColumnCount}>
							{/* The first render has no server response yet — there is no
							    meaningful page count to show or paginate against. */}
							{data === undefined ? null : (
								<div className="flex flex-wrap justify-between gap-4 border-slate-200">
									<span className="text-slate-500 text-sm">
										{t("reportsCount", { count: data.pagination.totalCount })}
									</span>
									<div className="flex items-center justify-center gap-2">
										<span className="me-2 text-slate-500 text-sm">
											{t("pageIndicator", {
												current: page,
												total: data.pagination.pageCount,
											})}
										</span>
										<Button
											disabled={page <= 1}
											onClick={() => setPage((current) => current - 1)}
											size={"icon-sm"}
											variant={"outline"}
										>
											<ChevronLeftIcon />
										</Button>
										<Button
											disabled={page >= data.pagination.pageCount}
											onClick={() => setPage((current) => current + 1)}
											size={"icon-sm"}
											variant={"outline"}
										>
											<ChevronRightIcon />
										</Button>
									</div>
								</div>
							)}
						</GridCell>
					</GridRow>
				</GridFooter>
			</Grid>
		</div>
	);
}

export { AdminReportsGrid };
