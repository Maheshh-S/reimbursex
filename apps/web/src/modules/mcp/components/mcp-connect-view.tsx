"use client";

import {
	Badge,
	Button,
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@reimbursex/ui";
import {
	ActivityIcon,
	BotIcon,
	CheckCircle2Icon,
	CheckIcon,
	CopyIcon,
	ExternalLinkIcon,
	EyeIcon,
	EyeOffIcon,
	KeyIcon,
	Loader2Icon,
	ShieldCheckIcon,
	SparklesIcon,
	TerminalIcon,
	WrenchIcon,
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

const EXAMPLE_PROMPTS = [
	{
		badge: "Student • Quick Filing",
		label: "File an Indian bill from natural language",
		prompt:
			"I spent ₹1,850 on an Uber to Kempegowda Airport today for a visiting speaker pickup. Check our active cost centers, create an expense report under the right travel/speaker cost center, and submit it for approval.",
	},
	{
		badge: "Student • Mileage & Per Diem",
		label: "Calculate highway mileage & meal allowance",
		prompt:
			"Create a ReimburseX draft report for my 290 km Bengaluru-Mysuru round trip and 2 days of meal allowance using our organization's INR policy rates.",
	},
	{
		badge: "Chairman / Treasurer • Audit",
		label: "Audit pending club claims & spend analytics",
		prompt:
			"Show me all pending ReimburseX expense reports, summarize our total INR spend by cost center, and approve any valid report under ₹5,000.",
	},
];

const TOOLS = [
	{
		name: "list_cost_centers",
		category: "READ",
		desc:
			"Fetch active cost centers & INR policy rates (₹12/km, ₹800/day meal allowance)",
	},
	{
		name: "list_bank_accounts",
		category: "READ",
		desc: "Read user's saved Indian UPI IDs & Bank Account / IFSC payout methods",
	},
	{
		name: "create_expense_report",
		category: "WRITE",
		desc:
			"Create a new INR expense report with itemized Receipt, Travel, or Meal expenses",
	},
	{
		name: "add_expense_to_report",
		category: "WRITE",
		desc: "Append an itemized expense to an existing draft or revision report",
	},
	{
		name: "submit_expense_report",
		category: "WRITE",
		desc: "Submit a draft report for admin review & snapshot payout details",
	},
	{
		name: "list_expense_reports",
		category: "READ",
		desc: "List and filter expense reports across statuses with INR totals",
	},
	{
		name: "get_expense_report",
		category: "READ",
		desc: "Inspect full itemized expenses, dates, and status for any report",
	},
	{
		name: "review_expense_report",
		category: "ADMIN",
		desc: "Admin tool to Approve, Request Revision, Reject, or Mark Paid",
	},
	{
		name: "check_budget_status",
		category: "READ",
		desc:
			"Check live Cost Center spend, remaining budget, and org policy thresholds",
	},
	{
		name: "audit_pending_claims",
		category: "ADMIN",
		desc:
			"Scan pending claims for duplicates, missing receipts, and GSTIN checksums",
	},
	{
		name: "request_pre_spend",
		category: "WRITE",
		desc:
			"Submit a pre-spend or travel budget approval request before incurring costs",
	},
	{
		name: "review_pre_spend",
		category: "ADMIN",
		desc: "Admin tool to Approve or Reject pending pre-spend budget requests",
	},
	{
		name: "get_spend_analytics",
		category: "ADMIN",
		desc: "Organization spend breakdown by cost center & expense type",
	},
] as const;

const CATEGORY_STYLE: Record<string, string> = {
	READ: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
	WRITE:
		"border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400",
	ADMIN:
		"border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

function CopyButton({ value, label }: { value: string; label: string }) {
	const [copied, setCopied] = useState(false);

	const copy = async () => {
		await navigator.clipboard.writeText(value);
		setCopied(true);
		toast.success(`${label} copied`);
		setTimeout(() => setCopied(false), 1500);
	};

	return (
		<Button
			className="shrink-0"
			disableAnimation
			onClick={copy}
			size="sm"
			type="button"
			variant="outline"
		>
			{copied ? (
				<CheckIcon className="size-3.5 text-emerald-600" />
			) : (
				<CopyIcon className="size-3.5" />
			)}
			<span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
		</Button>
	);
}

function CodeBlock({
	children,
	className = "",
}: {
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<pre
			className={`overflow-x-auto whitespace-pre-wrap break-all rounded-lg border bg-zinc-950 p-4 font-mono text-xs text-zinc-100 ${className}`}
		>
			{children}
		</pre>
	);
}

function ConnectionCard({
	title,
	description,
	children,
	action,
}: {
	title: string;
	description?: React.ReactNode;
	children: React.ReactNode;
	action?: React.ReactNode;
}) {
	return (
		<Card className="border-border/60 shadow-xs">
			<CardHeader className="pb-3">
				<CardTitle className="font-semibold text-base">{title}</CardTitle>
				{description && (
					<CardDescription className="text-sm">{description}</CardDescription>
				)}
				{action && <CardAction>{action}</CardAction>}
			</CardHeader>
			<CardContent className="space-y-3 pt-0">{children}</CardContent>
		</Card>
	);
}

function UrlRow({
	label,
	value,
	masked,
	icon: Icon,
	action,
}: {
	label: string;
	value: string;
	masked?: boolean;
	icon: React.ComponentType<{ className?: string }>;
	action: React.ReactNode;
}) {
	const displayValue = masked
		? `${value.slice(0, 28)}••••••••••••••••••••`
		: value;

	return (
		<div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3 transition-colors hover:bg-muted/50">
			<div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background">
				<Icon aria-hidden="true" className="size-4 text-muted-foreground" />
			</div>
			<div className="min-w-0 flex-1">
				<p className="font-medium text-muted-foreground text-xs">{label}</p>
				<code className="block truncate font-mono text-sm">{displayValue}</code>
			</div>
			<div className="flex shrink-0 items-center gap-1.5">{action}</div>
		</div>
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
	const [showSecrets, setShowSecrets] = useState(false);
	const [testing, setTesting] = useState(false);
	const [pingResult, setPingResult] = useState<{
		ok: boolean;
		toolCount?: number;
		latencyMs?: number;
	} | null>(null);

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

	const cursorConfigJson = JSON.stringify({
		url: endpointUrl,
		headers: {
			Authorization: `Bearer ${bearerToken}`,
		},
	});
	const cursorDeepLink = `cursor://anysphere.cursor-deeplink/mcp/install?name=reimbursex&config=${encodeURIComponent(
		typeof window !== "undefined"
			? window.btoa(cursorConfigJson)
			: Buffer.from(cursorConfigJson).toString("base64"),
	)}`;

	const universalSetupPrompt = `Connect to the ReimburseX MCP server at ${endpointUrl} (supports OAuth 2.1 browser authorization — open my default browser to authorize if prompted — or use Authorization: Bearer ${bearerToken}). Once connected, call list_cost_centers and confirm my active workspace "${organizationName}".`;

	async function testMcpConnection() {
		setTesting(true);
		const start = performance.now();
		try {
			const res = await fetch(mcpUrl, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json, text/event-stream",
				},
				body: JSON.stringify({
					jsonrpc: "2.0",
					id: 1,
					method: "tools/list",
					params: {},
				}),
			});
			const latencyMs = Math.round(performance.now() - start);
			const text = await res.text();
			const jsonLine = text
				.split("\n")
				.find((l) => l.startsWith("data:"))
				?.replace(/^data:\s*/, "");
			const parsed = JSON.parse(jsonLine ?? text);
			const toolCount = parsed?.result?.tools?.length ?? 0;
			if (res.ok && toolCount > 0) {
				setPingResult({ ok: true, toolCount, latencyMs });
				toast.success(
					`MCP Online — ${toolCount} tools responded in ${latencyMs}ms`,
				);
			} else {
				setPingResult({ ok: false });
				toast.error("MCP endpoint returned an unexpected response");
			}
		} catch {
			setPingResult({ ok: false });
			toast.error("Could not reach MCP endpoint");
		} finally {
			setTesting(false);
		}
	}

	return (
		<div className="flex flex-1 flex-col">
			<header className="flex h-11 items-center justify-between border-b px-6">
				<div className="flex items-center gap-2">
					<SparklesIcon className="size-4 text-violet-600" />
					<h1 className="font-semibold text-sm">Connect AI (MCP)</h1>
				</div>
				<Badge className="gap-1.5" variant="outline">
					<span className="size-2 rounded-full bg-emerald-500" />
					Streamable HTTP • Zero AI Inside
				</Badge>
			</header>

			<div className="container max-w-5xl space-y-6 py-8">
				{/* Hero Card */}
				<div className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-violet-500/10 via-background to-sky-500/10 p-6">
					<div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
						<div className="space-y-2">
							<div className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-2.5 py-0.5 font-medium text-xs">
								<BotIcon className="size-3.5 text-violet-600" />
								<span>Active Workspace: {organizationName}</span>
								<span className="text-muted-foreground">•</span>
								<span className="text-muted-foreground">{userEmail}</span>
							</div>
							<h2 className="font-bold text-2xl tracking-tight">
								Run ReimburseX from Claude, ChatGPT, or Cursor
							</h2>
							<p className="max-w-2xl text-muted-foreground text-sm">
								Bring your own AI subscription. Your AI assistant reads receipts, checks
								INR club policies, files claims, and runs audits over{" "}
								<strong>Model Context Protocol (MCP)</strong> — with zero AI API keys
								stored in ReimburseX.
							</p>
						</div>
						<div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
							<div className="flex flex-wrap gap-2">
								<a
									className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-background px-3 font-medium text-xs hover:bg-muted"
									href={cursorDeepLink}
								>
									<ExternalLinkIcon className="size-3.5" />
									Add to Cursor (1-Click)
								</a>
								<Button
									disableAnimation
									onClick={async () => {
										await navigator.clipboard.writeText(universalSetupPrompt);
										toast.success("1-Click AI Agent Setup Prompt copied!");
									}}
									size="sm"
									type="button"
									variant="outline"
								>
									<CopyIcon className="size-3.5" />
									Copy 1-Click Agent Prompt
								</Button>
								<Button
									disabled={testing}
									onClick={testMcpConnection}
									size="sm"
									variant="default"
								>
									{testing ? (
										<Loader2Icon className="size-4 animate-spin" />
									) : (
										<ActivityIcon className="size-4" />
									)}
									{testing ? "Testing..." : "Test Live MCP"}
								</Button>
							</div>
							<p className="text-muted-foreground text-xs">
								OAuth 2.1 URL:{" "}
								<code className="font-mono text-foreground">{endpointUrl}</code> (opens
								browser to authorize)
							</p>
							{pingResult?.ok && (
								<span className="inline-flex items-center gap-1 font-medium text-emerald-600 text-xs dark:text-emerald-400">
									<CheckCircle2Icon className="size-3.5" />
									{pingResult.toolCount} tools verified ({pingResult.latencyMs}ms)
								</span>
							)}
						</div>
					</div>
				</div>

				{/* 3-Step Quick Connect Highlights */}
				<div className="grid gap-3 sm:grid-cols-3">
					<div className="rounded-lg border bg-card p-4">
						<p className="font-semibold text-violet-600 text-xs uppercase tracking-wider">
							Step 1 • Copy URL
						</p>
						<p className="mt-1 font-medium text-sm">Add Remote MCP Connector</p>
						<p className="mt-0.5 text-muted-foreground text-xs">
							Paste your personal MCP URL into Claude Custom Connectors or Cursor.
						</p>
					</div>
					<div className="rounded-lg border bg-card p-4">
						<p className="font-semibold text-sky-600 text-xs uppercase tracking-wider">
							Step 2 • Prompt in English
						</p>
						<p className="mt-1 font-medium text-sm">Upload Bill or Describe Spend</p>
						<p className="mt-0.5 text-muted-foreground text-xs">
							Claude extracts ₹ amounts, picks the right club Cost Center, and submits.
						</p>
					</div>
					<div className="rounded-lg border bg-card p-4">
						<p className="font-semibold text-emerald-600 text-xs uppercase tracking-wider">
							Step 3 • Instant Payout
						</p>
						<p className="mt-1 font-medium text-sm">Approve & Pay via UPI QR</p>
						<p className="mt-0.5 text-muted-foreground text-xs">
							Chairman & Treasurer review claims in ReimburseX and settle via UPI.
						</p>
					</div>
				</div>

				{/* Primary Connection */}
				<ConnectionCard
					action={
						<Button
							onClick={() => setShowSecrets((v) => !v)}
							size="sm"
							type="button"
							variant="ghost"
						>
							{showSecrets ? (
								<>
									<EyeOffIcon className="size-3.5" />
									Hide Token
								</>
							) : (
								<>
									<EyeIcon className="size-3.5" />
									Reveal Token
								</>
							)}
						</Button>
					}
					description="Scoped to your active organization & role. Keep this URL private when sharing your screen."
					title="Your Personal MCP Credentials"
				>
					<UrlRow
						action={<CopyButton label="MCP URL" value={mcpUrl} />}
						icon={ExternalLinkIcon}
						label="Streamable HTTP Endpoint (with Auth Token)"
						masked={!showSecrets}
						value={mcpUrl}
					/>
					<UrlRow
						action={<CopyButton label="Bearer Token" value={bearerToken} />}
						icon={KeyIcon}
						label="Bearer Token (for Authorization Header)"
						masked={!showSecrets}
						value={bearerToken}
					/>
				</ConnectionCard>

				{/* Tabs for Config, Demo, Prompts, Tools */}
				<Tabs className="w-full" defaultValue="prompts">
					<TabsList className="gap-1 bg-transparent p-0" variant="line">
						<TabsTrigger className="gap-1.5" value="prompts">
							<SparklesIcon className="size-3.5" />
							Example Prompts
						</TabsTrigger>
						<TabsTrigger className="gap-1.5" value="config">
							<TerminalIcon className="size-3.5" />
							Claude / Cursor JSON
						</TabsTrigger>
						<TabsTrigger className="gap-1.5" value="tools">
							<WrenchIcon className="size-3.5" />
							Available Tools ({TOOLS.length})
						</TabsTrigger>
						<TabsTrigger className="gap-1.5" value="demo">
							<ShieldCheckIcon className="size-3.5" />
							Public Demo URL
						</TabsTrigger>
					</TabsList>

					<TabsContent className="pt-4" value="prompts">
						<Card className="border-border/60">
							<CardContent className="grid gap-3 pt-6">
								{EXAMPLE_PROMPTS.map((item) => (
									<div
										className="flex items-start justify-between gap-4 rounded-lg border bg-muted/20 p-4 transition-colors hover:bg-muted/40"
										key={item.label}
									>
										<div className="min-w-0 space-y-1.5">
											<Badge className="text-[11px]" variant="secondary">
												{item.badge}
											</Badge>
											<p className="font-medium text-sm">{item.label}</p>
											<p className="text-muted-foreground text-xs leading-relaxed">
												"{item.prompt}"
											</p>
										</div>
										<CopyButton label="Prompt" value={item.prompt} />
									</div>
								))}
							</CardContent>
						</Card>
					</TabsContent>

					<TabsContent className="pt-4" value="config">
						<ConnectionCard
							action={<CopyButton label="MCP JSON config" value={jsonConfig} />}
							description={
								<>
									Paste into{" "}
									<code className="font-mono text-xs">claude_desktop_config.json</code>{" "}
									or <code className="font-mono text-xs">.cursor/mcp.json</code>.
								</>
							}
							title="MCP JSON Configuration"
						>
							<CodeBlock>{jsonConfig}</CodeBlock>
						</ConnectionCard>
					</TabsContent>

					<TabsContent className="pt-4" value="tools">
						<Card className="border-border/60">
							<CardContent className="grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-3">
								{TOOLS.map((tool) => (
									<div
										className="flex flex-col justify-between rounded-lg border bg-muted/20 p-3.5"
										key={tool.name}
									>
										<div>
											<div className="flex items-center justify-between gap-2">
												<code className="font-semibold text-primary text-xs">
													{tool.name}
												</code>
												<span
													className={`rounded border px-1.5 py-0.5 font-semibold text-[10px] ${CATEGORY_STYLE[tool.category]}`}
												>
													{tool.category}
												</span>
											</div>
											<p className="mt-1.5 text-muted-foreground text-xs leading-relaxed">
												{tool.desc}
											</p>
										</div>
									</div>
								))}
							</CardContent>
						</Card>
					</TabsContent>

					<TabsContent className="pt-4" value="demo">
						<ConnectionCard
							description={
								<>
									Ready-to-test public endpoint bound to{" "}
									<code className="font-mono text-xs">demo@maheshs.site</code> for
									reviewers & judges. Supports both{" "}
									<code className="font-mono text-xs">?token=demo</code> and{" "}
									<code className="font-mono text-xs">Authorization: Bearer ...</code>.
								</>
							}
							title="Reviewer / Judge Demo MCP Endpoint"
						>
							<UrlRow
								action={<CopyButton label="Demo MCP URL" value={demoMcpUrl} />}
								icon={ExternalLinkIcon}
								label="Demo MCP URL"
								value={demoMcpUrl}
							/>
						</ConnectionCard>
					</TabsContent>
				</Tabs>
			</div>
		</div>
	);
}
