import { apiRequest } from "../../shared/api";
import { reviewerOptions, reviewerTitles } from "./data";

export interface ReviewerCandidate {
  id: number;
  name: string;
  title: string;
  categoryName: string;
  company: string;
  specialty: string;
  currentTaskCount: number;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function toNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeCandidate(raw: unknown): ReviewerCandidate {
  const obj = asRecord(raw);
  const name = String(obj.name ?? "");
  return {
    id: toNumber(obj.id),
    name,
    title: String(obj.title ?? reviewerTitles[name] ?? "评审专家"),
    categoryName: String(obj.categoryName ?? ""),
    company: String(obj.company ?? ""),
    specialty: String(obj.specialty ?? ""),
    currentTaskCount: toNumber(obj.currentTaskCount),
  };
}

export function fallbackReviewerCandidates(): ReviewerCandidate[] {
  return reviewerOptions.map((name, index) => ({
    id: index + 1,
    name,
    title: reviewerTitles[name] ?? "评审专家",
    categoryName: "",
    company: "",
    specialty: "",
    currentTaskCount: 0,
  }));
}

export async function fetchReviewerCandidates(): Promise<ReviewerCandidate[]> {
  const data = await apiRequest<unknown>("/api/v1/review/experts/options");
  const rows = Array.isArray(data) ? data.map(normalizeCandidate).filter((item) => item.name) : [];
  return rows.length > 0 ? rows : fallbackReviewerCandidates();
}
