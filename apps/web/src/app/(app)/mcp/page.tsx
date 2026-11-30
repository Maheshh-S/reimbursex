import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/routes";
import { McpConnectView } from "@/modules/mcp/components/mcp-connect-view";
import { getCurrentSession } from "@/server/better-auth/session";
import { db } from "@/server/db";
import { createMcpToken } from "@/server/mcp/auth";

export default async function McpPage() {
	const session = await getCurrentSession();
	if (!session?.user) {
		redirect(ROUTES.AUTH());
	}

	const orgId = session.session.activeOrganizationId;
	if (!orgId) {
		redirect(ROUTES.ONBOARDING());
	}

	const org = await db.organization.findUnique({
		where: { id: orgId },
		select: { name: true },
	});

	const hdrs = await headers();
	const host =
		hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
	const proto =
		hdrs.get("x-forwarded-proto") ??
		(host.startsWith("localhost") || host.startsWith("127.0.0.1")
			? "http"
			: "https");

	const origin = `${proto}://${host}`;
	const endpointUrl = `${origin}/api/mcp`;
	const token = createMcpToken(session.user.id, orgId);
	const mcpUrl = `${endpointUrl}?token=${encodeURIComponent(token)}`;
	const demoMcpUrl = `${endpointUrl}?token=demo`;

	return (
		<McpConnectView
			bearerToken={token}
			demoMcpUrl={demoMcpUrl}
			endpointUrl={endpointUrl}
			mcpUrl={mcpUrl}
			organizationName={org?.name ?? "Your Organization"}
			userEmail={session.user.email}
		/>
	);
}
