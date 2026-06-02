import type { CategoryResult, CheckResult } from "./types.js";

const VERSION_PATTERN = /[\d.]+/;

export function checkInfoDisclosure(
  headers: Record<string, string>
): CategoryResult {
  const checks: CheckResult[] = [];

  const serverHeader = headers["server"] ?? null;
  const serverLeaksVersion =
    serverHeader !== null && VERSION_PATTERN.test(serverHeader);
  checks.push({
    id: "server-header",
    label: "Server Header",
    passed: serverHeader === null || !serverLeaksVersion,
    description:
      'The Server header can expose the web server software and version (e.g. "Apache/2.4.51"). Attackers use this to find known CVEs for that exact version.',
    detail: serverHeader ?? "Not present",
    severity: "medium",
  });

  const poweredBy = headers["x-powered-by"] ?? null;
  checks.push({
    id: "x-powered-by",
    label: "X-Powered-By Header",
    passed: poweredBy === null,
    description:
      'X-Powered-By reveals the framework or runtime (e.g. "Express", "PHP/8.1"). Removing it reduces attacker reconnaissance.',
    detail: poweredBy ?? "Not present",
    severity: "low",
  });

  const aspVersion = headers["x-aspnet-version"] ?? null;
  checks.push({
    id: "x-aspnet-version",
    label: "X-AspNet-Version Header",
    passed: aspVersion === null,
    description:
      "X-AspNet-Version discloses the exact ASP.NET version in use, making it easier to identify vulnerable server configurations.",
    detail: aspVersion ?? "Not present",
    severity: "low",
  });

  const scoreMap: Record<string, number> = {
    "server-header": 50,
    "x-powered-by": 30,
    "x-aspnet-version": 20,
  };
  const maxScore = 100;
  const score = checks.reduce((acc, check) => {
    return check.passed ? acc + (scoreMap[check.id] ?? 0) : acc;
  }, 0);

  return {
    id: "disclosure",
    label: "Information Disclosure",
    score,
    maxScore,
    checks,
  };
}
