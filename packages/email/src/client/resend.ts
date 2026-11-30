// ================================================
// Resend email client (drop-in replacement for Scaleway)
// Keeps the same interface so emailer.tsx needs no changes.
// ================================================

import { render, toPlainText } from "@react-email/render";
import type { ReactElement } from "react";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

const MAX_ATTEMPTS = 3;
const SEND_TIMEOUT_MS = 15_000;

export interface EmailAddress {
	name: string;
	email: string;
}

export interface SendInput {
	from: EmailAddress;
	to: string[];
	subject: string;
	react: ReactElement;
}

export type SendResult =
	| { ok: true; messageIds: string[] }
	| { ok: false; status: number; error: string };

export interface ResendClientConfig {
	apiKey: string;
	/** Base delay between retries, multiplied by the attempt number. */
	retryDelayMs?: number;
	/** Deadline for the whole send, retries included. */
	timeoutMs?: number;
}

export interface ResendClient {
	send(input: SendInput): Promise<SendResult>;
}

function isRetryable(status: number): boolean {
	return status === 429 || status >= 500;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
	if (signal.aborted) {
		return Promise.resolve();
	}
	return new Promise((resolve) => {
		const done = () => {
			clearTimeout(timer);
			signal.removeEventListener("abort", done);
			resolve();
		};
		const timer = setTimeout(done, ms);
		signal.addEventListener("abort", done, { once: true });
	});
}

function parseJson(body: string): unknown {
	try {
		return JSON.parse(body);
	} catch {
		return undefined;
	}
}

function errorFrom(body: string): string {
	const parsed = parseJson(body);
	if (
		typeof parsed === "object" &&
		parsed !== null &&
		"message" in parsed &&
		typeof parsed.message === "string"
	) {
		return parsed.message;
	}
	if (
		typeof parsed === "object" &&
		parsed !== null &&
		"name" in parsed &&
		typeof parsed.name === "string"
	) {
		return parsed.name;
	}
	return body.trim();
}

function messageIdsFrom(payload: unknown): string[] {
	if (
		typeof payload !== "object" ||
		payload === null ||
		!("id" in payload) ||
		typeof payload.id !== "string"
	) {
		return [];
	}
	return [payload.id];
}

export function createResendClient({
	apiKey,
	retryDelayMs = 250,
	timeoutMs = SEND_TIMEOUT_MS,
}: ResendClientConfig): ResendClient {
	async function attempt(
		body: string,
		signal: AbortSignal,
	): Promise<SendResult> {
		let response: Response;
		try {
			response = await fetch(RESEND_ENDPOINT, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${apiKey}`,
					"Content-Type": "application/json",
				},
				body,
				signal,
			});
		} catch (cause) {
			return {
				ok: false,
				status: 0,
				error: cause instanceof Error ? cause.message : String(cause),
			};
		}

		let payload: string;
		try {
			payload = await response.text();
		} catch {
			payload = "";
		}

		if (!response.ok) {
			return {
				ok: false,
				status: response.status,
				error: errorFrom(payload),
			};
		}

		return {
			ok: true,
			messageIds: messageIdsFrom(parseJson(payload)),
		};
	}

	return {
		async send({ from, to, subject, react }) {
			const html = await render(react);
			const text = toPlainText(html);

			// Resend uses "Name <email>" format for `from`, not an object
			const fromString = from.name ? `${from.name} <${from.email}>` : from.email;

			const body = JSON.stringify({
				from: fromString,
				to,
				subject,
				html,
				text,
			});

			const signal = AbortSignal.timeout(timeoutMs);

			let result = await attempt(body, signal);
			for (let n = 2; n <= MAX_ATTEMPTS && !result.ok; n++) {
				if (!isRetryable(result.status)) {
					return result;
				}
				await sleep(retryDelayMs * (n - 1), signal);
				result = await attempt(body, signal);
			}
			return result;
		},
	};
}
