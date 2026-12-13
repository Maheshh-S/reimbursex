"use client";

import { Badge, Button } from "@reimbursex/ui";
import { KeyIcon, PlusIcon, Trash2Icon, WebhookIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/trpc/react";

const ALL_EVENTS = [
	"report.submitted",
	"report.accepted",
	"report.rejected",
	"report.paid",
	"prespend.created",
	"prespend.approved",
] as const;

export default function OrgDevelopersPage() {
	const utils = api.useUtils();
	const { data: apiKeys = [] } = api.developer.listApiKeys.useQuery();
	const { data: webhooks = [] } = api.developer.listWebhooks.useQuery();

	const [keyName, setKeyName] = useState("");
	const [revealedKey, setRevealedKey] = useState<string | null>(null);
	const [webhookUrl, setWebhookUrl] = useState("");
	const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

	const createKeyMutation = api.developer.createApiKey.useMutation({
		onSuccess: (res) => {
			setRevealedKey(res.rawKey);
			setKeyName("");
			toast.success("API key created — copy it now!");
			void utils.developer.listApiKeys.invalidate();
		},
		onError: (e) => toast.error(e.message),
	});

	const revokeKeyMutation = api.developer.revokeApiKey.useMutation({
		onSuccess: () => {
			toast.success("API key revoked");
			void utils.developer.listApiKeys.invalidate();
		},
	});

	const createWebhookMutation = api.developer.createWebhook.useMutation({
		onSuccess: (res) => {
			setRevealedSecret(res.secret);
			setWebhookUrl("");
			toast.success("Webhook endpoint added");
			void utils.developer.listWebhooks.invalidate();
		},
		onError: (e) => toast.error(e.message),
	});

	const deleteWebhookMutation = api.developer.deleteWebhook.useMutation({
		onSuccess: () => {
			toast.success("Webhook deleted");
			void utils.developer.listWebhooks.invalidate();
		},
	});

	return (
		<div className="mx-auto max-w-4xl space-y-8 p-6">
			<div>
				<h1 className="font-bold text-2xl tracking-tight">
					Developer API &amp; Webhooks v2
				</h1>
				<p className="mt-1 text-muted-foreground text-sm">
					Connect Zapier, n8n, Make, or your ERP using scoped Bearer API keys (
					<code className="font-mono text-xs">GET /api/v1/reports</code>) and
					HMAC-SHA256 signed webhooks.
				</p>
			</div>

			{/* API Keys */}
			<section className="space-y-4 rounded-xl border bg-card p-5">
				<div className="flex items-center gap-2 font-semibold text-base">
					<KeyIcon className="size-4" />
					Organization API Keys
				</div>

				{revealedKey ? (
					<div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs">
						<p className="font-medium">
							Copy your new API key now (shown only once):
						</p>
						<code className="mt-1 block break-all font-mono">{revealedKey}</code>
					</div>
				) : null}

				<form
					className="flex gap-2"
					onSubmit={(e) => {
						e.preventDefault();
						if (!keyName.trim()) return;
						createKeyMutation.mutate({ name: keyName.trim() });
					}}
				>
					<input
						className="flex-1 rounded-lg border bg-background px-3 py-2 text-sm"
						onChange={(e) => setKeyName(e.target.value)}
						placeholder="e.g. Zapier Production Sync"
						value={keyName}
					/>
					<Button disabled={createKeyMutation.isPending} type="submit">
						<PlusIcon className="size-4" />
						Create Key
					</Button>
				</form>

				<div className="divide-y rounded-lg border">
					{apiKeys.length === 0 ? (
						<p className="p-4 text-muted-foreground text-xs">No API keys yet.</p>
					) : (
						apiKeys.map((k) => (
							<div
								className="flex items-center justify-between gap-3 p-3 text-sm"
								key={k.id}
							>
								<div>
									<div className="flex items-center gap-2 font-medium">
										<span>{k.name}</span>
										{k.revokedAt ? (
											<Badge variant="outline">Revoked</Badge>
										) : (
											<Badge variant="outline">Active</Badge>
										)}
									</div>
									<p className="font-mono text-muted-foreground text-xs">
										{k.keyPrefix}••••••••
									</p>
								</div>
								{!k.revokedAt ? (
									<Button
										onClick={() => revokeKeyMutation.mutate({ id: k.id })}
										size="sm"
										variant="outline"
									>
										Revoke
									</Button>
								) : null}
							</div>
						))
					)}
				</div>
			</section>

			{/* Webhooks v2 */}
			<section className="space-y-4 rounded-xl border bg-card p-5">
				<div className="flex items-center gap-2 font-semibold text-base">
					<WebhookIcon className="size-4" />
					Signed Outbound Webhooks
				</div>

				{revealedSecret ? (
					<div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs">
						<p className="font-medium">Webhook HMAC Signing Secret (copy now):</p>
						<code className="mt-1 block break-all font-mono">{revealedSecret}</code>
					</div>
				) : null}

				<form
					className="flex gap-2"
					onSubmit={(e) => {
						e.preventDefault();
						if (!webhookUrl.trim()) return;
						createWebhookMutation.mutate({
							url: webhookUrl.trim(),
							events: [...ALL_EVENTS],
						});
					}}
				>
					<input
						className="flex-1 rounded-lg border bg-background px-3 py-2 text-sm"
						onChange={(e) => setWebhookUrl(e.target.value)}
						placeholder="https://hooks.yourapp.com/reimbursex"
						type="url"
						value={webhookUrl}
					/>
					<Button disabled={createWebhookMutation.isPending} type="submit">
						<PlusIcon className="size-4" />
						Add Webhook
					</Button>
				</form>

				<div className="divide-y rounded-lg border">
					{webhooks.length === 0 ? (
						<p className="p-4 text-muted-foreground text-xs">
							No outbound webhooks configured.
						</p>
					) : (
						webhooks.map((wh) => (
							<div
								className="flex items-center justify-between gap-3 p-3 text-sm"
								key={wh.id}
							>
								<div className="min-w-0">
									<p className="truncate font-medium font-mono text-xs">{wh.url}</p>
									<p className="mt-0.5 text-muted-foreground text-xs">
										Events: {wh.events.join(", ")}
										{wh.lastStatus != null ? ` • Last HTTP ${wh.lastStatus}` : ""}
									</p>
								</div>
								<Button
									onClick={() => deleteWebhookMutation.mutate({ id: wh.id })}
									size="sm"
									variant="outline"
								>
									<Trash2Icon className="size-4" />
								</Button>
							</div>
						))
					)}
				</div>
			</section>
		</div>
	);
}
