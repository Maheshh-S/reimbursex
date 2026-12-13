import type { CostUnitColor, OrgType } from "@reimbursex/db";

export interface OrgPreset {
	label: string;
	description: string;
	costCenters: Array<{ tag: string; title: string; color: CostUnitColor }>;
	policies: {
		receiptRequiredAbove: number | null;
		enforceBudgetCap: boolean;
		preventSelfApproval: boolean;
	};
}

export const SUPPORTED_CURRENCIES = [
	{ code: "INR", symbol: "₹", name: "Indian Rupee" },
	{ code: "USD", symbol: "$", name: "US Dollar" },
	{ code: "EUR", symbol: "€", name: "Euro" },
	{ code: "GBP", symbol: "£", name: "British Pound" },
	{ code: "SGD", symbol: "S$", name: "Singapore Dollar" },
	{ code: "AED", symbol: "د.إ", name: "UAE Dirham" },
	{ code: "JPY", symbol: "¥", name: "Japanese Yen" },
	{ code: "CAD", symbol: "C$", name: "Canadian Dollar" },
	{ code: "AUD", symbol: "A$", name: "Australian Dollar" },
] as const;

export const SUPPORTED_LOCALES = [
	{ code: "en", label: "English" },
	{ code: "hi", label: "हिन्दी (Hindi)" },
	{ code: "de", label: "Deutsch (German)" },
	{ code: "es", label: "Español (Spanish)" },
	{ code: "fr", label: "Français (French)" },
	{ code: "ja", label: "日本語 (Japanese)" },
	{ code: "ar", label: "العربية (Arabic)" },
] as const;

export const ORG_PRESETS: Record<OrgType, OrgPreset> = {
	STARTUP: {
		label: "Startup / Tech Company",
		description: "Fast-moving teams, SaaS & cloud spend, travel & events.",
		costCenters: [
			{ tag: "ENG", title: "Engineering & Cloud", color: "BLUE" },
			{ tag: "GTM", title: "Sales & Marketing", color: "GREEN" },
			{ tag: "OPS", title: "Operations & Travel", color: "PURPLE" },
		],
		policies: {
			receiptRequiredAbove: 500,
			enforceBudgetCap: false,
			preventSelfApproval: true,
		},
	},
	ENTERPRISE: {
		label: "Enterprise / Corporate",
		description: "Strict audit controls, department budgets, multi-admin review.",
		costCenters: [
			{ tag: "CORP", title: "Corporate & Admin", color: "BASE" },
			{ tag: "RND", title: "R&D / Product", color: "BLUE" },
			{ tag: "TRVL", title: "Business Travel", color: "AMBER" },
		],
		policies: {
			receiptRequiredAbove: 250,
			enforceBudgetCap: true,
			preventSelfApproval: true,
		},
	},
	COLLEGE_CLUB: {
		label: "College Club / Student Org",
		description: "Campus fests, hackathons, workshops, and treasurer payouts.",
		costCenters: [
			{ tag: "FEST", title: "Annual Fest & Cultural", color: "PURPLE" },
			{ tag: "TECH", title: "Workshops & Hackathons", color: "BLUE" },
			{ tag: "LOG", title: "Logistics & Hospitality", color: "ORANGE" },
		],
		policies: {
			receiptRequiredAbove: 200,
			enforceBudgetCap: true,
			preventSelfApproval: true,
		},
	},
	SCHOOL: {
		label: "School / Academy",
		description: "Faculty travel, lab supplies, sports, and campus activities.",
		costCenters: [
			{ tag: "FAC", title: "Faculty & Academics", color: "GREEN" },
			{ tag: "LAB", title: "Lab & Supplies", color: "BLUE" },
			{ tag: "ACT", title: "Student Activities", color: "AMBER" },
		],
		policies: {
			receiptRequiredAbove: 300,
			enforceBudgetCap: true,
			preventSelfApproval: true,
		},
	},
	NGO: {
		label: "NGO / Non-Profit",
		description: "Grant-backed field operations with transparent audit trails.",
		costCenters: [
			{ tag: "FLD", title: "Field Operations", color: "GREEN" },
			{ tag: "GRNT", title: "Grants & Relief", color: "BLUE" },
			{ tag: "ADM", title: "Governance & Audit", color: "BASE" },
		],
		policies: {
			receiptRequiredAbove: 100,
			enforceBudgetCap: true,
			preventSelfApproval: true,
		},
	},
	AGENCY: {
		label: "Agency / Studio",
		description: "Client delivery, production shoots, and contractor expenses.",
		costCenters: [
			{ tag: "CLNT", title: "Client Delivery", color: "BLUE" },
			{ tag: "PROD", title: "Production & Shoots", color: "PURPLE" },
			{ tag: "SOFT", title: "Software & Tools", color: "GREEN" },
		],
		policies: {
			receiptRequiredAbove: 500,
			enforceBudgetCap: false,
			preventSelfApproval: true,
		},
	},
	COMMUNITY: {
		label: "Community / Sports Team",
		description: "Meetups, tournaments, gear, and shared group funds.",
		costCenters: [
			{ tag: "EVNT", title: "Events & Meetups", color: "ORANGE" },
			{ tag: "GEAR", title: "Equipment & Merch", color: "BLUE" },
		],
		policies: {
			receiptRequiredAbove: 300,
			enforceBudgetCap: false,
			preventSelfApproval: false,
		},
	},
	CUSTOM: {
		label: "Custom Organization",
		description: "Start clean with a general Cost Center and customize later.",
		costCenters: [{ tag: "GEN", title: "General Expenses", color: "BASE" }],
		policies: {
			receiptRequiredAbove: null,
			enforceBudgetCap: false,
			preventSelfApproval: true,
		},
	},
};
