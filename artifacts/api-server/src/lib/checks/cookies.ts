import type { CategoryResult, CheckResult } from "./types.js";

interface CookieFlags {
  name: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string | null;
}

function parseCookieFlags(setCookieHeader: string): CookieFlags {
  const parts = setCookieHeader.split(/;\s*/);
  const namePart = parts[0] ?? "";
  const name = namePart.split("=")[0]?.trim() ?? "unknown";

  const lower = setCookieHeader.toLowerCase();
  const secure = lower.includes("secure");
  const httpOnly = lower.includes("httponly");

  let sameSite: string | null = null;
  const sameMatch = lower.match(/samesite=(\w+)/);
  if (sameMatch?.[1]) {
    sameSite = sameMatch[1];
  }

  return { name, secure, httpOnly, sameSite };
}

export function checkCookies(
  setCookieHeaders: string[]
): CategoryResult {
  if (setCookieHeaders.length === 0) {
    return {
      id: "cookies",
      label: "Cookie Security",
      score: 100,
      maxScore: 100,
      checks: [
        {
          id: "no-cookies",
          label: "No Cookies Set",
          passed: true,
          description:
            "No Set-Cookie headers were found on this response. Nothing to analyze.",
          detail: null,
          severity: "info",
        },
      ],
    };
  }

  const parsed = setCookieHeaders.map(parseCookieFlags);

  const allSecure = parsed.every((c) => c.secure);
  const allHttpOnly = parsed.every((c) => c.httpOnly);
  const allSameSite = parsed.every(
    (c) => c.sameSite !== null && ["strict", "lax"].includes(c.sameSite)
  );

  const insecureNames = parsed.filter((c) => !c.secure).map((c) => c.name);
  const noHttpOnlyNames = parsed.filter((c) => !c.httpOnly).map((c) => c.name);
  const noSameSiteNames = parsed
    .filter((c) => c.sameSite === null || !["strict", "lax"].includes(c.sameSite))
    .map((c) => c.name);

  const checks: CheckResult[] = [
    {
      id: "cookie-secure",
      label: "Secure Flag",
      passed: allSecure,
      description:
        "The Secure flag ensures cookies are only sent over HTTPS, preventing interception over unencrypted connections.",
      detail: allSecure
        ? `All ${parsed.length} cookie(s) have Secure flag`
        : `Missing on: ${insecureNames.join(", ")}`,
      severity: "high",
    },
    {
      id: "cookie-httponly",
      label: "HttpOnly Flag",
      passed: allHttpOnly,
      description:
        "The HttpOnly flag prevents JavaScript from accessing cookies, mitigating XSS-based cookie theft.",
      detail: allHttpOnly
        ? `All ${parsed.length} cookie(s) have HttpOnly flag`
        : `Missing on: ${noHttpOnlyNames.join(", ")}`,
      severity: "high",
    },
    {
      id: "cookie-samesite",
      label: "SameSite Attribute",
      passed: allSameSite,
      description:
        "SameSite=Strict or Lax restricts cross-site cookie sending, defending against CSRF attacks.",
      detail: allSameSite
        ? `All ${parsed.length} cookie(s) have SameSite=Strict or Lax`
        : `Missing or None on: ${noSameSiteNames.join(", ")}`,
      severity: "medium",
    },
  ];

  const scoreMap: Record<string, number> = {
    "cookie-secure": 40,
    "cookie-httponly": 40,
    "cookie-samesite": 20,
  };
  const maxScore = 100;
  const score = checks.reduce((acc, check) => {
    return check.passed ? acc + (scoreMap[check.id] ?? 0) : acc;
  }, 0);

  return {
    id: "cookies",
    label: "Cookie Security",
    score,
    maxScore,
    checks,
  };
}
