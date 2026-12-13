import { OrgSettingsAllowances } from "@/modules/settings/components/org";
import { OrgPolicyGuardrailsCard } from "@/modules/settings/components/org/policy-guardrails-card";

export default async function ServerPage() {
	return (
		<>
			<OrgSettingsAllowances />
			<OrgPolicyGuardrailsCard />
		</>
	);
}
