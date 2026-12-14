"use client";

import { Button } from "@reimbursex/ui";
import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CompassIcon,
	SparklesIcon,
	XIcon,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
	Suspense,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

const SEEN_ROUTES_KEY = "reimbursex_seen_routes_v2";
const TOUR_MUTED_KEY = "reimbursex_tour_muted_v2";
export const START_TOUR_EVENT = "reimbursex:start-tour";

interface TourStep {
	id: string;
	selector?: string;
	sidebarTarget?: boolean;
	title: string;
	description: string;
	actionLabel?: string;
	actionHref?: string;
}

interface RouteGuide {
	routeKey: string;
	badge: string;
	steps: TourStep[];
}

const ROUTE_GUIDES: RouteGuide[] = [
	{
		routeKey: "/dashboard",
		badge: "Platform Walkthrough",
		steps: [
			{
				id: "org-switcher",
				selector: '[data-tour="org-switcher"]',
				sidebarTarget: true,
				title: "Workspace & Role Switcher",
				description:
					"Switch between organizations, clubs, or teams anytime. Each workspace isolates its base currency, Cost Centers, policies, and members.",
			},
			{
				id: "create-report",
				selector: '[data-tour="create-report"]',
				title: "Create an Expense Report",
				description:
					"File receipts, travel mileage, or meal allowances in seconds. Foreign-currency receipts convert automatically using live ECB/FX rates.",
			},
			{
				id: "nav-prespend",
				selector: '[data-tour="nav-prespend"]',
				sidebarTarget: true,
				title: "Pre-Spend & Travel Approvals",
				description:
					"Request budget sign-off before booking flights or events, then convert approved requests into an expense report in one click.",
				actionLabel: "Open Pre-Spend",
				actionHref: "/pre-spend",
			},
			{
				id: "nav-mcp",
				selector: '[data-tour="nav-mcp"]',
				sidebarTarget: true,
				title: "Connect AI (Claude, Cursor & ChatGPT)",
				description:
					"Connect via OAuth 2.1 browser authorization so your AI assistant can file claims, check budgets, and audit receipts with zero AI markup.",
				actionLabel: "Open MCP Setup",
				actionHref: "/mcp",
			},
			{
				id: "command-search",
				selector: '[data-tour="command-search"]',
				title: "Instant Command Search (⌘K)",
				description:
					"Press ⌘K (or click Search) to jump straight to any expense report, Cost Center, or admin review queue.",
			},
			{
				id: "locale-switcher",
				selector: '[data-tour="locale-switcher"]',
				title: "7-Language & Arabic RTL Support",
				description:
					"Switch the entire workspace between English, Hindi, German, Spanish, French, Japanese, and Arabic (with automatic RTL layout).",
			},
			{
				id: "nav-settings",
				selector: '[data-tour="nav-settings"]',
				sidebarTarget: true,
				title: "Settings, Payouts & Policy Guardrails",
				description:
					"Configure your personal currency/language, UPI/bank payout details, Cost Center caps, and Developer API webhooks.",
				actionLabel: "Open Settings",
				actionHref: "/settings/user/general",
			},
		],
	},
	{
		routeKey: "/reports",
		badge: "My Reports Guide",
		steps: [
			{
				id: "reports-overview",
				selector:
					'[data-slot="reports-list-header"], [data-slot="reports-list"], [data-slot="reports-list-empty"]',
				title: "Your Expense Reports & Lifecycle",
				description:
					"Track every claim from Draft → Pending Approval → Accepted → Paid. Click any row to attach receipts, add mileage, or submit.",
			},
			{
				id: "reports-create",
				selector: '[data-tour="create-report"]',
				title: "Start a New Claim",
				description:
					"Use the + button anytime to create a new report, pick a Cost Center, and lock your payout bank/UPI snapshot on submission.",
			},
		],
	},
	{
		routeKey: "/pre-spend",
		badge: "Pre-Spend Guide",
		steps: [
			{
				id: "prespend-flow",
				selector: '[data-tour="prespend-form"]',
				title: "Approve Budget Before Spending",
				description:
					"Submit estimated travel or event costs here first. Once an admin approves, click 'Convert to Report' below to pre-fill a draft claim—or prompt Claude via request_pre_spend.",
			},
			{
				id: "prespend-list",
				selector: '[data-tour="prespend-list"]',
				title: "Track & Convert Approved Requests",
				description:
					"Filter requests by status, approve or reject as an admin, and convert approved budgets directly into draft expense reports.",
			},
		],
	},
	{
		routeKey: "/mcp",
		badge: "MCP AI Connect Guide",
		steps: [
			{
				id: "mcp-oauth",
				selector: '[data-tour="mcp-connect-actions"]',
				title: "Zero-Token-Leak OAuth 2.1 & 1-Click Setup",
				description:
					"Click 'Add to Cursor (1-Click)' or 'Copy 1-Click Agent Prompt'—your AI opens your default browser to /mcp/authorize so you approve safely without pasting secrets in chat.",
			},
		],
	},
	{
		routeKey: "/admin/reports",
		badge: "Admin Review Guide",
		steps: [
			{
				id: "admin-review",
				selector: '[data-slot="admin-reports-grid"]',
				title: "Audit, Bulk Approve & Settle via UPI QR",
				description:
					"Review duplicate warnings and 15-char GSTIN checksums, bulk-approve or reject claims, generate HMAC-signed /r/[token] auditor links, and settle via UPI QR or UTR.",
			},
		],
	},
	{
		routeKey: "/admin/reporting",
		badge: "Accounting Exports Guide",
		steps: [
			{
				id: "admin-reporting",
				selector: '[data-slot="reporting-header"]',
				title: "Tally Prime XML & Zoho/QuickBooks Exports",
				description:
					"Filter any date range and export ready-to-import CSVs, Tally Prime XML journal vouchers, or Zoho Books / QuickBooks / Xero journal entries.",
			},
		],
	},
	{
		routeKey: "/settings/user/general",
		badge: "Personal Preferences",
		steps: [
			{
				id: "user-prefs",
				selector: '[data-slot="user-settings-language-currency"]',
				title: "Language & Display Currency",
				description:
					"Set your personal interface language (7 languages including Arabic RTL) and your preferred display currency—every monetary figure converts live.",
			},
		],
	},
	{
		routeKey: "/settings/org/members",
		badge: "Team & Access Guide",
		steps: [
			{
				id: "org-members",
				selector: '[data-slot="org-settings-members"]',
				title: "Manage Roles, Remove Members & Auto-Join",
				description:
					"Click the ⋯ action button on any member to promote/demote or remove them from the organization, or configure Domain Auto-Join below.",
			},
		],
	},
	{
		routeKey: "/settings/org/allowances",
		badge: "Policy Rules v2 Guide",
		steps: [
			{
				id: "org-allowances",
				selector: '[data-tour="org-policy-guardrails"]',
				title: "Allowances & Automated Guardrails",
				description:
					"Configure km mileage rates, meal per-diems, receipt-required thresholds, auto-approval below a limit, Owner sign-off thresholds, and per-category caps.",
			},
		],
	},
	{
		routeKey: "/settings/org/cost-units",
		badge: "Cost Centers Guide",
		steps: [
			{
				id: "org-cost-units",
				selector: 'main, [data-slot="settings-page"]',
				title: "Cost Centers & Budget Caps",
				description:
					"Create Cost Centers and Groups for departments, projects, or clubs, and set spend caps enforced on both web and MCP.",
			},
		],
	},
	{
		routeKey: "/settings/org/developers",
		badge: "Developer Platform Guide",
		steps: [
			{
				id: "org-developers",
				selector: '[data-tour="org-dev-apikeys"]',
				title: "REST API v1 Keys & Signed Webhooks",
				description:
					"Generate scoped rx_live_ API keys for Zapier/n8n/ERP sync (GET /api/v1/reports) and configure HMAC-SHA256 outbound webhooks.",
			},
		],
	},
];

const DEFAULT_GUIDE: RouteGuide = ROUTE_GUIDES[0] as RouteGuide;

function resolveGuideForPath(pathname: string): RouteGuide {
	const exact = ROUTE_GUIDES.find((g) => g.routeKey === pathname);
	if (exact) return exact;
	const prefix = ROUTE_GUIDES.find(
		(g) => g.routeKey !== "/dashboard" && pathname.startsWith(`${g.routeKey}/`),
	);
	return prefix ?? DEFAULT_GUIDE;
}

function getSeenRoutes(): Record<string, boolean> {
	try {
		const raw = window.localStorage.getItem(SEEN_ROUTES_KEY);
		return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
	} catch {
		return {};
	}
}

function markRouteSeen(routeKey: string) {
	try {
		const current = getSeenRoutes();
		current[routeKey] = true;
		window.localStorage.setItem(SEEN_ROUTES_KEY, JSON.stringify(current));
	} catch {
		// Ignore storage errors
	}
}

function isTourMuted(): boolean {
	try {
		return window.localStorage.getItem(TOUR_MUTED_KEY) === "1";
	} catch {
		return false;
	}
}

interface RectBox {
	top: number;
	left: number;
	width: number;
	height: number;
}

export function ProductTourTriggerButton() {
	const t = useTranslations("modules.shared.productTour");
	return (
		<Button
			aria-label="Start interactive product tour"
			className="inline-flex gap-1.5 rounded-full text-xs"
			onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}
			size="sm"
			title="Interactive Route Guide"
			type="button"
			variant="ghost"
		>
			<CompassIcon className="size-4 text-primary" />
			<span className="hidden sm:inline">{t("trigger")}</span>
		</Button>
	);
}

function ProductTourInner() {
	const t = useTranslations("modules.shared.productTour");
	const pathname = usePathname();
	const router = useRouter();
	const searchParams = useSearchParams();
	const cardRef = useRef<HTMLDivElement | null>(null);

	const guide = resolveGuideForPath(pathname);
	const [open, setOpen] = useState(false);
	const [stepIndex, setStepIndex] = useState(0);
	const [rect, setRect] = useState<RectBox | null>(null);
	const [cardSize, setCardSize] = useState({ width: 360, height: 240 });

	const finishTour = useCallback(
		(muteAll = false) => {
			setOpen(false);
			markRouteSeen(guide.routeKey);
			if (muteAll) {
				try {
					window.localStorage.setItem(TOUR_MUTED_KEY, "1");
				} catch {
					// Ignore
				}
			}
		},
		[guide.routeKey],
	);

	// Auto-launch when visiting a new route for the first time (unless muted) or when ?tour=1
	useEffect(() => {
		const forceTour = searchParams.get("tour") === "1";
		if (forceTour) {
			setStepIndex(0);
			setOpen(true);
			return;
		}
		if (isTourMuted()) return;
		const seen = getSeenRoutes();
		if (!seen[guide.routeKey]) {
			const timer = window.setTimeout(() => {
				setStepIndex(0);
				setOpen(true);
			}, 380);
			return () => window.clearTimeout(timer);
		}
		setOpen(false);
	}, [guide.routeKey, searchParams]);

	// Manual replay trigger from navbar Tour button
	useEffect(() => {
		const handleStart = () => {
			setStepIndex(0);
			setOpen(true);
		};
		window.addEventListener(START_TOUR_EVENT, handleStart);
		return () => window.removeEventListener(START_TOUR_EVENT, handleStart);
	}, []);

	// Ensure desktop sidebar is expanded when targeting a sidebar item
	useEffect(() => {
		if (!open) return;
		const step = guide.steps[stepIndex];
		if (!step?.sidebarTarget || window.innerWidth < 768) return;
		const sidebarHeader = document.querySelector('[data-tour="org-switcher"]');
		const trigger = document.querySelector<HTMLButtonElement>(
			'[data-sidebar="trigger"]',
		);
		if (
			sidebarHeader &&
			trigger &&
			sidebarHeader.getBoundingClientRect().width < 80
		) {
			trigger.click();
		}
	}, [open, stepIndex, guide.steps]);

	// Measure target element cleanly after layout settles
	useEffect(() => {
		if (!open) return;
		const step = guide.steps[stepIndex];
		const selector = step?.selector;
		if (!selector) {
			setRect(null);
			return;
		}

		let rafId = 0;
		let observer: ResizeObserver | null = null;

		const measure = () => {
			const el = document.querySelector(selector);
			if (!el) {
				setRect(null);
				return;
			}
			const box = el.getBoundingClientRect();
			if (box.width < 4 || box.height < 4) {
				setRect(null);
				return;
			}
			const pad = 6;
			setRect({
				top: Math.max(4, box.top - pad),
				left: Math.max(4, box.left - pad),
				width: box.width + pad * 2,
				height: box.height + pad * 2,
			});
		};

		const el = document.querySelector(selector);
		if (el) {
			el.scrollIntoView({
				block: "nearest",
				inline: "nearest",
				behavior: "smooth",
			});
			if (typeof ResizeObserver !== "undefined") {
				observer = new ResizeObserver(() => measure());
				observer.observe(el);
			}
		}

		// Wait one frame + slight settle for sidebar expansion / smooth scroll
		rafId = window.requestAnimationFrame(() => {
			measure();
			window.setTimeout(measure, 180);
		});

		window.addEventListener("resize", measure);
		window.addEventListener("scroll", measure, true);
		return () => {
			window.cancelAnimationFrame(rafId);
			observer?.disconnect();
			window.removeEventListener("resize", measure);
			window.removeEventListener("scroll", measure, true);
		};
	}, [open, stepIndex, guide.steps]);

	// Measure actual popover card dimensions
	useLayoutEffect(() => {
		if (!open || !cardRef.current) return;
		const box = cardRef.current.getBoundingClientRect();
		if (box.width > 0 && box.height > 0) {
			setCardSize({ width: box.width, height: box.height });
		}
	}, [open]);

	// Keyboard navigation
	useEffect(() => {
		if (!open) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				finishTour();
			} else if (e.key === "ArrowRight") {
				if (stepIndex < guide.steps.length - 1) {
					setStepIndex((i) => i + 1);
				} else {
					finishTour();
				}
			} else if (e.key === "ArrowLeft" && stepIndex > 0) {
				setStepIndex((i) => i - 1);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, stepIndex, guide.steps.length, finishTour]);

	if (!open) return null;

	const currentStep = guide.steps[stepIndex];
	if (!currentStep) return null;

	const isFirst = stepIndex === 0;
	const isLast = stepIndex === guide.steps.length - 1;

	const viewportW = typeof window !== "undefined" ? window.innerWidth : 1200;
	const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
	const cardW = Math.min(372, viewportW - 24);
	const cardH = cardSize.height || 240;

	let cardTop = Math.max(16, (viewportH - cardH) / 2);
	let cardLeft = Math.max(12, (viewportW - cardW) / 2);
	let arrowSide: "left" | "top" | "bottom" | null = null;

	if (rect) {
		const isLeftSidebar = rect.left < 280 && viewportW >= 768;
		if (isLeftSidebar && rect.left + rect.width + 16 + cardW <= viewportW - 12) {
			// Dock cleanly to the RIGHT of sidebar items
			cardLeft = rect.left + rect.width + 14;
			cardTop = Math.max(16, Math.min(rect.top - 8, viewportH - cardH - 16));
			arrowSide = "left";
		} else {
			const spaceBelow = viewportH - (rect.top + rect.height);
			if (spaceBelow >= cardH + 20) {
				cardTop = rect.top + rect.height + 14;
				arrowSide = "top";
			} else if (rect.top >= cardH + 20) {
				cardTop = rect.top - cardH - 14;
				arrowSide = "bottom";
			} else {
				cardTop = Math.max(16, Math.min(rect.top, viewportH - cardH - 16));
			}
			// Right-align nicely when target is near the right edge
			const preferredLeft =
				rect.left + cardW > viewportW - 12
					? rect.left + rect.width - cardW
					: rect.left;
			cardLeft = Math.max(12, Math.min(preferredLeft, viewportW - cardW - 12));
		}
	}

	return (
		<div
			aria-label="Interactive product guide"
			aria-modal="true"
			className="fixed inset-0 z-[100]"
			role="dialog"
		>
			{/* 4-Quadrant Backdrop Cutout + Spotlight Highlight Ring */}
			{rect ? (
				<>
					<div
						aria-hidden="true"
						className="fixed top-0 right-0 left-0 bg-black/55 backdrop-blur-[1px] transition-all duration-200"
						onClick={() => finishTour(false)}
						style={{ height: rect.top }}
					/>
					<div
						aria-hidden="true"
						className="fixed right-0 bottom-0 left-0 bg-black/55 backdrop-blur-[1px] transition-all duration-200"
						onClick={() => finishTour(false)}
						style={{ top: rect.top + rect.height }}
					/>
					<div
						aria-hidden="true"
						className="fixed left-0 bg-black/55 backdrop-blur-[1px] transition-all duration-200"
						onClick={() => finishTour(false)}
						style={{
							top: rect.top,
							height: rect.height,
							width: rect.left,
						}}
					/>
					<div
						aria-hidden="true"
						className="fixed right-0 bg-black/55 backdrop-blur-[1px] transition-all duration-200"
						onClick={() => finishTour(false)}
						style={{
							top: rect.top,
							height: rect.height,
							left: rect.left + rect.width,
						}}
					/>
					<div
						aria-hidden="true"
						className="pointer-events-none fixed rounded-xl ring-2 ring-primary ring-offset-2 ring-offset-background transition-[top,left,width,height] duration-200 ease-out"
						style={{
							top: rect.top,
							left: rect.left,
							width: rect.width,
							height: rect.height,
						}}
					/>
				</>
			) : (
				<div
					aria-hidden="true"
					className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
					onClick={() => finishTour(false)}
				/>
			)}

			{/* Popover Card */}
			<div
				className="fixed z-[105] rounded-2xl border border-border/80 bg-background/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.28)] backdrop-blur-md transition-[top,left] duration-200 ease-out"
				ref={cardRef}
				style={{
					top: cardTop,
					left: cardLeft,
					width: cardW,
				}}
			>
				{arrowSide === "left" ? (
					<span
						aria-hidden="true"
						className="absolute top-6 -left-1.5 size-3 rotate-45 border-border/80 border-b border-l bg-background"
					/>
				) : arrowSide === "top" ? (
					<span
						aria-hidden="true"
						className="absolute -top-1.5 left-6 size-3 rotate-45 border-border/80 border-t border-l bg-background"
					/>
				) : arrowSide === "bottom" ? (
					<span
						aria-hidden="true"
						className="absolute -bottom-1.5 left-6 size-3 rotate-45 border-border/80 border-r border-b bg-background"
					/>
				) : null}

				<div className="flex items-center justify-between gap-2">
					<div className="flex items-center gap-1.5">
						<span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-medium text-[11px] text-primary tabular-nums">
							<SparklesIcon className="size-3" />
							{guide.badge}
						</span>
						<span className="text-[11px] text-muted-foreground tabular-nums">
							{stepIndex + 1}/{guide.steps.length}
						</span>
					</div>
					<button
						aria-label="Close guide"
						className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
						onClick={() => finishTour(false)}
						type="button"
					>
						<XIcon className="size-4" />
					</button>
				</div>

				<h3 className="mt-3 text-balance font-semibold text-base text-foreground tracking-tight">
					{currentStep.title}
				</h3>
				<p className="mt-1.5 text-pretty text-muted-foreground text-sm leading-relaxed">
					{currentStep.description}
				</p>

				{currentStep.actionHref && currentStep.actionLabel ? (
					<div className="mt-3">
						<Button
							className="h-7 px-2.5 text-xs"
							onClick={() => {
								const href = currentStep.actionHref;
								finishTour(false);
								if (href) router.push(href);
							}}
							size="sm"
							type="button"
							variant="outline"
						>
							{currentStep.actionLabel}
							<ArrowRightIcon className="size-3" />
						</Button>
					</div>
				) : null}

				{/* Progress dots */}
				{guide.steps.length > 1 ? (
					<div className="mt-4 flex items-center gap-1.5">
						{guide.steps.map((s, idx) => (
							<button
								aria-label={`Go to step ${idx + 1}`}
								className={`h-1.5 rounded-full transition-all ${
									idx === stepIndex
										? "w-5 bg-primary"
										: "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"
								}`}
								key={s.id}
								onClick={() => setStepIndex(idx)}
								type="button"
							/>
						))}
					</div>
				) : null}

				<div className="mt-5 flex items-center justify-between gap-2 border-t pt-3">
					<div className="flex items-center gap-2">
						<Button
							className="h-7 px-2 text-muted-foreground text-xs"
							onClick={() => finishTour(false)}
							size="sm"
							type="button"
							variant="ghost"
						>
							{t("skip")}
						</Button>
						<button
							className="text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
							onClick={() => finishTour(true)}
							type="button"
						>
							{t("muteTips")}
						</button>
					</div>

					<div className="flex items-center gap-2">
						{guide.steps.length > 1 ? (
							<Button
								disabled={isFirst}
								onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
								size="sm"
								type="button"
								variant="outline"
							>
								<ArrowLeftIcon className="size-3.5" />
								{t("back")}
							</Button>
						) : null}
						<Button
							onClick={() => {
								if (isLast) {
									finishTour(false);
								} else {
									setStepIndex((i) => i + 1);
								}
							}}
							size="sm"
							type="button"
						>
							{isLast ? t("done") : t("next")}
							{!isLast ? <ArrowRightIcon className="size-3.5" /> : null}
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}

export function ProductTour() {
	return (
		<Suspense fallback={null}>
			<ProductTourInner />
		</Suspense>
	);
}
