#!/usr/bin/env node
/**
 * seed-demo-user.mjs
 *
 * Seeds the demo user (demo@maheshs.site / Demo@1234567) AND realistic Indian
 * demo organization, cost centers, encrypted banking/UPI details, and expense
 * reports across all statuses in INR (₹).
 *
 * Run from project root:
 *   bun scripts/seed-demo-user.mjs
 */

import { createCipheriv, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadEnv(path) {
	try {
		const text = readFileSync(path, "utf-8");
		for (const line of text.split("\n")) {
			const trimmed = line.trim();
			if (!trimmed || trimmed.startsWith("#")) continue;
			const eq = trimmed.indexOf("=");
			if (eq === -1) continue;
			const key = trimmed.slice(0, eq).trim();
			let val = trimmed.slice(eq + 1).trim();
			if (
				(val.startsWith('"') && val.endsWith('"')) ||
				(val.startsWith("'") && val.endsWith("'"))
			) {
				val = val.slice(1, -1);
			}
			if (!process.env[key]) process.env[key] = val;
		}
	} catch {
		// ignore missing
	}
}

loadEnv(resolve(__dirname, "../packages/db/.env"));
loadEnv(resolve(__dirname, "../apps/web/.env"));

const DATABASE_URL = process.env.DATABASE_URL;
const SECRET_ENCRYPTION_KEY = process.env.SECRET_ENCRYPTION_KEY;

if (!DATABASE_URL || DATABASE_URL.includes("PASTE_YOUR")) {
	console.error("❌  DATABASE_URL is not set. Fill in packages/db/.env first.");
	process.exit(1);
}

function encryptValue(plaintext, base64Key) {
	const key = Buffer.from(base64Key, "base64");
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", key, iv);
	const encrypted = Buffer.concat([
		cipher.update(plaintext, "utf8"),
		cipher.final(),
	]);
	const authTag = cipher.getAuthTag();
	return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

let pg;
try {
	({ default: pg } = await import(
		resolve(__dirname, "../apps/web/node_modules/pg/lib/index.js")
	));
} catch {
	try {
		({ default: pg } = await import("pg"));
	} catch {
		console.error("❌  pg package not found.");
		process.exit(1);
	}
}

let hashPassword;
try {
	({ hashPassword } = await import(
		resolve(
			__dirname,
			"../apps/web/node_modules/better-auth/dist/crypto/password.mjs",
		)
	));
} catch {
	({ hashPassword } = await import("better-auth/crypto"));
}

const DEMO_EMAIL = "demo@maheshs.site";
const DEMO_PASSWORD = "Demo@1234567";
const DEMO_NAME = "Mahesh Sharma";
const DEMO_ORG_SLUG = "reimbursex-india";
const DEMO_ORG_NAME = "ReimburseX India";

const client = new pg.Client({
	connectionString: DATABASE_URL,
	ssl: { rejectUnauthorized: false },
});

try {
	await client.connect();
	console.log("✅  Connected to Neon database");

	const now = new Date();
	const daysAgo = (d) => new Date(now.getTime() - d * 86400_000).toISOString();

	// ── 1. Demo User ──────────────────────────────────────────────────
	const existingUser = await client.query(
		'SELECT id FROM "user" WHERE email = $1',
		[DEMO_EMAIL],
	);
	let userId;

	if (existingUser.rows.length > 0) {
		userId = existingUser.rows[0].id;
		await client.query(
			`UPDATE "user" SET name = $1, "emailVerified" = true, "updatedAt" = $2 WHERE id = $3`,
			[DEMO_NAME, now.toISOString(), userId],
		);
		console.log(`ℹ️   Demo user exists (id: ${userId}) — refreshed profile`);
	} else {
		userId = randomUUID();
		await client.query(
			`INSERT INTO "user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, true, null, $4, $4)`,
			[userId, DEMO_NAME, DEMO_EMAIL, now.toISOString()],
		);
		console.log(`✅  Created demo user: ${DEMO_EMAIL}`);
	}

	await client.query(
		`INSERT INTO "preferences" (id, "userId", notifications, locale)
     VALUES ($1, $2, 'ALL', 'en')
     ON CONFLICT ("userId") DO UPDATE SET locale = 'en'`,
		[randomUUID(), userId],
	);

	await client.query(
		`INSERT INTO "legal_acceptance" (id, "userId", "releaseVersion", "acceptanceType", "documentVersions", "acceptedAt")
     VALUES ($1, $2, '1', 'IMPLICIT_ON_SIGNUP', '1', $3)
     ON CONFLICT DO NOTHING`,
		[randomUUID(), userId, now.toISOString()],
	);

	const passwordHash = await hashPassword(DEMO_PASSWORD);
	const existingAccount = await client.query(
		`SELECT id FROM "account" WHERE "userId" = $1 AND "providerId" = 'credential'`,
		[userId],
	);
	if (existingAccount.rows.length > 0) {
		await client.query(
			`UPDATE "account" SET password = $1, "updatedAt" = $2 WHERE id = $3`,
			[passwordHash, now.toISOString(), existingAccount.rows[0].id],
		);
	} else {
		await client.query(
			`INSERT INTO "account" (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
       VALUES ($1, $2, 'credential', $3, $4, $5, $5)`,
			[randomUUID(), DEMO_EMAIL, userId, passwordHash, now.toISOString()],
		);
	}
	console.log("✅  Password synced via Better Auth hasher");

	// ── 2. Organization & Membership ──────────────────────────────────
	const existingOrg = await client.query(
		`SELECT id FROM "organization" WHERE slug = $1`,
		[DEMO_ORG_SLUG],
	);
	let orgId;
	if (existingOrg.rows.length > 0) {
		orgId = existingOrg.rows[0].id;
		console.log(`ℹ️   Demo organization already exists (id: ${orgId})`);
	} else {
		orgId = randomUUID();
		await client.query(
			`INSERT INTO "organization" (id, name, slug, "createdAt", "reportCounter", "billingEnforced")
       VALUES ($1, $2, $3, $4, 6, false)`,
			[orgId, DEMO_ORG_NAME, DEMO_ORG_SLUG, daysAgo(45)],
		);
		console.log(`✅  Created organization: ${DEMO_ORG_NAME}`);
	}

	await client.query(
		`INSERT INTO "member" (id, "userId", "organizationId", role, "createdAt")
     VALUES ($1, $2, $3, 'owner', $4)
     ON CONFLICT ("userId", "organizationId") DO UPDATE SET role = 'owner'`,
		[randomUUID(), userId, orgId, daysAgo(45)],
	);

	await client.query(
		`UPDATE "user" SET "lastActiveOrganizationId" = $1 WHERE id = $2`,
		[orgId, userId],
	);

	await client.query(
		`INSERT INTO "settings" (id, "organizationId", "kilometerRate", "reviewerEmail", "dailyFoodAllowance", "breakfastDeduction", "lunchDeduction", "dinnerDeduction", "createdAt", "updatedAt")
     VALUES ($1, $2, 12.00, 'finance@maheshs.site', 800.00, 150.00, 300.00, 350.00, $3, $3)
     ON CONFLICT ("organizationId") DO NOTHING`,
		[randomUUID(), orgId, now.toISOString()],
	);

	// ── 3. Cost Center Groups & Cost Centers ──────────────────────────
	const groupCoreId = randomUUID();
	const groupTravelId = randomUUID();
	await client.query(
		`INSERT INTO "cost_unit_group" (id, title, "organizationId", "createdAt", "updatedAt")
     VALUES ($1, 'Core Operations', $2, $3, $3), ($4, 'Travel & Client Outreach', $2, $3, $3)
     ON CONFLICT ("organizationId", title) DO NOTHING`,
		[groupCoreId, orgId, now.toISOString(), groupTravelId],
	);
	const groupsRes = await client.query(
		`SELECT id, title FROM "cost_unit_group" WHERE "organizationId" = $1`,
		[orgId],
	);
	const grpMap = Object.fromEntries(groupsRes.rows.map((r) => [r.title, r.id]));

	const costUnitsSeed = [
		{
			tag: "ENG-01",
			title: "Engineering & Cloud",
			color: "BLUE",
			grp: "Core Operations",
			examples: ["AWS / Neon billing", "Dev tools & domains"],
		},
		{
			tag: "TRV-02",
			title: "Client Travel & Conveyance",
			color: "AMBER",
			grp: "Travel & Client Outreach",
			examples: ["Bengaluru-Mumbai flight", "Intercity cab & mileage"],
		},
		{
			tag: "MKT-03",
			title: "Team Events & Meetups",
			color: "EMERALD",
			grp: "Travel & Client Outreach",
			examples: ["Tech meetup snacks", "Campus hackathon booth"],
		},
		{
			tag: "OPS-04",
			title: "Office & Hardware",
			color: "VIOLET",
			grp: "Core Operations",
			examples: ["Stationery", "Peripherals & cables"],
		},
	];

	for (const cu of costUnitsSeed) {
		await client.query(
			`INSERT INTO "cost_unit" (id, tag, title, examples, "organizationId", status, color, "costUnitGroupId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, $7, $8, $8)
       ON CONFLICT ("organizationId", tag) DO NOTHING`,
			[
				randomUUID(),
				cu.tag,
				cu.title,
				cu.examples,
				orgId,
				cu.color,
				grpMap[cu.grp] ?? null,
				now.toISOString(),
			],
		);
	}
	const cuRes = await client.query(
		`SELECT id, tag FROM "cost_unit" WHERE "organizationId" = $1`,
		[orgId],
	);
	const cuMap = Object.fromEntries(cuRes.rows.map((r) => [r.tag, r.id]));

	// ── 4. Encrypted Indian Banking / UPI Details ─────────────────────
	let bankId;
	const existingBanks = await client.query(
		`SELECT id FROM "banking_details" WHERE "userId" = $1`,
		[userId],
	);
	if (existingBanks.rows.length > 0) {
		bankId = existingBanks.rows[0].id;
	} else if (SECRET_ENCRYPTION_KEY) {
		bankId = randomUUID();
		const encUpi = encryptValue("maheshh06@ybl", SECRET_ENCRYPTION_KEY);
		const encName = encryptValue(DEMO_NAME, SECRET_ENCRYPTION_KEY);
		await client.query(
			`INSERT INTO "banking_details" (id, title, iban, "fullName", "userId", "createdAt", "updatedAt")
       VALUES ($1, 'HDFC Primary UPI', $2, $3, $4, $5, $5)`,
			[bankId, encUpi, encName, userId, now.toISOString()],
		);

		const bankId2 = randomUUID();
		const encAcct = encryptValue(
			"50100482910421 / HDFC0001234",
			SECRET_ENCRYPTION_KEY,
		);
		await client.query(
			`INSERT INTO "banking_details" (id, title, iban, "fullName", "userId", "createdAt", "updatedAt")
       VALUES ($1, 'HDFC Salary Account', $2, $3, $4, $5, $5)`,
			[bankId2, encAcct, encName, userId, now.toISOString()],
		);
		console.log("✅  Created encrypted Indian UPI & Bank Account details");
	}

	// ── 5. Sample Indian Expense Reports (if none exist yet) ──────────
	const existingReports = await client.query(
		`SELECT id FROM "report" WHERE "organizationId" = $1`,
		[orgId],
	);

	if (existingReports.rows.length === 0 && cuMap["TRV-02"]) {
		const reportsSeed = [
			{
				tag: 1,
				title: "Bengaluru to Mumbai Client Pitch",
				desc: "Two-day client workshop in Bandra Kurla Complex, Mumbai.",
				status: "PAID",
				paidAt: daysAgo(12),
				createdAt: daysAgo(20),
				cu: "TRV-02",
				expenses: [
					{
						type: "RECEIPT",
						desc: "IndiGo Return Flight BLR-BOM",
						amount: 8450.0,
						start: daysAgo(22),
						end: daysAgo(22),
					},
					{
						type: "FOOD",
						desc: "Client visit meal per diem (2 days)",
						amount: 1450.0,
						start: daysAgo(22),
						end: daysAgo(21),
						food: { days: 2, bf: 1, lu: 0, di: 0 },
					},
				],
			},
			{
				tag: 2,
				title: "Mysuru Tech Campus Drive",
				desc: "Road trip to Mysuru engineering campus for product demo.",
				status: "ACCEPTED",
				paidAt: null,
				createdAt: daysAgo(9),
				cu: "TRV-02",
				expenses: [
					{
						type: "TRAVEL",
						desc: "Personal car round-trip mileage",
						amount: 3480.0,
						start: daysAgo(10),
						end: daysAgo(10),
						travel: { from: "Bengaluru", to: "Mysuru", km: 290 },
					},
					{
						type: "RECEIPT",
						desc: "Toll & highway parking receipts",
						amount: 420.0,
						start: daysAgo(10),
						end: daysAgo(10),
					},
				],
			},
			{
				tag: 3,
				title: "Cloud Infrastructure & Domain Renewal",
				desc: "Annual domain and email hosting charges for maheshs.site.",
				status: "PENDING_APPROVAL",
				paidAt: null,
				createdAt: daysAgo(4),
				cu: "ENG-01",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Domain renewal (.site) + DNS",
						amount: 1899.0,
						start: daysAgo(5),
						end: daysAgo(5),
					},
					{
						type: "RECEIPT",
						desc: "Cloud PostgreSQL & S3 storage add-on",
						amount: 1250.0,
						start: daysAgo(4),
						end: daysAgo(4),
					},
				],
			},
			{
				tag: 4,
				title: "Indiranagar Team Sprint Lunch",
				desc: "Quarterly engineering sprint retrospective lunch.",
				status: "NEEDS_REVISION",
				paidAt: null,
				createdAt: daysAgo(6),
				cu: "MKT-03",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Team lunch bill (6 members)",
						amount: 4680.0,
						start: daysAgo(7),
						end: daysAgo(7),
					},
				],
			},
			{
				tag: 5,
				title: "USB-C Hub & Monitor Cable",
				desc: "Workstation accessories for Bengaluru office desk.",
				status: "DRAFT",
				paidAt: null,
				createdAt: daysAgo(1),
				cu: "OPS-04",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Anker USB-C 7-in-1 Hub (Amazon India)",
						amount: 2499.0,
						start: daysAgo(1),
						end: daysAgo(1),
					},
				],
			},
			{
				tag: 6,
				title: "Duplicate Cab Claim (Airport)",
				desc: "Already reimbursed in previous cycle.",
				status: "REJECTED",
				paidAt: null,
				createdAt: daysAgo(15),
				cu: "TRV-02",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Uber Premier to Kempegowda Airport",
						amount: 1180.0,
						start: daysAgo(16),
						end: daysAgo(16),
					},
				],
			},
		];

		const encUpi = SECRET_ENCRYPTION_KEY
			? encryptValue("maheshh06@ybl", SECRET_ENCRYPTION_KEY)
			: "maheshh06@ybl";
		const encName = SECRET_ENCRYPTION_KEY
			? encryptValue(DEMO_NAME, SECRET_ENCRYPTION_KEY)
			: DEMO_NAME;

		for (const r of reportsSeed) {
			const reportId = randomUUID();
			await client.query(
				`INSERT INTO "report" (id, tag, title, description, status, "paidAt", "organizationId", "costUnitId", "ownerId", "bankingDetailsId", "createdAt", "lastUpdatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)`,
				[
					reportId,
					r.tag,
					r.title,
					r.desc,
					r.status,
					r.paidAt,
					orgId,
					cuMap[r.cu],
					userId,
					bankId ?? null,
					r.createdAt,
				],
			);

			if (r.status !== "DRAFT") {
				await client.query(
					`INSERT INTO "report_banking_snapshot" (id, "reportId", iban, "fullName", "createdAt")
           VALUES ($1, $2, $3, $4, $5)`,
					[randomUUID(), reportId, encUpi, encName, r.createdAt],
				);
			}

			for (const exp of r.expenses) {
				const expId = randomUUID();
				await client.query(
					`INSERT INTO "expense" (id, description, amount, "startDate", "endDate", type, "reportId")
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
					[expId, exp.desc, exp.amount, exp.start, exp.end, exp.type, reportId],
				);

				if (exp.travel) {
					await client.query(
						`INSERT INTO "travel_expense_detail" (id, "expenseId", "from", "to", distance)
             VALUES ($1, $2, $3, $4, $5)`,
						[randomUUID(), expId, exp.travel.from, exp.travel.to, exp.travel.km],
					);
				}
				if (exp.food) {
					await client.query(
						`INSERT INTO "food_expense_detail" (id, "expenseId", days, "breakfastDeduction", "lunchDeduction", "dinnerDeduction")
             VALUES ($1, $2, $3, $4, $5, $6)`,
						[
							randomUUID(),
							expId,
							exp.food.days,
							exp.food.bf,
							exp.food.lu,
							exp.food.di,
						],
					);
				}
			}
		}
		console.log(
			"✅  Seeded 6 realistic Indian expense reports (INR ₹) across all statuses",
		);
	} else {
		console.log("ℹ️   Sample reports already exist — skipping");
	}

	console.log("\n🎉  ReimburseX demo environment is ready!");
	console.log(`    Email:    ${DEMO_EMAIL}`);
	console.log(`    Password: ${DEMO_PASSWORD}`);
} catch (err) {
	console.error("❌  Error:", err.message);
	process.exit(1);
} finally {
	await client.end();
}
