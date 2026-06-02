import dns from "dns/promises";
import type { CategoryResult, CheckResult } from "./types.js";

async function getTxtRecords(hostname: string): Promise<string[]> {
  try {
    const records = await dns.resolveTxt(hostname);
    return records.flat();
  } catch {
    return [];
  }
}

export async function checkDNSSecurity(hostname: string): Promise<CategoryResult> {
  const txtRecords = await getTxtRecords(hostname);
  const dmarcRecords = await getTxtRecords(`_dmarc.${hostname}`);

  const spfRecord =
    txtRecords.find((r) => r.startsWith("v=spf1")) ?? null;
  const dmarcRecord =
    dmarcRecords.find((r) => r.startsWith("v=DMARC1")) ?? null;

  const checks: CheckResult[] = [
    {
      id: "spf",
      label: "SPF Record",
      passed: spfRecord !== null,
      description:
        "Sender Policy Framework (SPF) specifies which mail servers are authorized to send email on behalf of your domain, helping prevent email spoofing.",
      detail: spfRecord,
      severity: "high",
    },
    {
      id: "dmarc",
      label: "DMARC Record",
      passed: dmarcRecord !== null,
      description:
        "DMARC builds on SPF and DKIM to give domain owners control over what happens to unauthenticated email, significantly reducing phishing and spoofing.",
      detail: dmarcRecord,
      severity: "high",
    },
  ];

  const scoreMap: Record<string, number> = {
    spf: 50,
    dmarc: 50,
  };
  const maxScore = 100;
  const score = checks.reduce((acc, check) => {
    return check.passed ? acc + (scoreMap[check.id] ?? 0) : acc;
  }, 0);

  return {
    id: "dns",
    label: "DNS / Email Security",
    score,
    maxScore,
    checks,
  };
}
