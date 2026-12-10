import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/env";
import { getCurrentSession } from "@/server/better-auth/session";

const feedbackSchema = z.object({
	message: z.string().trim().min(5).max(2000),
	page: z.string().trim().max(200).optional(),
});

export async function POST(req: Request) {
	if (!env.DEMO_MODE) {
		return NextResponse.json({ error: "Not found" }, { status: 404 });
	}

	const session = await getCurrentSession();
	if (!session?.user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const body = await req.json().catch(() => null);
	const parsed = feedbackSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: "Please enter at least 5 characters of feedback." },
			{ status: 400 },
		);
	}

	try {
		await fetch("https://api.resend.com/emails", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${env.RESEND_API_KEY}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				from: env.EMAIL_FROM,
				to: ["maheshdotwork@gmail.com"],
				subject: `[ReimburseX Beta Feedback] from ${session.user.name}`,
				text: [
					`From: ${session.user.name} <${session.user.email}>`,
					`Page: ${parsed.data.page ?? "unknown"}`,
					"",
					parsed.data.message,
				].join("\n"),
			}),
			signal: AbortSignal.timeout(5000),
		});
	} catch {
		// Non-blocking fallback
	}

	return NextResponse.json({ ok: true });
}
