// 评审专家管理 - 后端接口封装
// 集中管理 URL 与 normalize 转换，避免组件中散落

import { apiRequest } from "../../../shared/api";
import type {
  AttendanceFormPayload,
  AttendanceRow,
  AttendanceType,
  CategoryRow,
  ExpertDetail,
  ExpertRow,
  MonthlySummary,
  ReviewBrief,
} from "./types";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function toNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function normalizeExpert(raw: unknown): ExpertRow {
  const obj = asRecord(raw);
  return {
    id: toNumber(obj.id),
    categoryId: toNullableNumber(obj.categoryId),
    categoryName: String(obj.categoryName ?? ""),
    name: String(obj.name ?? ""),
    phone: String(obj.phone ?? ""),
    email: String(obj.email ?? ""),
    company: String(obj.company ?? ""),
    title: String(obj.title ?? ""),
    specialty: String(obj.specialty ?? ""),
    certificateNo: String(obj.certificateNo ?? ""),
    currentTaskCount: toNumber(obj.currentTaskCount),
    totalReviewCount: toNumber(obj.totalReviewCount),
    dailyFee: toNumber(obj.dailyFee),
    status: String(obj.status ?? "正常"),
    statusValue: toNumber(obj.statusValue, 1),
    remark: String(obj.remark ?? ""),
  };
}

export function normalizeCategory(raw: unknown): CategoryRow {
  const obj = asRecord(raw);
  return {
    id: toNumber(obj.id),
    name: String(obj.name ?? ""),
    code: String(obj.code ?? ""),
    sort: toNumber(obj.sort),
    expertCount: toNumber(obj.expertCount),
    status: String(obj.status ?? "正常"),
    statusValue: toNumber(obj.statusValue, 1),
    remark: String(obj.remark ?? ""),
  };
}

export function normalizeAttendance(raw: unknown): AttendanceRow {
  const obj = asRecord(raw);
  return {
    id: toNumber(obj.id),
    expertId: toNumber(obj.expertId),
    expertName: String(obj.expertName ?? ""),
    attendDate: String(obj.attendDate ?? ""),
    attendType: (String(obj.attendType ?? "duty") as AttendanceType),
    attendTypeLabel: String(obj.attendTypeLabel ?? ""),
    reviewId: toNullableNumber(obj.reviewId),
    reviewNo: String(obj.reviewNo ?? ""),
    projectName: String(obj.projectName ?? ""),
    hours: toNumber(obj.hours, 1),
    feeSnapshot: toNumber(obj.feeSnapshot),
    remark: String(obj.remark ?? ""),
  };
}

function normalizeSummary(raw: unknown): MonthlySummary {
  const obj = asRecord(raw);
  return {
    yearMonth: String(obj.yearMonth ?? ""),
    dutyDays: toNumber(obj.dutyDays),
    overtimeHours: toNumber(obj.overtimeHours),
    leaveDays: toNumber(obj.leaveDays),
    absentDays: toNumber(obj.absentDays),
    totalFee: toNumber(obj.totalFee),
  };
}

function normalizeReviewBrief(raw: unknown): ReviewBrief {
  const obj = asRecord(raw);
  return {
    id: toNumber(obj.id),
    reviewNo: String(obj.reviewNo ?? ""),
    projectName: String(obj.projectName ?? ""),
    enterpriseName: String(obj.enterpriseName ?? ""),
    reviewStatus: String(obj.reviewStatus ?? ""),
    currentNodeName: String(obj.currentNodeName ?? ""),
    attendanceCount: toNumber(obj.attendanceCount),
  };
}

// ------- 专家 -------

export async function fetchExperts(): Promise<ExpertRow[]> {
  const data = await apiRequest<unknown>("/api/v1/review/experts");
  return asArray<unknown>(data).map(normalizeExpert);
}

export async function fetchCategories(): Promise<CategoryRow[]> {
  const data = await apiRequest<unknown>("/api/v1/review/expert-categories");
  return asArray<unknown>(data).map(normalizeCategory);
}

export interface ExpertSavePayload {
  categoryId: number | null;
  name: string;
  phone: string;
  email: string;
  company: string;
  title: string;
  specialty: string;
  certificateNo: string;
  currentTaskCount: number;
  totalReviewCount: number;
  dailyFee: number;
  status: number;
  remark: string;
}

export async function saveExpert(id: number | null, payload: ExpertSavePayload): Promise<ExpertRow> {
  const data = await apiRequest<unknown>(
    id ? `/api/v1/review/experts/${id}` : "/api/v1/review/experts",
    { method: id ? "PUT" : "POST", body: JSON.stringify(payload) },
  );
  return normalizeExpert(data);
}

export async function deleteExpert(id: number): Promise<void> {
  await apiRequest<void>(`/api/v1/review/experts/${id}`, { method: "DELETE" });
}

// ------- 分类 -------

export interface CategorySavePayload {
  name: string;
  code: string;
  sort: number;
  status: number;
  remark: string;
}

export async function saveCategory(id: number | null, payload: CategorySavePayload): Promise<CategoryRow> {
  const data = await apiRequest<unknown>(
    id ? `/api/v1/review/expert-categories/${id}` : "/api/v1/review/expert-categories",
    { method: id ? "PUT" : "POST", body: JSON.stringify(payload) },
  );
  return normalizeCategory(data);
}

export async function deleteCategory(id: number): Promise<void> {
  await apiRequest<void>(`/api/v1/review/expert-categories/${id}`, { method: "DELETE" });
}

// ------- 详情聚合 -------

export async function fetchExpertDetail(id: number, yearMonth: string): Promise<ExpertDetail> {
  const data = await apiRequest<unknown>(`/api/v1/review/experts/${id}/detail?yearMonth=${encodeURIComponent(yearMonth)}`);
  const obj = asRecord(data);
  return {
    expert: normalizeExpert(obj.expert),
    monthlySummary: normalizeSummary(obj.monthlySummary),
    attendances: asArray<unknown>(obj.attendances).map(normalizeAttendance),
    reviews: asArray<unknown>(obj.reviews).map(normalizeReviewBrief),
  };
}

// ------- 考勤 -------

export async function fetchExpertAttendances(expertId: number, yearMonth: string): Promise<AttendanceRow[]> {
  const data = await apiRequest<unknown>(`/api/v1/review/experts/${expertId}/attendances?yearMonth=${encodeURIComponent(yearMonth)}`);
  return asArray<unknown>(data).map(normalizeAttendance);
}

export async function fetchAllAttendances(yearMonth: string, expertId?: number | null): Promise<AttendanceRow[]> {
  const params = new URLSearchParams({ yearMonth });
  if (expertId) params.set("expertId", String(expertId));
  const data = await apiRequest<unknown>(`/api/v1/review/expert-attendances?${params.toString()}`);
  return asArray<unknown>(data).map(normalizeAttendance);
}

export async function saveAttendance(expertId: number, attendanceId: number | null, payload: AttendanceFormPayload): Promise<AttendanceRow> {
  const body = JSON.stringify({ ...payload, hours: payload.hours });
  const data = await apiRequest<unknown>(
    attendanceId ? `/api/v1/review/expert-attendances/${attendanceId}` : `/api/v1/review/experts/${expertId}/attendances`,
    { method: attendanceId ? "PUT" : "POST", body },
  );
  return normalizeAttendance(data);
}

export async function deleteAttendance(attendanceId: number): Promise<void> {
  await apiRequest<void>(`/api/v1/review/expert-attendances/${attendanceId}`, { method: "DELETE" });
}

export async function fetchReviewOptions(): Promise<ReviewBrief[]> {
  const data = await apiRequest<unknown>(`/api/v1/review/reviews/options`);
  return asArray<unknown>(data).map(normalizeReviewBrief);
}
