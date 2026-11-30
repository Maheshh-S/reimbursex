import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmailer } from "./emailer";

const CONFIG = {
	apiKey: "test-secret-key",
	from: { name: "ReimburseX", email: "noreply@send.maheshs.site" },
	appUrl: "https://staging.maheshs.site",
};

let fetchMock: ReturnType<typeof vi.fn>;

function sentPayload() {
	const [, init] = fetchMock.mock.calls[0] ?? [];
	return JSON.parse(init.body);
}

beforeEach(() => {
	fetchMock = vi.fn(
		() =>
			new Response(
				// Resend returns { id: "..." }
				JSON.stringify({ id: "message-1" }),
				{ status: 200 },
			),
	);
	vi.stubGlobal("fetch", fetchMock);
});

describe("createEmailer", () => {
	it("sends the report-received mail to the reviewer", async () => {
		const result = await createEmailer(CONFIG).sendReportReceived({
			to: "reviewer@example.de",
			title: "Dienstreise Berlin",
			submittedBy: "Markus Müller",
			reportUrl: "https://staging.maheshs.site/admin/reports/report-1",
		});

		expect(result).toEqual({ ok: true, messageIds: ["message-1"] });
		const payload = sentPayload();
		expect(payload.subject).toBe("New expense report submitted");
		expect(payload.to).toEqual(["reviewer@example.de"]);
		expect(payload.from).toBe("ReimburseX <noreply@send.maheshs.site>");
		expect(payload.html).toContain(
			"https://staging.maheshs.site/admin/reports/report-1",
		);
		expect(payload.html).toContain("Markus Müller");
		expect(payload.text.trim()).not.toBe("");
	});

	it("sends the report-submitted confirmation to the owner", async () => {
		await createEmailer(CONFIG).sendReportSubmitted({
			to: "owner@example.de",
			name: "Markus",
			title: "Dienstreise Berlin",
		});

		const payload = sentPayload();
		expect(payload.subject).toBe("Expense report submitted");
		expect(payload.to).toEqual(["owner@example.de"]);
		expect(payload.html).toContain("Dienstreise Berlin");
		expect(payload.text.trim()).not.toBe("");
	});

	it("sends the status-changed mail with the label the caller resolved", async () => {
		await createEmailer(CONFIG).sendStatusChanged({
			to: "owner@example.de",
			name: "Markus",
			title: "Dienstreise Berlin",
			statusLabel: "Angenommen",
			reportUrl: "https://staging.maheshs.site/reports/report-1",
		});

		const payload = sentPayload();
		expect(payload.subject).toBe("Status of your expense report changed");
		expect(payload.html).toContain("Angenommen");
		expect(payload.html).toContain(
			"https://staging.maheshs.site/reports/report-1",
		);
		expect(payload.text.trim()).not.toBe("");
	});

	it("sends the invitation mail with the organization in the subject", async () => {
		await createEmailer(CONFIG).sendOrgInvitation({
			to: "invited@example.de",
			organizationName: "Move e.V.",
			inviterName: "Markus Müller",
			acceptUrl: "https://staging.maheshs.site/accept-invitation/invitation-1",
		});

		const payload = sentPayload();
		expect(payload.subject).toBe("Invitation to Move e.V.");
		expect(payload.html).toContain(
			"https://staging.maheshs.site/accept-invitation/invitation-1",
		);
		expect(payload.html).toContain("Markus Müller");
		expect(payload.text.trim()).not.toBe("");
	});

	it("includes ReimburseX branding and support link in html", async () => {
		await createEmailer(CONFIG).sendReportSubmitted({
			to: "owner@example.de",
			name: "Markus",
			title: "Dienstreise Berlin",
		});

		expect(sentPayload().html).toContain("support@maheshs.site");
	});
});
