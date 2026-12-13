"use client";

import { Button, Field, FieldError, Input } from "@reimbursex/ui";
import { useForm } from "@tanstack/react-form";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { selfServeRefusalOf } from "@/lib/organization";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";

const CREATE_ORG_FORM_ID = "onboarding-create-organization-form";

const ORG_TYPE_OPTIONS = [
	{ value: "STARTUP", label: "Startup / Tech" },
	{ value: "ENTERPRISE", label: "Enterprise" },
	{ value: "COLLEGE_CLUB", label: "College Club" },
	{ value: "SCHOOL", label: "School / Academy" },
	{ value: "NGO", label: "NGO / Non-Profit" },
	{ value: "AGENCY", label: "Agency / Studio" },
	{ value: "COMMUNITY", label: "Community / Team" },
	{ value: "CUSTOM", label: "Custom" },
] as const;

const CURRENCY_OPTIONS = [
	{ code: "INR", label: "₹ INR — Indian Rupee" },
	{ code: "USD", label: "$ USD — US Dollar" },
	{ code: "EUR", label: "€ EUR — Euro" },
	{ code: "GBP", label: "£ GBP — British Pound" },
	{ code: "SGD", label: "S$ SGD — Singapore Dollar" },
	{ code: "AED", label: "د.إ AED — UAE Dirham" },
	{ code: "JPY", label: "¥ JPY — Japanese Yen" },
	{ code: "CAD", label: "C$ CAD — Canadian Dollar" },
	{ code: "AUD", label: "A$ AUD — Australian Dollar" },
] as const;

const LOCALE_OPTIONS = [
	{ code: "en", label: "English" },
	{ code: "hi", label: "हिन्दी (Hindi)" },
	{ code: "de", label: "Deutsch (German)" },
	{ code: "es", label: "Español (Spanish)" },
	{ code: "fr", label: "Français (French)" },
	{ code: "ja", label: "日本語 (Japanese)" },
	{ code: "ar", label: "العربية (Arabic)" },
] as const;

type OrgTypeValue = (typeof ORG_TYPE_OPTIONS)[number]["value"];
type LocaleValue = (typeof LOCALE_OPTIONS)[number]["code"];

const formSchema = z.object({
	name: z.string().trim().min(1).max(100),
});

function OnboardingCreateOrganizationForm({
	className,
	userEmail,
	...props
}: React.ComponentProps<"form"> & { userEmail: string }) {
	const t = useTranslations("modules.onboarding.create");
	const [orgType, setOrgType] = useState<OrgTypeValue>("STARTUP");
	const [baseCurrency, setBaseCurrency] = useState("INR");
	const [defaultLocale, setDefaultLocale] = useState<LocaleValue>("en");

	const createOrg = api.organization.createSelfServe.useMutation({
		onSuccess: () => {
			window.location.assign(ROUTES.ONBOARDING());
		},
		onError: (error) => {
			const description = selfServeRefusalOf(error)
				? t("needsVerification", { email: userEmail })
				: error.message;

			toast.error(t("createFailed"), { description });
		},
	});

	const form = useForm({
		defaultValues: { name: "" },
		validators: {
			onSubmit: formSchema,
		},
		onSubmit: async ({ value }) => {
			await createOrg.mutateAsync({
				name: value.name.trim(),
				orgType,
				baseCurrency,
				defaultLocale,
			});
		},
	});

	return (
		<form
			className={cn("flex flex-col gap-4", className)}
			id={CREATE_ORG_FORM_ID}
			onSubmit={(e) => {
				e.preventDefault();
				form.handleSubmit();
			}}
			{...props}
		>
			<form.Field name={"name"}>
				{({ state, ...field }) => {
					const isInvalid = !state.meta.isValid && state.meta.isTouched;

					return (
						<Field data-invalid={isInvalid}>
							<Input
								aria-invalid={isInvalid}
								aria-label={t("nameLabel")}
								autoFocus
								className={"bg-white"}
								id={field.name}
								maxLength={100}
								name={field.name}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
								placeholder={t("namePlaceholder")}
								value={state.value}
							/>
							{isInvalid && <FieldError>{t("nameRequired")}</FieldError>}
						</Field>
					);
				}}
			</form.Field>

			<div className="space-y-1.5">
				<span className="font-medium text-muted-foreground text-xs">
					Organization Type (auto-configures Cost Centers &amp; policies)
				</span>
				<div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
					{ORG_TYPE_OPTIONS.map((opt) => (
						<button
							className={cn(
								"rounded-lg border px-2.5 py-2 text-left text-xs transition-colors",
								orgType === opt.value
									? "border-primary bg-primary/10 font-semibold text-foreground"
									: "bg-white text-muted-foreground hover:border-foreground/30",
							)}
							key={opt.value}
							onClick={() => setOrgType(opt.value)}
							type="button"
						>
							{opt.label}
						</button>
					))}
				</div>
			</div>

			<div className="grid gap-3 sm:grid-cols-2">
				<label className="space-y-1 text-xs">
					<span className="font-medium text-muted-foreground">
						Base Settlement Currency
					</span>
					<select
						className="h-9 w-full rounded-md border bg-white px-2.5 text-sm"
						onChange={(e) => setBaseCurrency(e.target.value)}
						value={baseCurrency}
					>
						{CURRENCY_OPTIONS.map((c) => (
							<option key={c.code} value={c.code}>
								{c.label}
							</option>
						))}
					</select>
				</label>

				<label className="space-y-1 text-xs">
					<span className="font-medium text-muted-foreground">
						Workspace Language
					</span>
					<select
						className="h-9 w-full rounded-md border bg-white px-2.5 text-sm"
						onChange={(e) => setDefaultLocale(e.target.value as LocaleValue)}
						value={defaultLocale}
					>
						{LOCALE_OPTIONS.map((l) => (
							<option key={l.code} value={l.code}>
								{l.label}
							</option>
						))}
					</select>
				</label>
			</div>

			<form.Subscribe
				selector={(state) => [state.isSubmitting, state.values.name] as const}
			>
				{([isSubmitting, name]) => (
					<Button
						disabled={
							isSubmitting || createOrg.isSuccess || String(name).trim() === ""
						}
						form={CREATE_ORG_FORM_ID}
						type="submit"
					>
						{t("submit")}
					</Button>
				)}
			</form.Subscribe>
		</form>
	);
}

export { OnboardingCreateOrganizationForm };
