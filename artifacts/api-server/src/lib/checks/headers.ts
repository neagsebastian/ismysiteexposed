import type { CategoryResult, CheckResult } from "./types.js";

const HEADER_CHECKS: Array<{
  id: string;
  label: string;
  header: string;
  description: string;
  severity: CheckResult["severity"];
}> = [
  {
    id: "csp",
    label: "Content-Security-Policy",
    header: "content-security-policy",
    description:
      "Prevents cross-site scripting (XSS) and data injection attacks by controlling which resources the browser is allowed to load.",
    severity: "critical",
  },
  {
    id: "hsts",
    label: "Strict-Transport-Security",
    header: "strict-transport-security",
    description:
      "Forces browsers to use HTTPS exclusively, preventing protocol downgrade attacks and cookie hijacking.",
    severity: "critical",
  },
  {
    id: "x-frame",
    label: "X-Frame-Options",
    header: "x-frame-options",
    description:
      "Prevents your site from being embedded in iframes on other domains, blocking clickjacking attacks.",
    severity: "high",
  },
  {
    id: "x-content-type",
    label: "X-Content-Type-Options",
    header: "x-content-type-options",
    description:
      'Tells browsers not to sniff the MIME type of responses. Prevents attacks based on MIME type confusion (e.g., a text file treated as JavaScript).',
    severity: "medium",
  },
  {
    id: "referrer-policy",
    label: "Referrer-Policy",
    header: "referrer-policy",
    description:
      "Controls how much referrer information is included with requests, protecting user privacy and preventing sensitive URL leakage.",
    severity: "medium",
  },
  {
    id: "permissions-policy",
    label: "Permissions-Policy",
    header: "permissions-policy",
    description:
      "Restricts which browser features (camera, microphone, geolocation, etc.) the page and embedded iframes can access.",
    severity: "low",
  },
];

const WEIGHTS: Record<string, number> = {
  csp: 25,
  hsts: 25,
  "x-frame": 15,
  "x-content-type": 15,
  "referrer-policy": 10,
  "permissions-policy": 10,
};

export function checkSecurityHeaders(
  headers: Record<string, string>
): CategoryResult {
  const checks: CheckResult[] = HEADER_CHECKS.map(
    ({ id, label, header, description, severity }) => {
      const value = headers[header] ?? null;
      return {
        id,
        label,
        passed: value !== null,
        description,
        detail: value,
        severity,
      };
    }
  );

  const maxScore = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
  const score = checks.reduce((acc, check) => {
    return check.passed ? acc + (WEIGHTS[check.id] ?? 0) : acc;
  }, 0);

  return {
    id: "security-headers",
    label: "Security Headers",
    score,
    maxScore,
    checks,
  };
}
