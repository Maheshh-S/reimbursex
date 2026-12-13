import { notFound } from "next/navigation";
import { formatMoney } from "@/lib/currency";
import { db } from "@/server/db";
import { verifyReportShareToken } from "@/server/modules/report/share-token";

interface Props {
	params: Promise<{ token: string }>;
}

export default async function SharedAuditReceiptPage({ params }: Props) {
	const { token } = await params;
	const verified = verifyReportShareToken(token);
	if (!verified) notFound();

	const report = await db.report.findFirst({
		where: {
			id: verified.reportId,
			organizationId: verified.organizationId,
		},
		include: {
			organization: { select: { name: true, baseCurrency: true } },
			costUnit: { select: { tag: true, title: true } },
			owner: { select: { name: true } },
			expenses: {
				orderBy: { startDate: "asc" },
			},
		},
	});

	if (!report) notFound();

	const baseCurrency = report.organization.baseCurrency ?? "INR";
	const total = report.expenses.reduce((s, e) => s + Number(e.amount), 0);

	return (
		<main className="mx-auto max-w-3xl space-y-8 px-6 py-12">
			<header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
				<div>
					<p className="font-mono text-muted-foreground text-xs uppercase">
						Verified Audit Receipt • #{report.tag}
					</p>
					<h1 className="mt-1 font-bold text-2xl">{report.title}</h1>
					<p className="mt-1 text-muted-foreground text-sm">
						{report.organization.name} · {report.costUnit.tag} ·{" "}
						{report.costUnit.title}
					</p>
				</div>
				<div className="text-right">
					<span className="inline-block rounded-full border bg-muted px-3 py-1 font-medium text-xs">
						{report.status}
					</span>
					<p className="mt-2 font-bold text-xl">
						{formatMoney(total, baseCurrency)}
					</p>
				</div>
			</header>

			<section className="grid gap-4 rounded-xl border bg-muted/20 p-5 text-sm sm:grid-cols-3">
				<div>
					<p className="text-muted-foreground text-xs">Submitted By</p>
					<p className="font-medium">{report.owner.name}</p>
				</div>
				<div>
					<p className="text-muted-foreground text-xs">Settlement Currency</p>
					<p className="font-medium">{baseCurrency}</p>
				</div>
				<div>
					<p className="text-muted-foreground text-xs">Payout / UTR Reference</p>
					<p className="font-mono text-xs">
						{report.payoutReference ?? "Pending settlement"}
					</p>
				</div>
			</section>

			<section className="space-y-3">
				<h2 className="font-semibold text-base">Itemized Expenses</h2>
				<div className="divide-y rounded-xl border">
					{report.expenses.map((exp) => {
						const origCurrency = exp.originalCurrency ?? baseCurrency;
						const origAmount =
							exp.originalAmount != null
								? Number(exp.originalAmount)
								: Number(exp.amount);
						const showFx = origCurrency !== baseCurrency;
						return (
							<div
								className="flex items-center justify-between gap-4 p-4 text-sm"
								key={exp.id}
							>
								<div>
									<p className="font-medium">{exp.description || exp.type}</p>
									<p className="text-muted-foreground text-xs">
										{exp.type} · {new Date(exp.startDate).toISOString().slice(0, 10)}
									</p>
								</div>
								<div className="text-right">
									<p className="font-medium">
										{formatMoney(Number(exp.amount), baseCurrency)}
									</p>
									{showFx ? (
										<p className="text-muted-foreground text-xs">
											{formatMoney(origAmount, origCurrency)} @{" "}
											{Number(exp.fxRate).toFixed(4)}
										</p>
									) : null}
								</div>
							</div>
						);
					})}
				</div>
			</section>
		</main>
	);
}
