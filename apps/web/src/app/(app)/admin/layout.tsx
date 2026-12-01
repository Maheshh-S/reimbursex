import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/consts";
import { isOrganizationAdminRole } from "@/lib/organization";
import { getCurrentSession } from "@/server/better-auth/session";
import { db } from "@/server/db";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
	const session = await getCurrentSession();

	// When the user is not logged in, redirect to the login page
	if (!session) {
		redirect(ROUTES.AUTH);
	}

	const member = await db.member.findFirst({
		where: {
			userId: session.user.id,
			organizationId: session.session.activeOrganizationId ?? "",
		},
		select: {
			role: true,
		},
	});

	if (!member || !isOrganizationAdminRole(member.role)) {
		redirect(ROUTES.USER_DASHBOARD);
	}

	return <>{children}</>;
}
