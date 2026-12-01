#!/usr/bin/env node
/**
 * seed-demo-user.mjs
 *
 * Seeds the VVIET College Clubs ReimburseX ecosystem + ReimburseX India (4th org):
 *   - 2 College Administrators in all 3 clubs:
 *       * Chairman (owner): demo@maheshs.site / Demo@1234567
 *       * Treasurer (admin): treasurer@vviet.edu.in / Treasurer@1234
 *   - 3 Club Organizations:
 *       1. Vistara — College Fest (vistara-vviet)
 *       2. Gravviety — Cultural Club (gravviety-vviet)
 *       3. GDGoC VVIET (gdgoc-vviet)
 *     + ReimburseX India (reimbursex-india) kept as the 4th org
 *   - Multiple seeded students (Student@1234) + user's 3 Gmail accounts
 *   - Cost Center Groups & Cost Centers per club
 *   - Realistic INR expense reports with real Indian bill/invoice images
 *     uploaded to Neon S3 Object Storage.
 *
 * Run from project root:
 *   bun scripts/seed-demo-user.mjs [--reset]
 */

import { createCipheriv, randomBytes, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RESET_CLUBS = process.argv.includes("--reset");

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
	({ default: pg } = await import("pg"));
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

let PutObjectCommand, S3Client;
try {
	({ PutObjectCommand, S3Client } = await import(
		resolve(
			__dirname,
			"../apps/web/node_modules/@aws-sdk/client-s3/dist-cjs/index.js",
		)
	));
} catch {
	({ PutObjectCommand, S3Client } = await import("@aws-sdk/client-s3"));
}

function buildS3Client() {
	const host = process.env.STORAGE_HOST;
	const bucket = process.env.STORAGE_BUCKET;
	const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
	const secretAccessKey = process.env.STORAGE_ACCESS_KEY;
	if (!host || !bucket || !accessKeyId || !secretAccessKey) {
		console.warn("⚠️  STORAGE_* env vars missing — skipping S3 bill uploads.");
		return { s3: null, bucket: null };
	}
	const secure = process.env.STORAGE_SECURE !== "false";
	const forcePathStyle = process.env.STORAGE_FORCE_PATH_STYLE === "true";
	const hostname = host.replace(/^https?:\/\//, "");
	const endpoint = `${secure ? "https" : "http"}://${hostname}`;
	const s3 = new S3Client({
		region: process.env.STORAGE_REGION || "auto",
		endpoint,
		forcePathStyle,
		credentials: { accessKeyId, secretAccessKey },
	});
	return { s3, bucket };
}

const MIME_BY_EXT = {
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".png": "image/png",
	".webp": "image/webp",
	".pdf": "application/pdf",
};

const RECEIPTS_DIR = resolve(__dirname, "assets/receipts");

async function uploadReceiptToS3(s3, bucket, orgId, localFile, originalName) {
	if (!s3 || !bucket) return null;
	const fullPath = resolve(RECEIPTS_DIR, localFile);
	if (!existsSync(fullPath)) {
		console.warn(`⚠️  Missing receipt asset: ${fullPath}`);
		return null;
	}
	const buffer = readFileSync(fullPath);
	const ext = extname(localFile).toLowerCase() || ".jpg";
	const key = `attachment/${orgId}/${randomUUID()}${ext}`;
	const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";

	await s3.send(
		new PutObjectCommand({
			Bucket: bucket,
			Key: key,
			Body: buffer,
			ContentType: contentType,
			ContentLength: buffer.length,
		}),
	);
	return {
		key,
		size: buffer.length,
		originalName: originalName || localFile,
	};
}

const now = new Date();
const daysAgo = (d) => new Date(now.getTime() - d * 86400_000).toISOString();

async function ensureUser(client, spec) {
	const existing = await client.query('SELECT id FROM "user" WHERE email = $1', [
		spec.email,
	]);
	let userId;
	if (existing.rows.length > 0) {
		userId = existing.rows[0].id;
		await client.query(
			`UPDATE "user" SET name = $1, "emailVerified" = true, "updatedAt" = $2 WHERE id = $3`,
			[spec.name, now.toISOString(), userId],
		);
	} else {
		userId = randomUUID();
		await client.query(
			`INSERT INTO "user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, true, null, $4, $4)`,
			[userId, spec.name, spec.email, now.toISOString()],
		);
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

	const passwordHash = await hashPassword(spec.password);
	const existingAcct = await client.query(
		`SELECT id FROM "account" WHERE "userId" = $1 AND "providerId" = 'credential'`,
		[userId],
	);
	if (existingAcct.rows.length > 0) {
		await client.query(
			`UPDATE "account" SET password = $1, "updatedAt" = $2 WHERE id = $3`,
			[passwordHash, now.toISOString(), existingAcct.rows[0].id],
		);
	} else {
		await client.query(
			`INSERT INTO "account" (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
       VALUES ($1, $2, 'credential', $3, $4, $5, $5)`,
			[randomUUID(), spec.email, userId, passwordHash, now.toISOString()],
		);
	}

	let bankId = null;
	const existingBanks = await client.query(
		`SELECT id FROM "banking_details" WHERE "userId" = $1 ORDER BY "createdAt" ASC`,
		[userId],
	);
	const encUpi = SECRET_ENCRYPTION_KEY
		? encryptValue(spec.upiId, SECRET_ENCRYPTION_KEY)
		: spec.upiId;
	const encName = SECRET_ENCRYPTION_KEY
		? encryptValue(spec.name, SECRET_ENCRYPTION_KEY)
		: spec.name;

	if (existingBanks.rows.length > 0) {
		bankId = existingBanks.rows[0].id;
	} else if (SECRET_ENCRYPTION_KEY) {
		bankId = randomUUID();
		await client.query(
			`INSERT INTO "banking_details" (id, title, iban, "fullName", "userId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $6)`,
			[
				bankId,
				spec.bankTitle || "Primary UPI",
				encUpi,
				encName,
				userId,
				now.toISOString(),
			],
		);
		if (spec.accountIfsc) {
			const encAcct = encryptValue(spec.accountIfsc, SECRET_ENCRYPTION_KEY);
			await client.query(
				`INSERT INTO "banking_details" (id, title, iban, "fullName", "userId", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $6)`,
				[
					randomUUID(),
					"Bank Account (IFSC)",
					encAcct,
					encName,
					userId,
					now.toISOString(),
				],
			);
		}
	}

	return { userId, bankId, encUpi, encName };
}

async function ensureOrganization(client, orgSpec) {
	if (RESET_CLUBS && orgSpec.slug !== "reimbursex-india") {
		await client.query(`DELETE FROM "organization" WHERE slug = $1`, [
			orgSpec.slug,
		]);
	}
	const existing = await client.query(
		`SELECT id FROM "organization" WHERE slug = $1`,
		[orgSpec.slug],
	);
	let orgId;
	if (existing.rows.length > 0) {
		orgId = existing.rows[0].id;
		await client.query(`UPDATE "organization" SET name = $1 WHERE id = $2`, [
			orgSpec.name,
			orgId,
		]);
	} else {
		orgId = randomUUID();
		await client.query(
			`INSERT INTO "organization" (id, name, slug, "createdAt", "reportCounter", "billingEnforced")
       VALUES ($1, $2, $3, $4, $5, false)`,
			[
				orgId,
				orgSpec.name,
				orgSpec.slug,
				daysAgo(45),
				orgSpec.reports?.length ?? 0,
			],
		);
	}

	await client.query(
		`INSERT INTO "settings" (id, "organizationId", "kilometerRate", "reviewerEmail", "dailyFoodAllowance", "breakfastDeduction", "lunchDeduction", "dinnerDeduction", "createdAt", "updatedAt")
     VALUES ($1, $2, 12.00, $3, 800.00, 150.00, 300.00, 350.00, $4, $4)
     ON CONFLICT ("organizationId") DO UPDATE SET "reviewerEmail" = EXCLUDED."reviewerEmail"`,
		[randomUUID(), orgId, orgSpec.reviewerEmail, now.toISOString()],
	);

	return orgId;
}

async function ensureMember(client, userId, orgId, role) {
	await client.query(
		`INSERT INTO "member" (id, "userId", "organizationId", role, "createdAt")
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT ("userId", "organizationId") DO UPDATE SET role = EXCLUDED.role`,
		[randomUUID(), userId, orgId, role, daysAgo(40)],
	);
}

const ADMIN_PASS_DEMO = "Demo@1234567";
const TREASURER_PASS = "Treasurer@1234";
const STUDENT_PASS = "Student@1234";

const USERS_SPEC = {
	chairman: {
		name: "Mahesh Sharma",
		email: "demo@maheshs.site",
		password: ADMIN_PASS_DEMO,
		upiId: "maheshh06@ybl",
		bankTitle: "HDFC Primary UPI",
		accountIfsc: "50100482910421 / HDFC0001234",
	},
	treasurer: {
		name: "Dr. Rajesh Kulkarni",
		email: "treasurer@vviet.edu.in",
		password: TREASURER_PASS,
		upiId: "treasurer.vviet@oksbi",
		bankTitle: "SBI VVIET Finance UPI",
		accountIfsc: "30981245670 / SBIN0040211",
	},
	ananya: {
		name: "Ananya Rao",
		email: "ananya.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "ananya.rao@okicici",
		bankTitle: "ICICI Student UPI",
		accountIfsc: "623401982341 / ICIC0000412",
	},
	rohan: {
		name: "Rohan Deshmukh",
		email: "rohan.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "rohan.d@ybl",
		bankTitle: "PhonePe HDFC UPI",
		accountIfsc: "501003918274 / HDFC0001822",
	},
	karthik: {
		name: "Karthik Hegde",
		email: "dev3mahesh@gmail.com",
		password: STUDENT_PASS,
		upiId: "karthik.hegde@okaxis",
		bankTitle: "Axis GPay UPI",
	},
	meera: {
		name: "Meera Nair",
		email: "meera.gravviety@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "meeranair@okhdfcbank",
		bankTitle: "HDFC Cultural UPI",
		accountIfsc: "501007728190 / HDFC0000912",
	},
	kabir: {
		name: "Kabir Verma",
		email: "kabir.gravviety@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "kabirv@ybl",
		bankTitle: "PhonePe SBI UPI",
	},
	pranav: {
		name: "Pranav Kulkarni",
		email: "dev4mahesh@gmail.com",
		password: STUDENT_PASS,
		upiId: "pranav.k@oksbi",
		bankTitle: "SBI YONO UPI",
	},
	aditya: {
		name: "Aditya Gowda",
		email: "aditya.gdgoc@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "aditya.gowda@oksbi",
		bankTitle: "SBI Campus UPI",
		accountIfsc: "31204981234 / SBIN0040211",
	},
	sneha: {
		name: "Sneha Shetty",
		email: "sneha.gdgoc@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "sneha.s@ybl",
		bankTitle: "PhonePe Kotak UPI",
	},
	maheshStudent: {
		name: "Mahesh S",
		email: "maheshdotwork@gmail.com",
		password: STUDENT_PASS,
		upiId: "mahesh.vviet@ybl",
		bankTitle: "Mahesh GPay / PhonePe UPI",
	},
	// Additional realistic student coordinators across Vistara (9 students), GDGoC (7 students), Gravviety (6 students)
	divya: {
		name: "Divya Menon",
		email: "divya.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "divya.menon@okicici",
		bankTitle: "ICICI Student UPI",
	},
	vikram: {
		name: "Vikramaditya Joshi",
		email: "vikram.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "vikram.joshi@ybl",
		bankTitle: "PhonePe Axis UPI",
	},
	pooja: {
		name: "Pooja Hegde",
		email: "pooja.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "pooja.hegde@oksbi",
		bankTitle: "SBI Student UPI",
	},
	nikhil: {
		name: "Nikhil Gowda",
		email: "nikhil.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "nikhil.gowda@okhdfcbank",
		bankTitle: "HDFC Student UPI",
	},
	shreya: {
		name: "Shreya Kulkarni",
		email: "shreya.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "shreya.k@ybl",
		bankTitle: "PhonePe Kotak UPI",
	},
	tarun: {
		name: "Tarun Shetty",
		email: "tarun.vistara@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "tarun.shetty@okaxis",
		bankTitle: "Axis GPay UPI",
	},
	ishita: {
		name: "Ishita Desai",
		email: "ishita.gravviety@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "ishita.desai@okicici",
		bankTitle: "ICICI Cultural UPI",
	},
	arjun: {
		name: "Arjun Menon",
		email: "arjun.gravviety@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "arjun.menon@ybl",
		bankTitle: "PhonePe HDFC UPI",
	},
	tanvi: {
		name: "Tanvi Joshi",
		email: "tanvi.gravviety@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "tanvi.joshi@oksbi",
		bankTitle: "SBI Cultural UPI",
	},
	harshith: {
		name: "Harshith Patel",
		email: "harshith.gdgoc@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "harshith.patel@okhdfcbank",
		bankTitle: "HDFC Dev UPI",
	},
	kavya: {
		name: "Kavya Bhat",
		email: "kavya.gdgoc@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "kavya.bhat@ybl",
		bankTitle: "PhonePe SBI UPI",
	},
	varun: {
		name: "Varun Iyer",
		email: "varun.gdgoc@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "varun.iyer@okicici",
		bankTitle: "ICICI Dev UPI",
	},
	riya: {
		name: "Riya Sharma",
		email: "riya.gdgoc@vviet.edu.in",
		password: STUDENT_PASS,
		upiId: "riya.sharma@okaxis",
		bankTitle: "Axis Dev UPI",
	},
};

const CLUBS_SPEC = [
	{
		name: "Vistara — College Fest",
		slug: "vistara-vviet",
		reviewerEmail: "treasurer@vviet.edu.in",
		students: [
			"ananya",
			"rohan",
			"karthik",
			"divya",
			"vikram",
			"pooja",
			"nikhil",
			"shreya",
			"tarun",
		],
		groups: ["Stage & Production", "Logistics & Hospitality"],
		costUnits: [
			{
				tag: "VST-STG",
				title: "Main Stage, Sound & Lighting",
				color: "VIOLET",
				grp: "Stage & Production",
				examples: ["JBL Line Array rental", "LED wall & stage truss"],
			},
			{
				tag: "VST-DEC",
				title: "Campus Decor & Flex Banners",
				color: "PINK",
				grp: "Stage & Production",
				examples: ["Main gate arch flex", "Standees & stage backdrop"],
			},
			{
				tag: "VST-LOG",
				title: "Volunteer Fuel & Transport",
				color: "AMBER",
				grp: "Logistics & Hospitality",
				examples: ["Generator diesel/petrol", "Equipment pickup van"],
			},
			{
				tag: "VST-HOS",
				title: "Artist & Jury Hospitality",
				color: "EMERALD",
				grp: "Logistics & Hospitality",
				examples: ["Jury lunch & dinner", "Volunteer snack boxes"],
			},
		],
		reports: [
			{
				tag: 1,
				owner: "ananya",
				title: "Main Stage JBL Audio & Truss Setup",
				desc:
					"Two-day main auditorium sound, line array, and moving-head lighting for Vistara inauguration and DJ night.",
				status: "PAID",
				paidAt: daysAgo(10),
				createdAt: daysAgo(18),
				cu: "VST-STG",
				expenses: [
					{
						type: "RECEIPT",
						desc: "ProSound & Lights Mysuru — Tax Invoice (2 Days)",
						amount: 18500.0,
						start: daysAgo(19),
						end: daysAgo(19),
						receiptFile: "sound-lighting-vistara.jpg",
						receiptName: "ProSound_Lights_GST_Invoice.png",
					},
				],
			},
			{
				tag: 2,
				owner: "rohan",
				title: "Main Gate Flex Banners & Standees",
				desc:
					"Printed 20x10 ft main gate vinyl banner and 6 directional standees for VVIET campus.",
				status: "ACCEPTED",
				paidAt: null,
				createdAt: daysAgo(8),
				cu: "VST-DEC",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Sri Lakshmi Digital Printers — Flex & Standees",
						amount: 4200.0,
						start: daysAgo(9),
						end: daysAgo(9),
						receiptFile: "flex-banner-print.jpg",
						receiptName: "Sri_Lakshmi_Printers_Bill.png",
					},
				],
			},
			{
				tag: 3,
				owner: "karthik",
				title: "Backup Generator & Volunteer Van Fuel",
				desc:
					"Petrol refilled at IndianOil for campus logistics van and fest backup generator.",
				status: "PENDING_APPROVAL",
				paidAt: null,
				createdAt: daysAgo(3),
				cu: "VST-LOG",
				expenses: [
					{
						type: "RECEIPT",
						desc: "IndianOil Petrol Receipt (INV-2025-6554)",
						amount: 3500.0,
						start: daysAgo(3),
						end: daysAgo(3),
						receiptFile: "indianoil-petrol.jpg",
						receiptName: "IndianOil_Petrol_Bill.jpg",
					},
				],
			},
			{
				tag: 4,
				owner: "ananya",
				title: "External Jury Lunch at Anima Madhva Bhavan",
				desc: "Hosted 3 external cultural & technical judges for lunch in Mysuru.",
				status: "PENDING_APPROVAL",
				paidAt: null,
				createdAt: daysAgo(2),
				cu: "VST-HOS",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Anima Madhva Bhavan, VV Mohalla Mysuru (Bill #3698)",
						amount: 470.0,
						start: daysAgo(2),
						end: daysAgo(2),
						receiptFile: "anima-madhva-bhavan.jpg",
						receiptName: "Anima_Madhva_Bhavan_Mysuru.jpg",
					},
				],
			},
			{
				tag: 5,
				owner: "rohan",
				title: "Sponsor Banner Pickup & Fuel (Mandya Route)",
				desc:
					"Round-trip pickup of sponsor stalls from Mandya + HPCL fuel receipt. Needs odometer screenshot.",
				status: "NEEDS_REVISION",
				paidAt: null,
				createdAt: daysAgo(5),
				cu: "VST-LOG",
				expenses: [
					{
						type: "TRAVEL",
						desc: "Mysuru to Mandya round-trip logistics run",
						amount: 1140.0,
						start: daysAgo(6),
						end: daysAgo(6),
						travel: { from: "VVIET Mysuru", to: "Mandya", km: 95 },
					},
					{
						type: "RECEIPT",
						desc: "HPCL Petrol Station Receipt",
						amount: 2000.0,
						start: daysAgo(6),
						end: daysAgo(6),
						receiptFile: "hp-petrol.jpg",
						receiptName: "HP_Petrol_Receipt.jpg",
					},
				],
			},
			{
				tag: 6,
				owner: "karthik",
				title: "Fest Setup Crew Snacks & Coffee",
				desc:
					"Evening samosas, filter coffee, and water cases for stage setup volunteers.",
				status: "DRAFT",
				paidAt: null,
				createdAt: daysAgo(1),
				cu: "VST-HOS",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Mysuru Bakery & Refreshments (Bill MBR-4092)",
						amount: 2850.0,
						start: daysAgo(1),
						end: daysAgo(1),
						receiptFile: "catering-snacks-vviet.jpg",
						receiptName: "Mysuru_Bakery_Refreshments.png",
					},
				],
			},
		],
	},
	{
		name: "Gravviety — Cultural Club",
		slug: "gravviety-vviet",
		reviewerEmail: "treasurer@vviet.edu.in",
		students: ["meera", "kabir", "pranav", "ishita", "arjun", "tanvi"],
		groups: ["Cultural Events", "Guest Relations"],
		costUnits: [
			{
				tag: "GRV-MUS",
				title: "Battle of Bands & Singing Night",
				color: "PURPLE",
				grp: "Cultural Events",
				examples: ["Acoustic monitors & mics", "Band stage setup"],
			},
			{
				tag: "GRV-DAN",
				title: "Classical & Street Dance",
				color: "ROSE",
				grp: "Cultural Events",
				examples: ["Backdrop & flex banners", "Costume & prop rentals"],
			},
			{
				tag: "GRV-GST",
				title: "Celebrity Judge Travel & Stay",
				color: "BLUE",
				grp: "Guest Relations",
				examples: ["Hotel Rio Meridian stay", "Judge airport/station cab"],
			},
			{
				tag: "GRV-REF",
				title: "Backstage & Crew Refreshments",
				color: "ORANGE",
				grp: "Guest Relations",
				examples: ["Team dinner after audition", "Green room snacks"],
			},
		],
		reports: [
			{
				tag: 1,
				owner: "kabir",
				title: "Visiting Singing Judge Stay (Rio Meridian)",
				desc:
					"One-night deluxe AC room stay for Battle of Bands guest judge from Bengaluru.",
				status: "PAID",
				paidAt: daysAgo(11),
				createdAt: daysAgo(16),
				cu: "GRV-GST",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Hotel Rio Meridian Mysuru — Room & GST",
						amount: 3600.0,
						start: daysAgo(17),
						end: daysAgo(16),
						receiptFile: "guest-speaker-stay.jpg",
						receiptName: "Hotel_Rio_Meridian_Invoice.png",
					},
				],
			},
			{
				tag: 2,
				owner: "meera",
				title: "Core Cultural Team Wrap-Up Dinner",
				desc:
					"Celebration & debrief dinner with visiting choreographers in Bengaluru after inter-college prelims.",
				status: "ACCEPTED",
				paidAt: null,
				createdAt: daysAgo(7),
				cu: "GRV-REF",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Plan B Banashankari, Bengaluru (Bill 2314PBSK)",
						amount: 5226.0,
						start: daysAgo(8),
						end: daysAgo(8),
						receiptFile: "plan-b-bengaluru.jpg",
						receiptName: "PlanB_Bengaluru_Bill.jpg",
					},
				],
			},
			{
				tag: 3,
				owner: "pranav",
				title: "Acoustic Stage Monitors & Lighting",
				desc:
					"Sound & lighting rig rented for Gravviety Unplugged Singing Night at VVIET amphitheatre.",
				status: "PENDING_APPROVAL",
				paidAt: null,
				createdAt: daysAgo(3),
				cu: "GRV-MUS",
				expenses: [
					{
						type: "RECEIPT",
						desc: "ProSound & Lights Mysuru — Amphitheatre Rig",
						amount: 18500.0,
						start: daysAgo(3),
						end: daysAgo(3),
						receiptFile: "sound-lighting-vistara.jpg",
						receiptName: "ProSound_Amphitheatre_Invoice.png",
					},
				],
			},
			{
				tag: 4,
				owner: "meera",
				title: "Dance Showcase Stage Backdrop & Standees",
				desc:
					"Printed stage backdrop and welcome standees for Nritya cultural showcase.",
				status: "PENDING_APPROVAL",
				paidAt: null,
				createdAt: daysAgo(2),
				cu: "GRV-DAN",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Sri Lakshmi Digital Printers — Dance Backdrop",
						amount: 4200.0,
						start: daysAgo(2),
						end: daysAgo(2),
						receiptFile: "flex-banner-print.jpg",
						receiptName: "Dance_Backdrop_Print_Bill.png",
					},
				],
			},
			{
				tag: 5,
				owner: "kabir",
				title: "Duplicate Fuel Claim for Judge Pickup",
				desc: "Already settled directly via college transport office.",
				status: "REJECTED",
				paidAt: null,
				createdAt: daysAgo(14),
				cu: "GRV-GST",
				expenses: [
					{
						type: "RECEIPT",
						desc: "HPCL Petrol Bill (Duplicate)",
						amount: 2000.0,
						start: daysAgo(15),
						end: daysAgo(15),
						receiptFile: "hp-petrol.jpg",
						receiptName: "HP_Petrol_Duplicate.jpg",
					},
				],
			},
		],
	},
	{
		name: "GDGoC VVIET",
		slug: "gdgoc-vviet",
		reviewerEmail: "treasurer@vviet.edu.in",
		students: [
			"aditya",
			"sneha",
			"maheshStudent",
			"harshith",
			"kavya",
			"varun",
			"riya",
		],
		groups: ["Hackathons & Workshops", "Community & Swag"],
		costUnits: [
			{
				tag: "GDG-HCK",
				title: "VVIET HackFest 24h",
				color: "CYAN",
				grp: "Hackathons & Workshops",
				examples: ["Midnight hackathon snacks", "Mentors & power strips"],
			},
			{
				tag: "GDG-WS",
				title: "Cloud & AI Study Jams",
				color: "INDIGO",
				grp: "Hackathons & Workshops",
				examples: ["Speaker travel mileage", "Workshop handouts"],
			},
			{
				tag: "GDG-SWG",
				title: "Stickers, T-Shirts & Certificates",
				color: "TEAL",
				grp: "Community & Swag",
				examples: ["40x organizer T-shirts", "Die-cut GDG stickers"],
			},
			{
				tag: "GDG-SPK",
				title: "GDE Speaker Travel & Meals",
				color: "GREEN",
				grp: "Community & Swag",
				examples: ["Speaker Mysuru hotel", "Bengaluru-Mysuru fuel"],
			},
		],
		reports: [
			{
				tag: 1,
				owner: "aditya",
				title: "HackFest T-Shirts, Lanyards & Stickers",
				desc:
					"Custom cotton organizer T-shirts and 100 die-cut developer stickers for VVIET HackFest.",
				status: "PAID",
				paidAt: daysAgo(9),
				createdAt: daysAgo(14),
				cu: "GDG-SWG",
				expenses: [
					{
						type: "RECEIPT",
						desc: "DevPrint India Pvt Ltd — Merch GST Invoice",
						amount: 12800.0,
						start: daysAgo(15),
						end: daysAgo(15),
						receiptFile: "gdgoc-swag-stickers.jpg",
						receiptName: "DevPrint_India_Swag_Invoice.png",
					},
				],
			},
			{
				tag: 2,
				owner: "sneha",
				title: "24h Hackathon Midnight Coffee & Samosas",
				desc:
					"Midnight refreshments and water cases for 120 student hackers in CS Block.",
				status: "ACCEPTED",
				paidAt: null,
				createdAt: daysAgo(6),
				cu: "GDG-HCK",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Mysuru Bakery & Refreshments (Bill MBR-4092)",
						amount: 2850.0,
						start: daysAgo(7),
						end: daysAgo(7),
						receiptFile: "catering-snacks-vviet.jpg",
						receiptName: "HackFest_Midnight_Snacks.png",
					},
				],
			},
			{
				tag: 3,
				owner: "maheshStudent",
				title: "GDE Speaker Pickup Fuel (Bengaluru–Mysuru)",
				desc:
					"Petrol refilled for picking up visiting Google Developer Expert from Bengaluru.",
				status: "PENDING_APPROVAL",
				paidAt: null,
				createdAt: daysAgo(2),
				cu: "GDG-SPK",
				expenses: [
					{
						type: "RECEIPT",
						desc: "IndianOil Petrol Station — Highway Fuel Bill",
						amount: 3500.0,
						start: daysAgo(2),
						end: daysAgo(2),
						receiptFile: "indianoil-petrol.jpg",
						receiptName: "IndianOil_Speaker_Pickup.jpg",
					},
				],
			},
			{
				tag: 4,
				owner: "aditya",
				title: "GDE Speaker Overnight Stay in Mysuru",
				desc:
					"One-night stay for Cloud & AI keynote speaker at Hotel Rio Meridian.",
				status: "PENDING_APPROVAL",
				paidAt: null,
				createdAt: daysAgo(2),
				cu: "GDG-SPK",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Hotel Rio Meridian Mysuru — Speaker Room",
						amount: 3600.0,
						start: daysAgo(2),
						end: daysAgo(1),
						receiptFile: "guest-speaker-stay.jpg",
						receiptName: "Hotel_Rio_Meridian_GDE.png",
					},
				],
			},
			{
				tag: 5,
				owner: "sneha",
				title: "Cloud Study Jam Speaker Travel & Lunch",
				desc:
					"Mileage from Bengaluru to VVIET Mysuru + speaker lunch bill. Please attach toll receipt.",
				status: "NEEDS_REVISION",
				paidAt: null,
				createdAt: daysAgo(5),
				cu: "GDG-WS",
				expenses: [
					{
						type: "TRAVEL",
						desc: "Bengaluru to VVIET Mysuru highway mileage",
						amount: 1740.0,
						start: daysAgo(6),
						end: daysAgo(6),
						travel: { from: "Bengaluru", to: "VVIET Mysuru", km: 145 },
					},
					{
						type: "RECEIPT",
						desc: "Anima Madhva Bhavan — Speaker Lunch",
						amount: 470.0,
						start: daysAgo(6),
						end: daysAgo(6),
						receiptFile: "anima-madhva-bhavan.jpg",
						receiptName: "Anima_Madhva_Speaker_Lunch.jpg",
					},
				],
			},
			{
				tag: 6,
				owner: "maheshStudent",
				title: "AI Workshop Roll-Up Standees & Banners",
				desc:
					"Stage banner and 6 directional standees for Gemini & MCP campus workshop.",
				status: "DRAFT",
				paidAt: null,
				createdAt: daysAgo(1),
				cu: "GDG-SWG",
				expenses: [
					{
						type: "RECEIPT",
						desc: "Sri Lakshmi Digital Printers — Workshop Standees",
						amount: 4200.0,
						start: daysAgo(1),
						end: daysAgo(1),
						receiptFile: "flex-banner-print.jpg",
						receiptName: "GDGoC_Workshop_Standees.png",
					},
				],
			},
		],
	},
];

const client = new pg.Client({
	connectionString: DATABASE_URL,
	ssl: { rejectUnauthorized: false },
});

const { s3, bucket } = buildS3Client();

try {
	await client.connect();
	console.log("✅  Connected to Neon PostgreSQL");

	// 1. Seed all users (Chairman, Treasurer, Seeded Students, and User's 3 Gmail accounts)
	const users = {};
	for (const [key, spec] of Object.entries(USERS_SPEC)) {
		users[key] = await ensureUser(client, spec);
		console.log(`👤  User ready: ${spec.name} <${spec.email}>`);
	}

	// 2. Ensure 4th org ("ReimburseX India") stays intact for Chairman
	const legacyOrgId = await ensureOrganization(client, {
		name: "ReimburseX India",
		slug: "reimbursex-india",
		reviewerEmail: "finance@maheshs.site",
		reports: [],
	});
	await ensureMember(client, users.chairman.userId, legacyOrgId, "owner");

	// 3. Seed the 3 VVIET Club Organizations
	let firstClubOrgId = null;
	for (const club of CLUBS_SPEC) {
		const orgId = await ensureOrganization(client, club);
		if (!firstClubOrgId) firstClubOrgId = orgId;
		console.log(`\n🏫  Club Org ready: ${club.name} (${club.slug})`);

		// Both administrators in every club: Chairman (owner) + Treasurer (admin)
		await ensureMember(client, users.chairman.userId, orgId, "owner");
		await ensureMember(client, users.treasurer.userId, orgId, "admin");

		// Club students (members)
		for (const studentKey of club.students) {
			await ensureMember(client, users[studentKey].userId, orgId, "member");
		}

		// Cost Center Groups
		for (const title of club.groups) {
			await client.query(
				`INSERT INTO "cost_unit_group" (id, title, "organizationId", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $4)
         ON CONFLICT ("organizationId", title) DO NOTHING`,
				[randomUUID(), title, orgId, now.toISOString()],
			);
		}
		const grpRows = await client.query(
			`SELECT id, title FROM "cost_unit_group" WHERE "organizationId" = $1`,
			[orgId],
		);
		const grpMap = Object.fromEntries(grpRows.rows.map((r) => [r.title, r.id]));

		// Cost Centers
		for (const cu of club.costUnits) {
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
		const cuRows = await client.query(
			`SELECT id, tag FROM "cost_unit" WHERE "organizationId" = $1`,
			[orgId],
		);
		const cuMap = Object.fromEntries(cuRows.rows.map((r) => [r.tag, r.id]));

		// Seed Reports + Expenses + S3 Receipt Attachments (only if org has no reports yet)
		const existingReports = await client.query(
			`SELECT id FROM "report" WHERE "organizationId" = $1`,
			[orgId],
		);
		if (existingReports.rows.length === 0) {
			let uploadedCount = 0;
			for (const r of club.reports) {
				const student = users[r.owner];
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
						student.userId,
						student.bankId,
						r.createdAt,
					],
				);

				if (r.status !== "DRAFT") {
					await client.query(
						`INSERT INTO "report_banking_snapshot" (id, "reportId", iban, "fullName", "createdAt")
             VALUES ($1, $2, $3, $4, $5)`,
						[randomUUID(), reportId, student.encUpi, student.encName, r.createdAt],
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
					if (exp.receiptFile) {
						const uploaded = await uploadReceiptToS3(
							s3,
							bucket,
							orgId,
							exp.receiptFile,
							exp.receiptName,
						);
						if (uploaded) {
							await client.query(
								`INSERT INTO "attachment" (id, key, size, "originalName", "expenseId", "createdAt", "updatedAt")
                 VALUES ($1, $2, $3, $4, $5, $6, $6)`,
								[
									randomUUID(),
									uploaded.key,
									uploaded.size,
									uploaded.originalName,
									expId,
									r.createdAt,
								],
							);
							uploadedCount++;
						}
					}
				}
			}
			await client.query(
				`UPDATE "organization" SET "reportCounter" = $1 WHERE id = $2`,
				[club.reports.length, orgId],
			);
			console.log(
				`   ✅ Seeded ${club.reports.length} reports & uploaded ${uploadedCount} receipt proofs to S3`,
			);
		} else {
			console.log(
				`   ℹ️  Reports already exist (${existingReports.rows.length}) — pass --reset to recreate clubs`,
			);
		}
	}

	// Set Chairman's lastActiveOrganizationId to GDGoC VVIET (or Vistara)
	if (firstClubOrgId) {
		await client.query(
			`UPDATE "user" SET "lastActiveOrganizationId" = $1 WHERE id = $2`,
			[firstClubOrgId, users.chairman.userId],
		);
	}

	console.log("\n🎉  VVIET College Clubs seed complete!");
} finally {
	await client.end();
}
