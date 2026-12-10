"use client";

import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Textarea,
} from "@reimbursex/ui";
import { MessageSquarePlusIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getPublicRuntimeEnv } from "@/lib/runtime-env/public";

export function BetaFeedbackButton() {
	const pathname = usePathname();
	const [enabled, setEnabled] = useState(false);
	const [open, setOpen] = useState(false);
	const [message, setMessage] = useState("");
	const [sending, setSending] = useState(false);

	useEffect(() => {
		setEnabled(getPublicRuntimeEnv().demoMode);
	}, []);

	if (!enabled) return null;

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (message.trim().length < 5) {
			toast.error("Please enter at least 5 characters");
			return;
		}
		setSending(true);
		try {
			const res = await fetch("/api/feedback", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ message: message.trim(), page: pathname }),
			});
			if (!res.ok) throw new Error("Failed");
			toast.success("Feedback sent — thank you!");
			setMessage("");
			setOpen(false);
		} catch {
			toast.error("Could not send feedback right now");
		} finally {
			setSending(false);
		}
	}

	return (
		<Dialog onOpenChange={setOpen} open={open}>
			<DialogTrigger
				render={
					<Button
						aria-label="Send beta feedback"
						className="rounded-full"
						size="icon-lg"
						variant="ghost"
					>
						<MessageSquarePlusIcon />
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Beta Feedback</DialogTitle>
					<DialogDescription>
						Found a bug or have an idea? Send it straight to the founder.
					</DialogDescription>
				</DialogHeader>
				<form className="space-y-4 px-6 pb-5" onSubmit={handleSubmit}>
					<Textarea
						onChange={(e) => setMessage(e.target.value)}
						placeholder="Tell us what worked well or what felt slow/broken..."
						rows={4}
						value={message}
					/>
					<DialogFooter>
						<Button disabled={sending} size="sm" type="submit">
							{sending ? "Sending..." : "Send Feedback"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
