import { apiRequest } from "../../shared/api";
import type { Draft, Review, ReviewStatus, UploadedFile } from "../../shared/types";

interface ReviewRow {
  numericId?: number;
  reviewNo?: string;
  title?: string;
  enterpriseName?: string;
  zone?: string;
  applicant?: string;
  department?: string;
  amount?: number | string;
  status?: string;
  statusValue?: string;
  currentNode?: string;
  time?: string;
  reason?: string;
  reviewers?: string[];
  attachments?: {
    id: number;
    name: string;
    url: string;
    materialType: string;
    stepNo: number;
  }[];
}

function toStatus(value: unknown): ReviewStatus {
  if (value === "待我审批" || value === "已通过") return value;
  return "处理中";
}

function normalizeReview(row: ReviewRow): Review {
  return {
    id: row.reviewNo || String(row.numericId || ""),
    numericId: row.numericId,
    title: row.title || `${row.enterpriseName || "企业"}标准化评审`,
    enterpriseName: row.enterpriseName || "",
    applicant: row.applicant || "未知",
    department: row.department || "",
    type: row.zone || "未分区",
    zone: row.zone || "",
    amount: String(row.amount ?? "0"),
    status: toStatus(row.status),
    statusValue: row.statusValue || "",
    currentNode: row.currentNode || "专家评审",
    time: row.time || "",
    reason: row.reason || "",
    reviewers: Array.isArray(row.reviewers) ? row.reviewers : [],
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
  };
}

function fileMeta(file: UploadedFile) {
  return {
    name: file.name,
    size: file.size,
    type: file.type,
  };
}

function hasNativeFiles(draft: Draft) {
  return [...draft.planFiles, ...draft.reportFiles, ...draft.recheckFiles, ...draft.rectifyFiles].some((file) => file.file);
}

function appendFiles(form: FormData, field: string, files: UploadedFile[]) {
  files.forEach((item) => {
    if (item.file) {
      form.append(field, item.file, item.name);
    }
  });
}

function buildPayload(draft: Draft, includeFileMeta: boolean) {
  return {
    enterpriseName: draft.enterpriseName,
    creditCode: draft.creditCode,
    zone: draft.zone,
    reason: draft.reason,
    reviewers: draft.reviewers,
    auditor: draft.auditor,
    planFiles: includeFileMeta ? draft.planFiles.map(fileMeta) : [],
    reportFiles: includeFileMeta ? draft.reportFiles.map(fileMeta) : [],
    recheckFiles: includeFileMeta ? draft.recheckFiles.map(fileMeta) : [],
    rectifyFiles: includeFileMeta ? draft.rectifyFiles.map(fileMeta) : [],
  };
}

export async function fetchEnterpriseReviews(): Promise<Review[]> {
  const rows = await apiRequest<ReviewRow[]>("/api/v1/review/reviews");
  return Array.isArray(rows) ? rows.map(normalizeReview) : [];
}

export async function createEnterpriseReview(draft: Draft): Promise<Review> {
  let body: BodyInit;
  if (hasNativeFiles(draft)) {
    const form = new FormData();
    form.append("payload", JSON.stringify(buildPayload(draft, false)));
    appendFiles(form, "planFiles", draft.planFiles);
    appendFiles(form, "reportFiles", draft.reportFiles);
    appendFiles(form, "recheckFiles", draft.recheckFiles);
    appendFiles(form, "rectifyFiles", draft.rectifyFiles);
    body = form;
  } else {
    body = JSON.stringify(buildPayload(draft, true));
  }
  const row = await apiRequest<ReviewRow>("/api/v1/review/reviews", { method: "POST", body });
  return normalizeReview(row);
}
