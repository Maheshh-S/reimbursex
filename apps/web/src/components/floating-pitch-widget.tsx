"use client";

import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@reimbursex/ui";
import { ExternalLinkIcon, PlayIcon, SparklesIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";

const DRIVE_VIEW_URL =
	"https://drive.google.com/file/d/19rLxze4qbM_v54W3-2w7iES14Dp6BFGp/view?usp=sharing";
const DRIVE_EMBED_URL =
	"https://drive.google.com/file/d/19rLxze4qbM_v54W3-2w7iES14Dp6BFGp/preview";

const MICRO_MESSAGES = [
	"Watch 5-Min Founder Pitch",
	"Zero AI Inside • Runs on Claude MCP",
	"See VVIET Clubs + UPI QR Live",
	"Click to play HD walkthrough",
];

export function FloatingPitchWidget() {
	const [open, setOpen] = useState(false);
	const [minimized, setMinimized] = useState(false);
	const [msgIndex, setMsgIndex] = useState(0);

	useEffect(() => {
		if (minimized || open) return;
		const id = setInterval(() => {
			setMsgIndex((prev) => (prev + 1) % MICRO_MESSAGES.length);
		}, 4500);
		return () => clearInterval(id);
	}, [minimized, open]);

	return (
		<>
			<div className="fixed right-5 bottom-5 z-40 flex items-center gap-2">
				{minimized ? (
					<Button
						aria-label="Open pitch video"
						className="size-11 rounded-full border bg-background/95 shadow-lg backdrop-blur-md hover:scale-105"
						onClick={() => setMinimized(false)}
						size="icon"
						type="button"
						variant="outline"
					>
						<PlayIcon className="size-4 fill-violet-600 text-violet-600" />
					</Button>
				) : (
					<div className="group flex items-center rounded-full border border-violet-500/30 bg-background/95 p-1 pr-2 shadow-lg backdrop-blur-md transition-all hover:border-violet-500/60 hover:shadow-xl">
						<button
							className="flex cursor-pointer items-center gap-2.5 rounded-full py-1 pr-2 pl-1.5 text-left"
							onClick={() => setOpen(true)}
							type="button"
						>
							<span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white shadow-xs transition-transform group-hover:scale-105">
								<PlayIcon className="size-3.5 translate-x-[1px] fill-current" />
								<span className="absolute -top-0.5 -right-0.5 flex size-2.5">
									<span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
									<span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
								</span>
							</span>
							<div className="flex flex-col pr-1">
								<span className="flex items-center gap-1 font-semibold text-foreground text-xs leading-tight">
									<SparklesIcon className="size-3 text-violet-600" />
									{MICRO_MESSAGES[msgIndex]}
								</span>
								<span className="text-[11px] text-muted-foreground leading-tight">
									HD Walkthrough • Click to play
								</span>
							</div>
						</button>
						<button
							aria-label="Minimize pitch video widget"
							className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
							onClick={() => setMinimized(true)}
							type="button"
						>
							<XIcon className="size-3.5" />
						</button>
					</div>
				)}
			</div>

			<Dialog onOpenChange={setOpen} open={open}>
				<DialogContent className="max-w-4xl gap-3 p-4 sm:p-6">
					<DialogHeader className="flex-row items-center justify-between gap-4 pr-6">
						<div className="space-y-1">
							<DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
								<SparklesIcon className="size-4 text-violet-600" />
								ReimburseX — Founder Pitch &amp; Live MCP Walkthrough
							</DialogTitle>
							<DialogDescription className="text-xs sm:text-sm">
								Zero AI inside ReimburseX • Runs on Claude via Streamable HTTP MCP
							</DialogDescription>
						</div>
						<a
							className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-medium text-xs transition-colors hover:bg-muted"
							href={DRIVE_VIEW_URL}
							rel="noopener noreferrer"
							target="_blank"
						>
							Open in Drive
							<ExternalLinkIcon className="size-3.5" />
						</a>
					</DialogHeader>
					<div className="aspect-video w-full overflow-hidden rounded-lg border bg-black">
						<iframe
							allow="autoplay; fullscreen"
							allowFullScreen
							className="size-full"
							src={DRIVE_EMBED_URL}
							title="ReimburseX Founder Pitch Video"
						/>
					</div>
				</DialogContent>
			</Dialog>
		</>
	);
}
