"use client";

import { Button, Field, FieldContent, FieldError, Input } from "@reimbursex/ui";
import { useForm } from "@tanstack/react-form";
import { ClockIcon, MailIcon, SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { ROUTES } from "@/lib/routes";
import { getPublicRuntimeEnv } from "@/lib/runtime-env/public";
import { cn } from "@/lib/utils";
import { authClient } from "@/server/better-auth/client";

const MAGIC_LINK_FORM_ID = "auth-magic-link-form";
const EMAIL_PASSWORD_FORM_ID = "auth-email-password-form";

const DEMO_EMAIL = "demo@maheshs.site";
const DEMO_PASSWORD = "Demo@1234567";
const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000;
const DEMO_END_STORAGE_KEY = "reimbursex_demo_window_end";

const magicLinkSchema = z.object({
	email: z.email(),
});

const emailPasswordSchema = z.object({
	name: z.string(),
	email: z.string().email(),
	password: z.string().min(8),
});

function formatCountdown(remainingMs: number) {
	const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	const pad = (n: number) => String(n).padStart(2, "0");
	return {
		days,
		hours: pad(hours),
		minutes: pad(minutes),
		seconds: pad(seconds),
	};
}

function DemoCountdownBadge() {
	const [remainingMs, setRemainingMs] = useState<number>(FIVE_DAYS_MS);

	useEffect(() => {
		let endAt = Number(window.localStorage.getItem(DEMO_END_STORAGE_KEY));
		if (!endAt || Number.isNaN(endAt) || endAt <= Date.now()) {
			endAt = Date.now() + FIVE_DAYS_MS;
			window.localStorage.setItem(DEMO_END_STORAGE_KEY, String(endAt));
		}

		const update = () => setRemainingMs(Math.max(0, endAt - Date.now()));
		update();
		const id = window.setInterval(update, 1000);
		return () => window.clearInterval(id);
	}, []);

	const { days, hours, minutes, seconds } = formatCountdown(remainingMs);

	return (
		<div className="mb-3 flex items-center justify-between rounded-md border border-amber-200 bg-amber-100/80 px-3 py-1.5 font-medium text-amber-900 text-xs dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
			<span className="flex items-center gap-1.5">
				<ClockIcon className="size-3.5 animate-pulse text-amber-600 dark:text-amber-400" />
				Demo Mode Active (5 Days)
			</span>
			<span className="font-mono font-semibold tabular-nums">
				{days}d {hours}h {minutes}m {seconds}s
			</span>
		</div>
	);
}

export function AuthForm({ className, ...props }: React.ComponentProps<"div">) {
	const router = useRouter();
	const t = useTranslations("modules.auth.form");
	const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");

	const magicLinkForm = useForm({
		defaultValues: { email: "" },
		validators: {
			onSubmit: magicLinkSchema,
		},
		onSubmit: async ({ value }) => {
			const email = value.email.trim().toLowerCase();

			const res = await authClient.signIn.magicLink({
				email,
				callbackURL: ROUTES.USER_DASHBOARD(),
				newUserCallbackURL: ROUTES.ONBOARDING(),
				errorCallbackURL: ROUTES.AUTH(),
			});

			if (res.error) {
				toast.error(t("magicLinkError"), { description: res.error.message });
				return;
			}

			router.push(ROUTES.AUTH_MAGIC_LINK_SENT(email));
		},
	});

	const emailPasswordForm = useForm({
		defaultValues: {
			name: "",
			email: "",
			password: "",
		},
		validators: { onSubmit: emailPasswordSchema },
		onSubmit: async ({ value }) => {
			const email = value.email.trim().toLowerCase();

			if (authMode === "signup") {
				const displayName = value.name.trim() || email.split("@")[0] || "User";
				const res = await authClient.signUp.email({
					name: displayName,
					email,
					password: value.password,
					callbackURL: ROUTES.ONBOARDING(),
				});

				if (res.error) {
					toast.error(res.error.message ?? "Could not create account");
					return;
				}

				toast.success("Account created! Welcome to ReimburseX.");
				router.push(ROUTES.ONBOARDING());
				return;
			}

			const res = await authClient.signIn.email({
				email,
				password: value.password,
			});

			if (res.error) {
				toast.error(res.error.message ?? t("signInError"));
				return;
			}

			router.push(ROUTES.USER_DASHBOARD());
		},
	});

	const [demoMode, setDemoMode] = useState(false);

	useEffect(() => {
		const isDemo = getPublicRuntimeEnv().demoMode;
		setDemoMode(isDemo);
		if (isDemo) {
			emailPasswordForm.setFieldValue("email", DEMO_EMAIL);
			emailPasswordForm.setFieldValue("password", DEMO_PASSWORD);
		}
	}, [emailPasswordForm]);

	const switchMode = (mode: "signin" | "signup") => {
		setAuthMode(mode);
		if (mode === "signup") {
			emailPasswordForm.setFieldValue("email", "");
			emailPasswordForm.setFieldValue("password", "");
		} else if (demoMode) {
			emailPasswordForm.setFieldValue("email", DEMO_EMAIL);
			emailPasswordForm.setFieldValue("password", DEMO_PASSWORD);
		} else {
			emailPasswordForm.setFieldValue("email", "");
			emailPasswordForm.setFieldValue("password", "");
		}
	};

	return (
		<div className={cn("flex flex-col gap-5", className)} {...props}>
			{/* ── Demo & Email/Password Box ───────────────────────────── */}
			<div
				className={cn(
					"rounded-xl border p-4 shadow-xs",
					demoMode
						? "border-amber-300/90 bg-amber-50/70 dark:border-amber-700/80 dark:bg-amber-950/30"
						: "border-border bg-card",
				)}
			>
				{demoMode ? <DemoCountdownBadge /> : null}

				<div
					className={cn(
						"mb-3 grid grid-cols-2 gap-1 rounded-lg p-1",
						demoMode ? "bg-amber-100/70 dark:bg-amber-900/30" : "bg-muted",
					)}
				>
					<button
						className={cn(
							"rounded-md py-1.5 font-semibold text-xs transition-colors",
							authMode === "signin"
								? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-100"
								: "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400",
						)}
						onClick={() => switchMode("signin")}
						type="button"
					>
						{demoMode ? "Sign In (Demo)" : "Sign In"}
					</button>
					<button
						className={cn(
							"rounded-md py-1.5 font-semibold text-xs transition-colors",
							authMode === "signup"
								? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-100"
								: "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400",
						)}
						onClick={() => switchMode("signup")}
						type="button"
					>
						Create Account
					</button>
				</div>

				<form
					className="flex flex-col gap-2.5"
					id={EMAIL_PASSWORD_FORM_ID}
					onSubmit={(e) => {
						e.preventDefault();
						emailPasswordForm.handleSubmit();
					}}
				>
					{authMode === "signup" && (
						<emailPasswordForm.Field name="name">
							{({ state, ...field }) => (
								<Input
									aria-label="Full Name"
									autoComplete="name"
									className="bg-white dark:bg-zinc-900"
									id={field.name}
									name={field.name}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
									placeholder="Full Name (e.g. Aarav Sharma)"
									type="text"
									value={state.value}
								/>
							)}
						</emailPasswordForm.Field>
					)}

					<emailPasswordForm.Field name="email">
						{({ state, ...field }) => (
							<Input
								aria-label="Email"
								autoComplete="email"
								className="bg-white dark:bg-zinc-900"
								id={field.name}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
								placeholder="you@example.com"
								type="email"
								value={state.value}
							/>
						)}
					</emailPasswordForm.Field>

					<emailPasswordForm.Field name="password">
						{({ state, ...field }) => (
							<Input
								aria-label="Password"
								autoComplete={
									authMode === "signup" ? "new-password" : "current-password"
								}
								className="bg-white dark:bg-zinc-900"
								id={field.name}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
								placeholder="Password (min. 8 characters)"
								type="password"
								value={state.value}
							/>
						)}
					</emailPasswordForm.Field>

					<emailPasswordForm.Subscribe
						selector={(state) => ({ isSubmitting: state.isSubmitting })}
					>
						{({ isSubmitting }) => (
							<Button
								className="mt-0.5 w-full"
								disabled={isSubmitting}
								form={EMAIL_PASSWORD_FORM_ID}
								size="lg"
								type="submit"
							>
								<SparklesIcon className="mr-1.5 size-4" />
								{isSubmitting
									? authMode === "signup"
										? "Creating account…"
										: "Signing in…"
									: authMode === "signup"
										? "Sign Up with Email"
										: demoMode
											? "Sign In with Demo / Password"
											: "Sign In with Password"}
							</Button>
						)}
					</emailPasswordForm.Subscribe>
				</form>

				{demoMode && authMode === "signin" && (
					<p className="mt-2.5 text-center text-amber-800 text-xs dark:text-amber-300">
						Demo Email: <strong className="select-all">{DEMO_EMAIL}</strong> ·
						Password: <strong className="select-all">{DEMO_PASSWORD}</strong>
					</p>
				)}
			</div>

			{/* ── Divider ────────────────────────────────────────────── */}
			<div className="flex items-center justify-center gap-2">
				<div className="h-px grow bg-base-200" />
				<span className="shrink-0 text-base-500 text-xs uppercase">
					or sign in with magic link
				</span>
				<div className="h-px grow bg-base-200" />
			</div>

			{/* ── Magic-link form (via Resend) ───────────────────────── */}
			<form
				className="flex flex-col gap-3"
				id={MAGIC_LINK_FORM_ID}
				onSubmit={(e) => {
					e.preventDefault();
					magicLinkForm.handleSubmit();
				}}
			>
				<magicLinkForm.Field name={"email"}>
					{({ state, ...field }) => {
						const isInvalid = !state.meta.isValid && state.meta.isTouched;

						return (
							<Field data-invalid={isInvalid}>
								<FieldContent>
									<Input
										aria-invalid={isInvalid}
										aria-label={t("emailLabel")}
										autoComplete="email"
										className="bg-white dark:bg-zinc-900"
										id={`magic-${field.name}`}
										name={field.name}
										onBlur={field.handleBlur}
										onChange={(e) => field.handleChange(e.target.value)}
										placeholder="Enter your email for a sign-in link"
										type="email"
										value={state.value}
									/>
									{isInvalid && <FieldError>{t("emailRequired")}</FieldError>}
								</FieldContent>
							</Field>
						);
					}}
				</magicLinkForm.Field>

				<magicLinkForm.Subscribe
					selector={(state) => ({
						isSubmitting: state.isSubmitting,
						isDefaultValue: state.isDefaultValue,
					})}
				>
					{({ isSubmitting, isDefaultValue }) => (
						<Button
							className={"w-full"}
							disabled={isSubmitting || isDefaultValue}
							form={MAGIC_LINK_FORM_ID}
							size={"lg"}
							type="submit"
							variant="outline"
						>
							<MailIcon className="mr-1.5 size-4" />
							{isSubmitting ? "Sending link…" : t("continueWithEmail")}
						</Button>
					)}
				</magicLinkForm.Subscribe>
			</form>
		</div>
	);
}
