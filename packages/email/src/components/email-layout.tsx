import {
	Body,
	Button,
	Container,
	Head,
	Hr,
	Html,
	Preview,
	Section,
	Tailwind,
	Text,
} from "@react-email/components";
import { createAppTranslator } from "@reimbursex/i18n";
import type { ReactNode } from "react";

interface EmailLayoutProps {
	/** The line a mail client shows beside the subject. */
	preview: string;
	logoUrl: string;
	heading: ReactNode;
	/** Why the recipient is getting this mail, in small print below the line. */
	footer: ReactNode;
	/** What this mail says: its paragraphs and its call to action. */
	children: ReactNode;
}

/**
 * Shared layout for all ReimburseX transactional emails.
 */
export function EmailLayout({
	preview,
	heading,
	footer,
	children,
}: EmailLayoutProps) {
	const tShared = createAppTranslator({ namespace: "emails.shared" });

	return (
		<Html>
			<Head />
			<Tailwind config={{}}>
				<Body className="bg-zinc-100 py-8 font-sans text-zinc-800">
					<Preview>{preview}</Preview>
					<Container className="mx-auto max-w-lg rounded-xl border border-zinc-200 bg-white px-8 py-8">
						<Text className="m-0 font-bold text-xl text-zinc-900 tracking-tight">
							Reimburse<span style={{ color: "#D97706" }}>X</span>
						</Text>
						<Text className="mt-8 mb-4 font-semibold text-2xl text-zinc-900">
							{heading}
						</Text>
						<Section>
							{children}
							<Text className="mt-6 text-sm text-zinc-600">
								{tShared.rich("supportPrompt", {
									email: (chunks) => (
										<Button
											href="mailto:contact@maheshs.site"
											style={{ color: "#D97706", textDecoration: "underline" }}
										>
											{chunks}
										</Button>
									),
								})}
							</Text>
							<Text className="mt-4 text-sm text-zinc-700">
								{tShared("regards")}
								<br />
								<strong>{tShared("team")}</strong>
							</Text>
							<Hr className="my-6 border-zinc-200" />
							<Text className="text-xs text-zinc-500 leading-relaxed">{footer}</Text>
						</Section>
					</Container>
				</Body>
			</Tailwind>
		</Html>
	);
}
