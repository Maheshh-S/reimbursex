"use client";

import { Button } from "@reimbursex/ui";
import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CompassIcon,
	XIcon,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const TOUR_STORAGE_KEY = "reimbursex_product_tour_completed_v1";
export const START_TOUR_EVENT = "reimbursex:start-tour";

interface TourStep {
	id: string;
	selector: string;
	title: string;
	description: string;
}

const TOUR_STEPS: TourStep[] = [
	{
		id: "org-switcher",
		selector: '[data-tour="org-switcher"]',
		title: "1. Workspace & Role Switcher",
		description:
			"Switch between your organizations, clubs, or teams anytime. Each workspace keeps its own base currency, Cost Centers, and members isolated.",
	},
	{
		id: "create-report",
		selector: '[data-tour="create-report"]',
		title: "2. Create an Expense Report",
		description:
			"Submit receipts, travel mileage, or meal allowances in seconds. Expenses in foreign currencies convert automatically using live FX rates.",
	},
	{
		id: "nav-mcp",
		selector: '[data-tour="nav-mcp"]',
		title: "3. Connect Claude or Cursor (MCP)",
		description:
			"Copy your personal Streamable HTTP MCP link to file claims, check Cost Center budgets, and audit pending receipts right from Claude or Cursor.",
	},
	{
		id: "command-search",
		selector: '[data-tour="command-search"]',
		title: "4. Instant Command Search",
		description:
			"Press ⌘K (or click here) to jump straight to any expense report, Cost Center, or admin review queue without hunting through menus.",
	},
	{
		id: "locale-switcher",
		selector: '[data-tour="locale-switcher"]',
		title: "5. Multi-Language & RTL Support",
		description:
			"Switch the entire workspace between English, Hindi, German, Spanish, French, Japanese, and Arabic (with automatic RTL layout).",
	},
	{
		id: "nav-settings",
		selector: '[data-tour="nav-settings"]',
		title: "6. Cost Centers, Payouts & Guardrails",
		description:
			"Add your UPI / Bank payout details, or configure org Cost Centers, receipt thresholds, and budget caps in Settings.",
	},
];

interface RectBox {
	top: number;
	left: number;
	width: number;
	height: number;
}

export function ProductTourTriggerButton() {
	return (
		<Button
			aria-label="Start interactive product tour"
			className="hidden gap-1.5 rounded-full text-xs sm:inline-flex"
			onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}
			size="sm"
			title="Interactive Product Tour"
			type="button"
			variant="ghost"
		>
			<CompassIcon className="size-4 text-primary" />
			<span>Tour</span>
		</Button>
	);
}

export function ProductTour() {
	const [open, setOpen] = useState(false);
	const [stepIndex, setStepIndex] = useState(0);
	const [rect, setRect] = useState<RectBox | null>(null);

	const finishTour = useCallback(() => {
		setOpen(false);
		try {
			window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
		} catch {
			// Ignore storage errors
		}
	}, []);

	// Auto-start once for newly onboarded users
	useEffect(() => {
		try {
			const seen = window.localStorage.getItem(TOUR_STORAGE_KEY);
			if (!seen) {
				const timer = window.setTimeout(() => {
					setStepIndex(0);
					setOpen(true);
				}, 700);
				return () => window.clearTimeout(timer);
			}
		} catch {
			// Ignore
		}
	}, []);

	// Listen for manual replay trigger
	useEffect(() => {
		const handleStart = () => {
			setStepIndex(0);
			setOpen(true);
		};
		window.addEventListener(START_TOUR_EVENT, handleStart);
		return () => window.removeEventListener(START_TOUR_EVENT, handleStart);
	}, []);

	// Measure active target element
	useEffect(() => {
		if (!open) return;

		const measure = () => {
			const step = TOUR_STEPS[stepIndex];
			if (!step) return;
			const el = document.querySelector(step.selector);
			if (!el) {
				setRect(null);
				return;
			}
			el.scrollIntoView({ block: "nearest", inline: "nearest" });
			const box = el.getBoundingClientRect();
			if (box.width === 0 && box.height === 0) {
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

		measure();
		window.addEventListener("resize", measure);
		window.addEventListener("scroll", measure, true);
		return () => {
			window.removeEventListener("resize", measure);
			window.removeEventListener("scroll", measure, true);
		};
	}, [open, stepIndex]);

	// Keyboard navigation
	useEffect(() => {
		if (!open) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				finishTour();
			} else if (e.key === "ArrowRight") {
				if (stepIndex < TOUR_STEPS.length - 1) {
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
	}, [open, stepIndex, finishTour]);

	if (!open) return null;

	const currentStep = TOUR_STEPS[stepIndex];
	if (!currentStep) return null;

	const isFirst = stepIndex === 0;
	const isLast = stepIndex === TOUR_STEPS.length - 1;

	// Compute safe card coordinates inside viewport
	const viewportW = typeof window !== "undefined" ? window.innerWidth : 1200;
	const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
	const cardW = Math.min(360, viewportW - 24);
	const estimatedCardH = 220;

	let cardTop = Math.max(16, (viewportH - estimatedCardH) / 2);
	let cardLeft = Math.max(12, (viewportW - cardW) / 2);

	if (rect) {
		const spaceBelow = viewportH - (rect.top + rect.height);
		if (spaceBelow >= estimatedCardH + 20) {
			cardTop = rect.top + rect.height + 12;
		} else if (rect.top >= estimatedCardH + 20) {
			cardTop = rect.top - estimatedCardH - 12;
		} else {
			cardTop = Math.max(16, Math.min(rect.top, viewportH - estimatedCardH - 16));
		}

		cardLeft = Math.max(12, Math.min(rect.left, viewportW - cardW - 12));
	}

	return (
		<div
			aria-label="Interactive product tour"
			aria-modal="true"
			className="fixed inset-0 z-[90]"
			role="dialog"
		>
			{/* Click-away backdrop */}
			<div
				aria-hidden="true"
				className={
					rect
						? "fixed inset-0 bg-transparent"
						: "fixed inset-0 bg-black/55 backdrop-blur-[1px]"
				}
				onClick={finishTour}
			/>

			{/* Spotlight cutout ring */}
			{rect ? (
				<div
					aria-hidden="true"
					className="pointer-events-none fixed rounded-xl ring-2 ring-primary transition-all duration-200"
					style={{
						top: rect.top,
						left: rect.left,
						width: rect.width,
						height: rect.height,
						boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
					}}
				/>
			) : null}

			{/* Tour Popover Card */}
			<div
				className="fixed z-[95] rounded-2xl border bg-background p-5 shadow-2xl transition-all duration-200"
				style={{
					top: cardTop,
					left: cardLeft,
					width: cardW,
				}}
			>
				<div className="flex items-start justify-between gap-2">
					<span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-medium text-[11px] text-primary">
						Step {stepIndex + 1} of {TOUR_STEPS.length}
					</span>
					<button
						aria-label="Skip product tour"
						className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
						onClick={finishTour}
						type="button"
					>
						<XIcon className="size-4" />
					</button>
				</div>

				<h3 className="mt-3 font-semibold text-base text-foreground">
					{currentStep.title}
				</h3>
				<p className="mt-1.5 text-muted-foreground text-sm leading-relaxed">
					{currentStep.description}
				</p>

				{/* Step dots */}
				<div className="mt-4 flex items-center gap-1.5">
					{TOUR_STEPS.map((s, idx) => (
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

				<div className="mt-5 flex items-center justify-between gap-2">
					<Button onClick={finishTour} size="sm" type="button" variant="ghost">
						Skip
					</Button>

					<div className="flex items-center gap-2">
						<Button
							disabled={isFirst}
							onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
							size="sm"
							type="button"
							variant="outline"
						>
							<ArrowLeftIcon className="size-3.5" />
							Back
						</Button>
						<Button
							onClick={() => {
								if (isLast) {
									finishTour();
								} else {
									setStepIndex((i) => i + 1);
								}
							}}
							size="sm"
							type="button"
						>
							{isLast ? "Finish" : "Next"}
							{!isLast ? <ArrowRightIcon className="size-3.5" /> : null}
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
