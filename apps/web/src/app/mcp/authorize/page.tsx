import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/routes";
import { getCurrentSession } from "@/server/better-auth/session";
import { db } from "@/server/db";

export default async function McpOAuthAuthorizePage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const params = await searchParams;
	const str = (key: string) => {
		const v = params[key];
		return typeof v === "string" ? v : "";
	};

	const clientId = str("client_id") || "mcp-client";
	const redirectUri = str("redirect_uri");
	const state = str("state");
	const codeChallenge = str("code_challenge");
	const codeChallengeMethod = str("code_challenge_method") || "S256";

	const session = await getCurrentSession();
	if (!session?.user) {
		const returnQuery = new URLSearchParams({
			client_id: clientId,
			redirect_uri: redirectUri,
			state,
			code_challenge: codeChallenge,
			code_challenge_method: codeChallengeMethod,
		}).toString();
		redirect(
			`${ROUTES.AUTH()}?next=${encodeURIComponent(`/mcp/authorize?${returnQuery}`)}`,
		);
	}

	const orgId = session.session.activeOrganizationId;
	if (!orgId) {
		redirect(ROUTES.ONBOARDING());
	}

	const org = await db.organization.findUnique({
		where: { id: orgId },
		select: { name: true },
	});

	if (!redirectUri || !codeChallenge) {
		return (
			<div className="mx-auto max-w-md px-6 py-20 text-center">
				<h1 className="font-bold text-xl">Invalid OAuth Request</h1>
				<p className="mt-2 text-muted-foreground text-sm">
					Missing <code>redirect_uri</code> or PKCE <code>code_challenge</code>.
				</p>
			</div>
		);
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
			<div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm">
				<div className="text-muted-foreground text-xs uppercase tracking-wider">
					ReimburseX MCP Authorization
				</div>
				<h1 className="mt-2 font-bold text-xl tracking-tight">
					Authorize AI Agent Access
				</h1>
				<p className="mt-2 text-muted-foreground text-sm">
					An external AI client (<strong>{clientId}</strong>) is requesting
					permission to access your ReimburseX workspace via MCP.
				</p>

				<div className="mt-5 space-y-2 rounded-xl border bg-muted/30 p-4 text-xs">
					<div className="flex justify-between">
						<span className="text-muted-foreground">Account</span>
						<span className="font-medium">{session.user.email}</span>
					</div>
					<div className="flex justify-between">
						<span className="text-muted-foreground">Organization</span>
						<span className="font-medium">{org?.name ?? orgId}</span>
					</div>
					<div className="flex justify-between">
						<span className="text-muted-foreground">Permissions</span>
						<span className="font-medium">13 Typed MCP Tools</span>
					</div>
				</div>

				<form
					action="/api/mcp/oauth/authorize"
					className="mt-6 flex gap-3"
					method="POST"
				>
					<input name="client_id" type="hidden" value={clientId} />
					<input name="redirect_uri" type="hidden" value={redirectUri} />
					<input name="state" type="hidden" value={state} />
					<input name="code_challenge" type="hidden" value={codeChallenge} />
					<button
						className="flex-1 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground text-sm hover:bg-primary/90"
						type="submit"
					>
						Authorize &amp; Connect
					</button>
					<a
						className="rounded-lg border px-4 py-2.5 font-medium text-sm hover:bg-muted"
						href={ROUTES.MCP()}
					>
						Cancel
					</a>
				</form>
			</div>
		</div>
	);
}
