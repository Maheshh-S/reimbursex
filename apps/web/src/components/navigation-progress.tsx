"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

function NavigationProgressInner() {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [progress, setProgress] = useState(0);
	const [visible, setVisible] = useState(false);
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		const handleClick = (e: MouseEvent) => {
			const anchor = (e.target as HTMLElement | null)?.closest("a");
			if (!anchor) return;
			const href = anchor.getAttribute("href");
			if (
				!href ||
				href.startsWith("#") ||
				href.startsWith("mailto:") ||
				href.startsWith("tel:") ||
				anchor.target === "_blank" ||
				e.metaKey ||
				e.ctrlKey ||
				e.shiftKey ||
				e.altKey
			) {
				return;
			}
			try {
				const url = new URL(href, window.location.origin);
				if (url.origin !== window.location.origin) return;
				if (url.pathname === pathname && url.search === window.location.search) {
					return;
				}
			} catch {
				return;
			}

			if (hideRef.current) clearTimeout(hideRef.current);
			if (timerRef.current) clearInterval(timerRef.current);

			setVisible(true);
			setProgress(22);
			timerRef.current = setInterval(() => {
				setProgress((prev) => (prev >= 88 ? prev : prev + (90 - prev) * 0.18));
			}, 120);
		};

		document.addEventListener("click", handleClick, true);
		return () => {
			document.removeEventListener("click", handleClick, true);
			if (timerRef.current) clearInterval(timerRef.current);
			if (hideRef.current) clearTimeout(hideRef.current);
		};
	}, [pathname]);

	// Complete the progress bar whenever the route commits
	// biome-ignore lint/correctness/useExhaustiveDependencies: triggers on route/search change
	useEffect(() => {
		if (timerRef.current) clearInterval(timerRef.current);
		if (!visible) return;
		setProgress(100);
		hideRef.current = setTimeout(() => {
			setVisible(false);
			setProgress(0);
		}, 180);
	}, [pathname, searchParams, visible]);

	if (!visible) return null;

	return (
		<div
			aria-hidden="true"
			className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 bg-transparent"
		>
			<div
				className="h-full bg-primary transition-[width] duration-150 ease-out"
				style={{ width: `${progress}%` }}
			/>
		</div>
	);
}

export function NavigationProgress() {
	return (
		<Suspense fallback={null}>
			<NavigationProgressInner />
		</Suspense>
	);
}
