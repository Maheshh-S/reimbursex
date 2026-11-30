import type { Messages } from "@reimbursex/i18n";

declare module "next-intl" {
	interface AppConfig {
		Messages: Messages;
	}
}
