"use client";

import { Button, Dialog, DialogContent, DialogTitle } from "@reimbursex/ui";
import { PlayIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { getPublicRuntimeEnv } from "@/lib/runtime-env/public";

const DRIVE_VIEW_URL =
	"https://drive.google.com/file/d/19rLxze4qbM_v54W3-2w7iES14Dp6BFGp/view?usp=sharing";
const DRIVE_EMBED_URL =
	"https://drive.google.com/file/d/19rLxze4qbM_v54W3-2w7iES14Dp6BFGp/preview";

const CAPTIONS = [
	"Product Walkthrough",
	"Claude MCP + VVIET Demo",
	"5-Min Founder Pitch",
];

function GoogleDriveLogo({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			className={className}
			viewBox="0 0 87.3 78"
			xmlns="http://www.w3.org/2000/svg"
		>
			<path
				d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z"
				fill="#0066da"
			/>
			<path
				d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z"
				fill="#00ac47"
			/>
			<path
				d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z"
				fill="#ea4335"
			/>
			<path
				d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z"
				fill="#00832d"
			/>
			<path
				d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"
				fill="#2684fc"
			/>
			<path
				d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"
				fill="#ffba00"
			/>
		</svg>
	);
}

export function FloatingPitchWidget() {
	const [enabled, setEnabled] = useState(false);
	const [open, setOpen] = useState(false);
	const [minimized, setMinimized] = useState(false);
	const [captionIndex, setCaptionIndex] = useState(0);

	useEffect(() => {
		setEnabled(getPublicRuntimeEnv().demoMode);
	}, []);

	useEffect(() => {
		if (!enabled || minimized || open) return;
		const id = setInterval(() => {
			setCaptionIndex((prev) => (prev + 1) % CAPTIONS.length);
		}, 4500);
		return () => clearInterval(id);
	}, [enabled, minimized, open]);

	if (!enabled) return null;

	return (
		<>
			<div className="fixed right-5 bottom-5 z-40">
				{minimized ? (
					<Button
						aria-label="Open product walkthrough"
						className="size-10 rounded-full border border-border/80 bg-background/95 shadow-md backdrop-blur-md transition-transform hover:scale-105"
						onClick={() => setMinimized(false)}
						size="icon"
						type="button"
						variant="outline"
					>
						<PlayIcon className="size-4 translate-x-[1px] fill-foreground text-foreground" />
					</Button>
				) : (
					<div className="flex items-center gap-1 rounded-full border border-border/80 bg-background/95 p-1 pr-2 shadow-md backdrop-blur-md transition-all hover:border-foreground/25 hover:shadow-lg">
						<button
							className="flex cursor-pointer items-center gap-2.5 rounded-full py-1 pr-2 pl-1 text-left"
							onClick={() => setOpen(true)}
							type="button"
						>
							<span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
								<PlayIcon className="size-3 translate-x-[0.5px] fill-current" />
							</span>
							<span className="font-medium text-foreground text-xs tracking-tight">
								{CAPTIONS[captionIndex]}
							</span>
						</button>
						<button
							aria-label="Minimize walkthrough pill"
							className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
							onClick={() => setMinimized(true)}
							type="button"
						>
							<XIcon className="size-3" />
						</button>
					</div>
				)}
			</div>

			<Dialog onOpenChange={setOpen} open={open}>
				<DialogContent className="data-[size=default]:!max-w-6xl h-[calc(100vh-4rem)] w-[calc(100vw-3rem)] gap-0 overflow-hidden rounded-2xl border border-border/70 bg-background p-0 shadow-2xl md:h-[calc(100vh-7rem)] md:w-[calc(100vw-8rem)]">
					<div className="flex items-center justify-between border-b px-5 py-3">
						<DialogTitle className="font-medium text-foreground text-sm tracking-tight">
							ReimburseX — {CAPTIONS[0]}
						</DialogTitle>
						<div className="flex items-center gap-2">
							<a
								className="inline-flex items-center gap-2 rounded-lg border border-border/80 bg-background px-3 py-1.5 font-medium text-foreground text-xs transition-colors hover:bg-muted"
								href={DRIVE_VIEW_URL}
								rel="noopener noreferrer"
								target="_blank"
							>
								<GoogleDriveLogo className="size-3.5" />
								<span>Drive</span>
							</a>
							<button
								aria-label="Close video"
								className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
								onClick={() => setOpen(false)}
								type="button"
							>
								<XIcon className="size-4" />
							</button>
						</div>
					</div>
					<div className="min-h-0 flex-1 bg-black p-2 sm:p-3">
						<div className="size-full overflow-hidden rounded-xl bg-black">
							<iframe
								allow="autoplay; fullscreen"
								allowFullScreen
								className="size-full border-0"
								src={DRIVE_EMBED_URL}
								title="ReimburseX Product Walkthrough"
							/>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</>
	);
}
