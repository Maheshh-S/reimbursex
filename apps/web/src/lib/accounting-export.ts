export interface AccountingRow {
	reportTag: number;
	reportTitle: string;
	reportStatus: string;
	ownerName: string;
	costUnitTitle: string;
	expenseType: string;
	expenseDescription: string | null;
	expenseStartDate: Date | string;
	expenseEndDate: Date | string;
	expenseAmount: number | string;
}

function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

function csvCell(value: string | number): string {
	const str = String(value);
	return `"${str.replaceAll('"', '""')}"`;
}

/**
 * Generates a Tally Prime-compatible XML journal voucher envelope.
 */
export function buildTallyPrimeXml(rows: AccountingRow[]): string {
	const vouchers = rows
		.map((row) => {
			const dateStr = new Date(row.expenseStartDate)
				.toISOString()
				.slice(0, 10)
				.replaceAll("-", "");
			const amt = Number(row.expenseAmount).toFixed(2);
			const narration = escapeXml(
				`#${row.reportTag} ${row.reportTitle} — ${row.ownerName} (${row.costUnitTitle}): ${row.expenseDescription ?? row.expenseType}`,
			);
			const expenseLedger = escapeXml(`Reimbursement - ${row.expenseType}`);
			const partyLedger = escapeXml(row.ownerName);

			return `<TALLYMESSAGE xmlns:UDF="TallyUDF">
  <VOUCHER VCHTYPE="Journal" ACTION="Create">
    <DATE>${dateStr}</DATE>
    <VOUCHERNUMBER>RX-${row.reportTag}</VOUCHERNUMBER>
    <NARRATION>${narration}</NARRATION>
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>${expenseLedger}</LEDGERNAME>
      <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
      <AMOUNT>-${amt}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>${partyLedger}</LEDGERNAME>
      <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
      <AMOUNT>${amt}</AMOUNT>
    </ALLLEDGERENTRIES.LIST>
  </VOUCHER>
</TALLYMESSAGE>`;
		})
		.join("\n");

	return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
      </REQUESTDESC>
      <REQUESTDATA>
${vouchers}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
}

/**
 * Generates a Zoho Books / QuickBooks / Xero compatible multi-column journal CSV.
 */
export function buildAccountingJournalCsv(rows: AccountingRow[]): string {
	const headers = [
		"Journal Date",
		"Reference Number",
		"Account",
		"Cost Center",
		"Contact / Employee",
		"Description",
		"Debit",
		"Credit",
		"Status",
	];
	const lines: string[] = [headers.join(",")];

	for (const row of rows) {
		const date = new Date(row.expenseStartDate).toISOString().slice(0, 10);
		const ref = `RX-${row.reportTag}`;
		const amt = Number(row.expenseAmount).toFixed(2);
		const desc = row.expenseDescription ?? row.reportTitle;

		lines.push(
			[
				date,
				ref,
				csvCell(`Reimbursement - ${row.expenseType}`),
				csvCell(row.costUnitTitle),
				csvCell(row.ownerName),
				csvCell(desc),
				amt,
				"0.00",
				row.reportStatus,
			].join(","),
		);
		lines.push(
			[
				date,
				ref,
				csvCell("Employee Reimbursements Payable"),
				csvCell(row.costUnitTitle),
				csvCell(row.ownerName),
				csvCell(desc),
				"0.00",
				amt,
				row.reportStatus,
			].join(","),
		);
	}

	return lines.join("\n");
}
