"use client";

import {
	Badge,
	Button,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@reimbursex/ui";
import {
	CheckIcon,
	CopyIcon,
	CpuIcon,
	KeyRoundIcon,
	LinkIcon,
	ShieldCheckIcon,
	SparklesIcon,
	TerminalIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface McpConnectViewProps {
	organizationName: string;
	userEmail: string;
	mcpUrl: string;
	demoMcpUrl: string;
	bearerToken: string;
	endpointUrl: string;
}

const TOOLS = [
	{
		name: "list_cost_centers",
		desc:
			"Fetch active cost centers & INR policy rates (₹12/km, ₹800/day meal allowance)",
	},
	{
		name: "list_bank_accounts",
		desc: "Read user's saved Indian UPI IDs & Bank Account / IFSC payout methods",
	},
	{
		name: "create_expense_report",
		desc:
			"Create a new INR expense report with itemized Receipt, Travel, or Meal expenses",
	},
	{
		name: "add_expense_to_report",
		desc: "Append an itemized expense to an existing draft or revision report",
	},
	{
		name: "submit_expense_report",
		desc: "Submit a draft report for admin review & snapshot payout details",
	},
	{
		name: "list_expense_reports",
		desc: "List and filter expense reports across statuses with INR totals",
	},
	{
		name: "get_expense_report",
		desc: "Inspect full itemized expenses, dates, and status for any report",
	},
	{
		name: "review_expense_report",
		desc: "Admin tool to Approve, Request Revision, Reject, or Mark Paid",
	},
	{
		name: "get_spend_analytics",
		desc: "Organization spend breakdown in INR (₹) by cost center & expense type",
	},
];

const EXAMPLE_PROMPTS = [
	{
		label: "File an expense from natural language",
		prompt:
			"I spent ₹1,850 on an Uber to Kempegowda Airport today for a client visit. Check my ReimburseX cost centers, create an expense report under Travel, and submit it for approval.",
	},
	{
		label: "Calculate mileage & meal per diem",
		prompt:
			"Create a ReimburseX draft report for my 290 km Bengaluru-Mysuru round trip and 2 days of meal allowance using our organization's INR policy rates.",
	},
	{
		label: "Admin audit & spend summary",
		prompt:
			"Show me all pending ReimburseX expense reports, summarize our total INR spend by cost center, and approve any valid report under ₹5,000.",
	},
];

function CopyButton({ value, label }: { value: string; label: string }) {
	const [copied, setCopied] = useState(false);

	const copy = async () => {
		await navigator.clipboard.writeText(value);
		setCopied(true);
		toast.success(`${label} copied to clipboard`);
		setTimeout(() => setCopied(false), 1800);
	};

	return (
		<Button onClick={copy} size="sm" type="button" variant="outline">
			{copied ? (
				<CheckIcon className="mr-1.5 size-3.5 text-emerald-600" />
			) : (
				<CopyIcon className="mr-1.5 size-3.5" />
			)}
			{copied ? "Copied" : "Copy"}
		</Button>
	);
}

export function McpConnectView({
	organizationName,
	userEmail,
	mcpUrl,
	demoMcpUrl,
	bearerToken,
	endpointUrl,
}: McpConnectViewProps) {
	const jsonConfig = JSON.stringify(
		{
			mcpServers: {
				reimbursex: {
					url: endpointUrl,
					headers: {
						Authorization: `Bearer ${bearerToken}`,
					},
				},
			},
		},
		null,
		2,
	);

	return (
		<div className="flex flex-1 flex-col">
			<header className="flex h-11 items-center border-b px-6">
				<div className="flex items-center gap-2 font-semibold text-sm">
					<SparklesIcon className="size-4 text-amber-600" />
					Connect AI (MCP)
				</div>
				<div className="ml-auto flex items-center gap-2">
					<Badge
						className="gap-1.5 border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
						variant="outline"
					>
						<CpuIcon className="size-3" />
						Zero AI Cost Inside App
					</Badge>
				</div>
			</header>

			<div className="container max-w-5xl space-y-6 py-8">
				{/* Hero Banner */}
				<div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50/90 via-white to-zinc-50 p-6 dark:border-amber-900/60 dark:from-amber-950/30 dark:via-zinc-950 dark:to-zinc-900">
					<div className="flex flex-wrap items-start justify-between gap-4">
						<div className="space-y-1.5">
							<h1 className="font-bold text-2xl tracking-tight">
								Run ReimburseX Directly from Claude, ChatGPT, or Cursor
							</h1>
							<p className="max-w-2xl text-muted-foreground text-sm">
								Your AI client does all the receipt reading, categorization, and policy
								checking using your own subscription—ReimburseX runs with{" "}
								<strong>zero AI API keys inside</strong> via the Model Context Protocol
								(MCP). Connected to <strong>{organizationName}</strong> ({userEmail}).
							</p>
						</div>
					</div>
				</div>

				{/* Connection URLs */}
				<div className="grid gap-6 md:grid-cols-2">
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-base">
								<LinkIcon className="size-4 text-amber-600" />
								Your Personal MCP URL (Claude / ChatGPT)
							</CardTitle>
							<CardDescription>
								Paste this URL into Claude Custom Connectors or any remote MCP client.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3">
							<div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-2.5">
								<code className="flex-1 truncate font-mono text-xs">{mcpUrl}</code>
								<CopyButton label="Personal MCP URL" value={mcpUrl} />
							</div>
							<div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-2.5">
								<KeyRoundIcon className="size-3.5 shrink-0 text-muted-foreground" />
								<code className="flex-1 truncate font-mono text-xs">
									Bearer {bearerToken}
								</code>
								<CopyButton label="Bearer Token" value={bearerToken} />
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-base">
								<ShieldCheckIcon className="size-4 text-emerald-600" />
								Quick Demo MCP URL
							</CardTitle>
							<CardDescription>
								Ready-to-test Streamable HTTP endpoint bound to the Indian demo
								workspace.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3">
							<div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-2.5">
								<code className="flex-1 truncate font-mono text-xs">{demoMcpUrl}</code>
								<CopyButton label="Demo MCP URL" value={demoMcpUrl} />
							</div>
							<p className="text-muted-foreground text-xs">
								Supports both <code>?token=...</code> and{" "}
								<code>Authorization: Bearer ...</code> headers over Streamable HTTP.
							</p>
						</CardContent>
					</Card>
				</div>

				{/* Cursor / Claude Desktop Config */}
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0">
						<div>
							<CardTitle className="flex items-center gap-2 text-base">
								<TerminalIcon className="size-4" />
								Claude Desktop / Cursor / Antigravity Config
							</CardTitle>
							<CardDescription>
								Add this to <code>mcp_config.json</code> or{" "}
								<code>.cursor/mcp.json</code>.
							</CardDescription>
						</div>
						<CopyButton label="MCP JSON config" value={jsonConfig} />
					</CardHeader>
					<CardContent>
						<pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border bg-zinc-950 p-4 font-mono text-xs text-zinc-100">
							{jsonConfig}
						</pre>
					</CardContent>
				</Card>

				{/* Example Prompts */}
				<Card>
					<CardHeader>
						<CardTitle className="text-base">
							Try These Prompts in Claude / ChatGPT
						</CardTitle>
						<CardDescription>
							Everything Claude creates appears live in your ReimburseX Dashboard and
							Reports.
						</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-3">
						{EXAMPLE_PROMPTS.map((item) => (
							<div
								className="flex items-start justify-between gap-4 rounded-lg border p-3.5"
								key={item.label}
							>
								<div className="space-y-1">
									<p className="font-medium text-sm">{item.label}</p>
									<p className="text-muted-foreground text-xs">
										&ldquo;{item.prompt}&rdquo;
									</p>
								</div>
								<CopyButton label="Prompt" value={item.prompt} />
							</div>
						))}
					</CardContent>
				</Card>

				{/* Tools Directory */}
				<Card>
					<CardHeader>
						<CardTitle className="text-base">
							Available MCP Tools ({TOOLS.length})
						</CardTitle>
						<CardDescription>
							Exposed via <code>/api/mcp</code> alongside resource{" "}
							<code>reimbursex://policy</code> and prompt{" "}
							<code>file-expense-from-receipt</code>.
						</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{TOOLS.map((tool) => (
							<div className="rounded-lg border p-3" key={tool.name}>
								<code className="font-semibold text-amber-700 text-xs dark:text-amber-400">
									{tool.name}
								</code>
								<p className="mt-1 text-muted-foreground text-xs">{tool.desc}</p>
							</div>
						))}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
