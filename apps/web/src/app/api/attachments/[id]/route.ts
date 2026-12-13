import { NextResponse } from "next/server";
import { isOrganizationAdminRole } from "@/lib/organization";
import { getCurrentSession } from "@/server/better-auth/session";
import { db } from "@/server/db";
import { attachmentPolicy } from "@/server/modules/attachment/attachment.policy";
import { attachmentRepository } from "@/server/modules/attachment/attachment.repository";
import { getFileExtension, getFileFromStorage } from "@/server/storage";

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
	jpg: "image/jpeg",
	jpeg: "image/jpeg",
	png: "image/png",
	gif: "image/gif",
	webp: "image/webp",
	pdf: "application/pdf",
};

export async function GET(
	request: Request,
	context: { params: Promise<{ id: string }> },
) {
	const session = await getCurrentSession();
	if (!session?.user || !session.session.activeOrganizationId) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { id } = await context.params;
	const orgId = session.session.activeOrganizationId;

	const [attachment, member] = await Promise.all([
		attachmentRepository.findById(db, id),
		db.member.findFirst({
			where: { userId: session.user.id, organizationId: orgId },
			select: { role: true },
		}),
	]);

	if (
		!attachment ||
		!member ||
		attachment.expense.report.organizationId !== orgId
	) {
		return NextResponse.json({ error: "Not found" }, { status: 404 });
	}

	try {
		attachmentPolicy.authorize(
			"read",
			{
				userId: session.user.id,
				isOrgAdmin: isOrganizationAdminRole(member.role),
			},
			{ report: attachment.expense.report },
		);
	} catch {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const fileBuffer = await getFileFromStorage(attachment.key);
	if (!fileBuffer) {
		return NextResponse.json(
			{ error: "Attachment file not found in storage" },
			{ status: 404 },
		);
	}

	const url = new URL(request.url);
	const isDownload = url.searchParams.get("download") === "1";
	const ext = getFileExtension(attachment.key);
	const contentType = CONTENT_TYPE_BY_EXT[ext] ?? "application/octet-stream";
	const safeName = attachment.originalName.replace(/["\r\n]/g, "_");

	return new NextResponse(new Uint8Array(fileBuffer), {
		status: 200,
		headers: {
			"Content-Type": contentType,
			"Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${safeName}"`,
			"Cache-Control": "private, max-age=300",
			"X-Content-Type-Options": "nosniff",
			"Content-Security-Policy": "default-src 'none'; img-src 'self'; sandbox",
		},
	});
}
