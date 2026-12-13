import { type Locale, locales } from "@reimbursex/i18n";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/server/better-auth/session";
import { db } from "@/server/db";

const schema = z.object({
	locale: z.enum(locales),
});

export async function POST(req: Request) {
	const body = await req.json().catch(() => null);
	const parsed = schema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json({ error: "Invalid locale" }, { status: 400 });
	}

	const locale: Locale = parsed.data.locale;
	const session = await getCurrentSession();
	if (session?.user) {
		await db.preferences
			.upsert({
				where: { userId: session.user.id },
				update: { locale },
				create: { userId: session.user.id, locale },
			})
			.catch(() => null);
	}

	const res = NextResponse.json({ ok: true, locale });
	res.cookies.set("NEXT_LOCALE", locale, {
		path: "/",
		maxAge: 60 * 60 * 24 * 365,
		sameSite: "lax",
	});
	return res;
}
