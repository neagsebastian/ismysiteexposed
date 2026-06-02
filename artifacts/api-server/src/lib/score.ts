import type { CategoryResult } from "./checks/types.js";

const CATEGORY_WEIGHTS: Record<string, number> = {
  "security-headers": 35,
  tls: 30,
  cookies: 15,
  disclosure: 10,
  dns: 10,
};

export type Grade = "A" | "B" | "C" | "D" | "F";

export function computeScore(categories: CategoryResult[]): {
  score: number;
  grade: Grade;
  breakdown: Array<{ id: string; weight: number; rawScore: number; contribution: number }>;
} {
  let totalWeightedScore = 0;
  let totalWeight = 0;

  const breakdown = categories
    .filter((cat) => CATEGORY_WEIGHTS[cat.id] !== undefined)
    .map((cat) => {
      const weight = CATEGORY_WEIGHTS[cat.id] ?? 10;
      const rawScore = cat.maxScore > 0 ? (cat.score / cat.maxScore) * 100 : 100;
      const contribution = (rawScore * weight) / 100;
      totalWeightedScore += contribution;
      totalWeight += weight;
      return { id: cat.id, weight, rawScore: Math.round(rawScore), contribution };
    });

  const normalizedScore =
    totalWeight > 0 ? (totalWeightedScore / totalWeight) * 100 : 100;
  const score = Math.round(Math.min(100, Math.max(0, normalizedScore)));

  let grade: Grade;
  if (score >= 90) grade = "A";
  else if (score >= 70) grade = "B";
  else if (score >= 50) grade = "C";
  else if (score >= 30) grade = "D";
  else grade = "F";

  return { score, grade, breakdown };
}
