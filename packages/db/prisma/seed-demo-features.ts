import { createHash } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { createDbClient, PrismaClient } from "../src";

const DEMO_EMAIL = "demo@maheshs.site";

async function main() {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error("DATABASE_URL is required");
	}

	const db = createDbClient(
		() =>
			new PrismaClient({
				adapter: new PrismaPg({ connectionString: databaseUrl }),
			}),
	);

	try {
		const demoUser = await db.user.findUnique({
			where: { email: DEMO_EMAIL },
			select: { id: true, name: true, email: true },
		});

		if (!demoUser) {
			throw new Error(`Demo user ${DEMO_EMAIL} not found`);
		}

		const memberships = await db.member.findMany({
			where: { userId: demoUser.id },
			include: {
				organization: {
					select: {
						id: true,
						name: true,
						slug: true,
						costUnits: {
							orderBy: { createdAt: "asc" },
							take: 3,
							select: { id: true, title: true },
						},
						members: {
							orderBy: { createdAt: "asc" },
							take: 5,
							select: { userId: true, role: true },
						},
					},
				},
			},
		});

		console.log(
			`Found ${memberships.length} organizations for ${demoUser.email}`,
		);

		let usdExpenseSeeded = false;

		for (const membership of memberships) {
			const org = membership.organization;
			const firstCostCenterId = org.costUnits[0]?.id ?? null;
			const secondCostCenterId = org.costUnits[1]?.id ?? firstCostCenterId;
			const studentMember =
				org.members.find((m) => m.userId !== demoUser.id)?.userId ?? demoUser.id;

			// 1. Policy Guardrails v2 (Settings)
			await db.settings.upsert({
				where: { organizationId: org.id },
				create: {
					organizationId: org.id,
					kilometerRate: 12.0,
					dailyFoodAllowance: 800.0,
					receiptRequiredAbove: 500.0,
					enforceBudgetCap: true,
					preventSelfApproval: true,
					autoApproveBelow: 250.0,
					multiLevelAbove: 15000.0,
					categoryCaps: {
						RECEIPT: 25000,
						TRAVEL: 15000,
						FOOD: 5000,
					},
				},
				update: {
					receiptRequiredAbove: 500.0,
					enforceBudgetCap: true,
					preventSelfApproval: true,
					autoApproveBelow: 250.0,
					multiLevelAbove: 15000.0,
					categoryCaps: {
						RECEIPT: 25000,
						TRAVEL: 15000,
						FOOD: 5000,
					},
				},
			});

			// 2. Pre-Spend Requests
			const existingPreSpendCount = await db.preSpendRequest.count({
				where: { organizationId: org.id },
			});
			if (existingPreSpendCount === 0) {
				await db.preSpendRequest.createMany({
					data: [
						{
							organizationId: org.id,
							requesterId: studentMember,
							costCenterId: firstCostCenterId,
							title: `Stage & Sound Equipment Rental — ${org.name}`,
							purpose:
								"Pre-approval for main auditorium PA system, wireless mics, and lighting truss.",
							estimatedAmount: 14500.0,
							currency: "INR",
							status: "PENDING",
						},
						{
							organizationId: org.id,
							requesterId: demoUser.id,
							costCenterId: secondCostCenterId,
							title: "Guest Speaker Flight & Campus Hospitality",
							purpose:
								"Round-trip economy airfare and local cab transfer for keynote speaker.",
							estimatedAmount: 9800.0,
							currency: "INR",
							status: "APPROVED",
							reviewedById: demoUser.id,
							reviewedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
							reviewNote: "Approved within quarterly Cost Center cap.",
						},
						{
							organizationId: org.id,
							requesterId: studentMember,
							costCenterId: firstCostCenterId,
							title: "Event Badges, Lanyards & Backdrop Printing",
							purpose:
								"Pre-approved print vendor order converted to final reimbursement claim.",
							estimatedAmount: 4200.0,
							currency: "INR",
							status: "CONVERTED",
							reviewedById: demoUser.id,
							reviewedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
							reviewNote: "Verified vendor GST invoice and converted.",
						},
					],
				});
			}

			// 3. Developer API Key (sample metadata)
			const existingKeyCount = await db.orgApiKey.count({
				where: { organizationId: org.id },
			});
			if (existingKeyCount === 0) {
				const rawKey = `rx_live_demo_${org.slug.replace(/[^a-z0-9]/gi, "").slice(0, 12)}`;
				const keyHash = createHash("sha256").update(rawKey).digest("hex");
				await db.orgApiKey.create({
					data: {
						organizationId: org.id,
						name: "ERP & Finance Audit Sync",
						keyPrefix: rawKey.slice(0, 16),
						keyHash,
						createdById: demoUser.id,
						lastUsedAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
					},
				});
			}

			// 4. Outbound Webhook Endpoint (sample)
			const existingWebhookCount = await db.orgWebhookEndpoint.count({
				where: { organizationId: org.id },
			});
			if (existingWebhookCount === 0) {
				await db.orgWebhookEndpoint.create({
					data: {
						organizationId: org.id,
						url: "https://hooks.reimbursex.maheshs.tech/demo-audit-sink",
						secret: `whsec_demo_${createHash("sha256").update(org.id).digest("hex").slice(0, 24)}`,
						events: [
							"report.submitted",
							"report.approved",
							"report.paid",
							"prespend.approved",
						],
						active: true,
						lastStatus: 200,
						lastDeliveredAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
					},
				});
			}

			// 5. Multi-currency USD -> INR expense example (once across demo orgs)
			if (!usdExpenseSeeded) {
				const existingUsd = await db.expense.findFirst({
					where: {
						report: { organizationId: org.id },
						originalCurrency: "USD",
					},
				});
				if (existingUsd) {
					usdExpenseSeeded = true;
				} else {
					const targetReport = await db.report.findFirst({
						where: { organizationId: org.id },
						orderBy: { createdAt: "desc" },
						select: { id: true },
					});
					if (targetReport) {
						const now = new Date();
						await db.expense.create({
							data: {
								reportId: targetReport.id,
								type: "RECEIPT",
								description:
									"Vercel & Cloud Tooling Seat License ($49.00 USD @ ₹84.50)",
								originalAmount: 49.0,
								originalCurrency: "USD",
								fxRate: 84.5,
								amount: 4140.5,
								startDate: now,
								endDate: now,
							},
						});
						usdExpenseSeeded = true;
					}
				}
			}

			console.log(`Seeded features for workspace: ${org.name} (${org.slug})`);
		}

		console.log("Demo feature seeding complete.");
	} finally {
		await db.$disconnect();
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
