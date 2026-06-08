// 评审专家管理 - 共享类型定义
// 与后端 ReviewExpertController / ReviewExpertAttendanceController 的 record 对齐

export type AttendanceType = "duty" | "overtime" | "leave" | "absent";

export interface ExpertRow {
  id: number;
  categoryId: number | null;
  categoryName: string;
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
  status: string;
  statusValue: number;
  remark: string;
}

export interface CategoryRow {
  id: number;
  name: string;
  code: string;
  sort: number;
  expertCount: number;
  status: string;
  statusValue: number;
  remark: string;
}

export interface AttendanceRow {
  id: number;
  expertId: number;
  expertName: string;
  attendDate: string;
  attendType: AttendanceType;
  attendTypeLabel: string;
  reviewId: number | null;
  reviewNo: string;
  projectName: string;
  hours: number;
  feeSnapshot: number;
  remark: string;
}

export interface MonthlySummary {
  yearMonth: string;
  dutyDays: number;
  overtimeHours: number;
  leaveDays: number;
  absentDays: number;
  totalFee: number;
}

export interface ReviewBrief {
  id: number;
  reviewNo: string;
  projectName: string;
  enterpriseName: string;
  reviewStatus: string;
  currentNodeName: string;
  attendanceCount: number;
}

export interface ExpertDetail {
  expert: ExpertRow;
  monthlySummary: MonthlySummary;
  attendances: AttendanceRow[];
  reviews: ReviewBrief[];
}

export interface AttendanceFormPayload {
  attendDate: string;
  attendType: AttendanceType;
  reviewId: number | null;
  hours: number;
  remark: string;
}

// 考勤类型 → 显示文案 / 色调（与 desktop.css 中的 d-att-cell 类配合）
export const ATTEND_TYPE_OPTIONS: { value: AttendanceType; label: string; tone: string }[] = [
  { value: "duty", label: "出勤", tone: "primary" },
  { value: "overtime", label: "加班", tone: "warning" },
  { value: "leave", label: "请假", tone: "muted" },
  { value: "absent", label: "缺勤", tone: "danger" },
];

export function attendTypeLabel(type: AttendanceType): string {
  return ATTEND_TYPE_OPTIONS.find((opt) => opt.value === type)?.label ?? "出勤";
}

export function formatYuan(value: number): string {
  if (!Number.isFinite(value)) return "¥0";
  return `¥${value.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function currentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftYearMonth(yearMonth: string, offset: number): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// 头像配色 + 缩写工具（与 admin/UserManage 中的实现一致，便于跨模块复用）
const AVATAR_PALETTE = [
  "linear-gradient(135deg, #1d6cf6 0%, #0052cc 100%)",
  "linear-gradient(135deg, #fbbf24 0%, #d97706 100%)",
  "linear-gradient(135deg, #c084fc 0%, #7c3aed 100%)",
  "linear-gradient(135deg, #34d399 0%, #059669 100%)",
  "linear-gradient(135deg, #fb7185 0%, #e11d48 100%)",
  "linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)",
  "linear-gradient(135deg, #f472b6 0%, #be185d 100%)",
  "linear-gradient(135deg, #fb923c 0%, #ea580c 100%)",
];

export function pickAvatarBg(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) & 0xfffffff;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function avatarInitials(value: string): string {
  const text = (value || "").trim();
  if (!text) return "?";
  if (/[\u4e00-\u9fa5]/.test(text)) return text.slice(-1);
  return text.slice(0, 2).toUpperCase();
}
