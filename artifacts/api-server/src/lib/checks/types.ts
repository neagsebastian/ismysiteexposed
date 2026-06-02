export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface CheckResult {
  id: string;
  label: string;
  passed: boolean;
  description: string;
  detail: string | null;
  severity: Severity;
}

export interface CategoryResult {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  checks: CheckResult[];
}
