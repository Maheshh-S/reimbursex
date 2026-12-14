import { AlertTriangleIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { getCurrentSession } from "@/server/better-auth/session";
import { db } from "@/server/db";
import { McpConnectConsentClient } from "./consent-client";

export const dynamic = "force-dynamic";

export default async function McpConnectPage({
	searchParams,
}: {
	searchParams: Promise<{ code?: string }>;
}) {
	const { code } = await searchParams;
	const pairCode = code?.trim().toUpperCase() ?? "";
	const session = await getCurrentSession();

	const connectSession = pairCode
		? await db.mcpConnectSession.findUnique({
				where: { pairCode },
			})
		: null;

	const isExpiredOrInvalid =
		!connectSession ||
		connectSession.expiresAt < new Date() ||
		connectSession.status !== "PENDING";

	let workspaces: Array<{ id: string; name: string; role: string }> = [];
	if (session) {
		const memberships = await db.member.findMany({
			where: { userId: session.user.id },
			include: {
				organization: {
					select: { id: true, name: true },
				},
			},
			orderBy: { createdAt: "asc" },
		});
		workspaces = memberships.map((m) => ({
			id: m.organization.id,
			name: m.organization.name,
			role: m.role,
		}));
	}

	const defaultWorkspaceId =
		workspaces.find((w) => w.id === session?.session.activeOrganizationId)?.id ??
		workspaces[0]?.id ??
		"";

	return (
		<main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
			<div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm">
				<div className="mb-5 flex items-center gap-2.5">
					<div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
						<SparklesIcon className="size-5" />
					</div>
					<div>
						<h1 className="font-semibold text-base">
							Connect AI Agent to ReimburseX
						</h1>
						<p className="text-muted-foreground text-xs">
							Universal Browser Device Authorization
						</p>
					</div>
				</div>

				{!pairCode || isExpiredOrInvalid ? (
					<div className="space-y-4">
						<div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm">
							<AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
							<div className="space-y-1">
								<p className="font-medium text-foreground">
									{!pairCode
										? "Missing Pairing Code"
										: connectSession?.status === "AUTHORIZED" ||
												connectSession?.status === "CONSUMED"
											? "Pairing Code Already Used"
											: "Pairing Session Expired"}
								</p>
								<p className="text-muted-foreground text-xs">
									Ask your AI agent to start a fresh connection via{" "}
									<code className="font-mono">/api/mcp/connect/start</code>, or copy the
									1-click prompt from the MCP page.
								</p>
							</div>
						</div>
						<Link
							className="inline-flex h-9 w-full items-center justify-center rounded-md border bg-background px-4 font-medium text-sm hover:bg-muted"
							href="/mcp"
						>
							Go to Connect AI (MCP)
						</Link>
					</div>
				) : !session ? (
					<div className="space-y-4">
						<p className="text-muted-foreground text-sm">
							Sign in to ReimburseX to authorize pairing code{" "}
							<span className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-foreground text-xs">
								{pairCode}
							</span>
							.
						</p>
						<Link
							className="inline-flex h-9 w-full items-center justify-center rounded-md bg-primary px-4 font-medium text-primary-foreground text-sm hover:bg-primary/90"
							href="/auth"
						>
							Sign in to Continue
						</Link>
						<p className="text-center text-muted-foreground text-xs">
							After signing in, refresh this page to approve your AI agent.
						</p>
					</div>
				) : workspaces.length === 0 ? (
					<div className="space-y-4">
						<p className="text-muted-foreground text-sm">
							Your account does not belong to any workspace yet. Create or join an
							organization first.
						</p>
						<Link
							className="inline-flex h-9 w-full items-center justify-center rounded-md bg-primary px-4 font-medium text-primary-foreground text-sm hover:bg-primary/90"
							href="/onboarding"
						>
							Create Workspace
						</Link>
					</div>
				) : (
					<McpConnectConsentClient
						defaultWorkspaceId={defaultWorkspaceId}
						pairCode={pairCode}
						userEmail={session.user.email}
						userName={session.user.name}
						workspaces={workspaces}
					/>
				)}
			</div>
		</main>
	);
}
