import QRCode from "qrcode";

type ValidateIban = (
	iban: string,
) => Promise<{ valid: boolean; bic: string | null }>;

const INDIAN_UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
const INDIAN_ACCT_IFSC_REGEX =
	/^(\d{9,18})\s*[/|-]\s*([A-Za-z]{4}0[A-Za-z0-9]{6})$/;

/**
 * Resolves a stored payout identifier (UPI ID or Account / IFSC) into a
 * standard NPCI UPI payee address (`pa`).
 */
function toUpiPayeeAddress(raw: string): string {
	const trimmed = raw.trim();
	if (INDIAN_UPI_REGEX.test(trimmed)) {
		return trimmed;
	}
	const acctMatch = INDIAN_ACCT_IFSC_REGEX.exec(trimmed);
	if (acctMatch?.[1] && acctMatch?.[2]) {
		return `${acctMatch[1]}@${acctMatch[2].toUpperCase()}.ifsc.npci`;
	}
	return trimmed.replace(/\s+/g, "");
}

/**
 * Generates an Indian UPI Payment QR Code (`upi://pay?...&cu=INR`) as a data URI.
 */
async function generateEPCCode(config: {
	iban: string;
	name: string;
	amount: number;
	tag: string;
	validateIban: ValidateIban;
}): Promise<string> {
	const { iban, name, amount, tag } = config;

	const pa = toUpiPayeeAddress(iban);
	if (!pa) {
		throw new Error("Unable to verify the provided payout details");
	}

	const params = new URLSearchParams({
		pa,
		pn: name.trim(),
		am: amount.toFixed(2),
		cu: "INR",
		tn: `ReimburseX Report #${tag}`,
	});

	const payload = `upi://pay?${params.toString()}`;

	const uri = await QRCode.toDataURL(payload, {
		type: "image/png",
		margin: 1,
		width: 1024,
		errorCorrectionLevel: "medium",
	});

	return uri;
}

export { generateEPCCode };
