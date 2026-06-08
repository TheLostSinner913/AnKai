import { useEffect, useId, useMemo, useState } from "react";
import { DIcon } from "../../shared/DesktopIcon";
import { PageHeader } from "../../shared/PageHeader";
import { beichenTownOptions, initialDraft, stepLabels } from "../../../modules/enterprise-review/data";
import {
  fallbackReviewerCandidates,
  fetchReviewerCandidates,
  type ReviewerCandidate,
} from "../../../modules/enterprise-review/reviewerApi";
import type { Draft, UploadedFile } from "../../../shared/types";

// 桌面端发起评审：左 Stepper 导航 + 右整页表单（一屏多步切换）

const stepHints: Record<number, string> = {
  1: "填写企业基本情况",
  2: "选择评审人并上传方案",
  3: "上传评审报告",
  4: "复查整改与终审材料",
};

export function ReviewFlowDesktop({
  onSubmit,
  onCancel,
}: {
  onSubmit: (draft: Draft) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [reviewers, setReviewers] = useState<ReviewerCandidate[]>(() => fallbackReviewerCandidates());
  const [reviewerLoading, setReviewerLoading] = useState(false);
  const [reviewerError, setReviewerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let ignore = false;
    setReviewerLoading(true);
    fetchReviewerCandidates()
      .then((rows) => {
        if (ignore) return;
        setReviewers(rows);
        setReviewerError("");
        console.info(`评审流程加载专家候选成功：共${rows.length}人`);
      })
      .catch((err) => {
        if (ignore) return;
        const msg = err instanceof Error ? err.message : "评审专家候选加载失败";
        setReviewers(fallbackReviewerCandidates());
        setReviewerError(msg);
        console.warn(`评审流程加载专家候选失败：${msg}`);
      })
      .finally(() => {
        if (!ignore) setReviewerLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const canProceed = useMemo(() => {
    if (step === 1) return draft.enterpriseName.trim().length > 0;
    if (step === 2) return draft.reviewers.length > 0 && draft.planFiles.length > 0;
    if (step === 3) return draft.reportFiles.length > 0;
    return draft.auditor.trim().length > 0 && draft.recheckFiles.length > 0 && draft.rectifyFiles.length > 0;
  }, [draft, step]);

  const update = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const appendFiles = (
    field: "planFiles" | "reportFiles" | "recheckFiles" | "rectifyFiles",
    files: File[],
  ) => update({ [field]: [...draft[field], ...files.map(toUploadedFile)] });
  const removeFile = (
    field: "planFiles" | "reportFiles" | "recheckFiles" | "rectifyFiles",
    fileId: string,
  ) => update({ [field]: draft[field].filter((file) => file.id !== fileId) });

  const handleNext = async () => {
    if (!canProceed || submitting) return;
    if (step < 4) {
      setStep(step + 1);
    } else {
      console.info("[ReviewFlowDesktop] 提交评审申请", draft);
      setSubmitting(true);
      setSubmitError("");
      try {
        await onSubmit(draft);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "提交企业标准化评审失败";
        console.warn(`提交企业标准化评审失败：${msg}`);
        setSubmitError(msg);
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <>
      <PageHeader
        title="发起新评审"
        subtitle={`步骤 ${step} / 4 · ${stepHints[step]}`}
        actions={
          <button className="d-btn d-btn--ghost" onClick={onCancel}>
            <DIcon name="close" size={14} /> 取消
          </button>
        }
      />

      <div className="d-two-col" style={{ gridTemplateColumns: "240px 1fr" }}>
        {/* 左：Stepper */}
        <aside className="d-stepper-side">
          <h3>申请进度</h3>
          <p>填写以下信息提交评审申请</p>
          {stepLabels.map((label, index) => {
            const num = index + 1;
            const state = num < step ? "done" : num === step ? "active" : "pending";
            return (
              <div
                key={label}
                className={`d-stepper-item ${state === "done" ? "is-done" : ""} ${
                  state === "active" ? "is-active" : ""
                }`}
                onClick={() => state === "done" && setStep(num)}
              >
                <span className="d-stepper-item__num">
                  {state === "done" ? <DIcon name="check" size={14} /> : num}
                </span>
                <div className="d-stepper-item__main">
                  <strong>{label}</strong>
                  <small>{stepHints[num]}</small>
                </div>
              </div>
            );
          })}
        </aside>

        {/* 右：表单 */}
        <section
          className="d-card d-card--pad-lg"
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          {step === 1 && <Step1 draft={draft} update={update} />}
          {step === 2 && (
            <Step2
              draft={draft}
              reviewers={reviewers}
              loading={reviewerLoading}
              error={reviewerError}
              update={update}
              onAppend={(files) => appendFiles("planFiles", files)}
              onRemove={(id) => removeFile("planFiles", id)}
            />
          )}
          {step === 3 && (
            <Step3
              draft={draft}
              onAppend={(files) => appendFiles("reportFiles", files)}
              onRemove={(id) => removeFile("reportFiles", id)}
            />
          )}
          {step === 4 && (
            <Step4
              draft={draft}
              reviewers={reviewers}
              update={update}
              onAppendRecheck={(files) => appendFiles("recheckFiles", files)}
              onRemoveRecheck={(id) => removeFile("recheckFiles", id)}
              onAppendRectify={(files) => appendFiles("rectifyFiles", files)}
              onRemoveRectify={(id) => removeFile("rectifyFiles", id)}
            />
          )}

          {submitError && <div className="d-admin-alert" style={{ margin: 0 }}>{submitError}</div>}

          <div className="d-flow-actions">
            <button className="d-btn d-btn--secondary" onClick={() => (step === 1 ? onCancel() : setStep(step - 1))}>
              <DIcon name="arrow_back" size={14} /> {step === 1 ? "取消" : "上一步"}
            </button>
            <div className="d-flow-actions__right">
              <button className="d-btn d-btn--ghost">
                <DIcon name="check" size={14} /> 保存草稿
              </button>
              <button className="d-btn d-btn--primary" disabled={!canProceed || submitting} onClick={handleNext}>
                {step === 4 ? (submitting ? "提交中..." : "提交申请") : "下一步"}
                {step !== 4 && <DIcon name="arrow_forward" size={14} />}
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

// ===== 各步骤表单 =====

function Step1({ draft, update }: { draft: Draft; update: (p: Partial<Draft>) => void }) {
  return (
    <>
      <div>
        <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600 }}>企业基本情况</h3>
        <p className="col-muted" style={{ margin: 0, fontSize: 13 }}>
          请提供待评审企业的官方注册信息，确保后续流程的合规性。
        </p>
      </div>
      <div className="d-form-grid">
        <div className="d-field">
          <label>
            企业名称<span className="req">*</span>
          </label>
          <input value={draft.enterpriseName} onChange={(e) => update({ enterpriseName: e.target.value })} />
        </div>
        <div className="d-field">
          <label>统一社会信用代码</label>
          <input value={draft.creditCode} onChange={(e) => update({ creditCode: e.target.value })} />
          <span className="d-field__hint">非必填，输入后系统将自动校验信用评级</span>
        </div>
        <div className="d-field">
          <label>分区</label>
          <select value={draft.zone} onChange={(e) => update({ zone: e.target.value })}>
            <option value="">请选择分区</option>
            {beichenTownOptions.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="d-form-grid d-form-grid--full">
        <div className="d-field">
          <label>申请说明</label>
          <textarea value={draft.reason} onChange={(e) => update({ reason: e.target.value })} />
        </div>
      </div>
    </>
  );
}

function Step2({
  draft,
  reviewers,
  loading,
  error,
  update,
  onAppend,
  onRemove,
}: {
  draft: Draft;
  reviewers: ReviewerCandidate[];
  loading: boolean;
  error: string;
  update: (p: Partial<Draft>) => void;
  onAppend: (files: File[]) => void;
  onRemove: (id: string) => void;
}) {
  const groupedReviewers = useMemo(() => groupReviewersByCategory(reviewers), [reviewers]);

  return (
    <>
      <div>
        <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600 }}>评审人及方案</h3>
        <p className="col-muted" style={{ margin: 0, fontSize: 13 }}>
          选择评审人（多选）并上传本次评审方案
        </p>
      </div>
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: "var(--d-text-2)", marginBottom: 8, display: "block" }}>
          评审人<span className="req">*</span>
        </label>
        {loading && <p className="col-muted" style={{ margin: "0 0 8px", fontSize: 12 }}>正在加载评审专家库...</p>}
        {error && <p className="col-muted" style={{ margin: "0 0 8px", fontSize: 12 }}>专家库加载失败，已使用默认候选：{error}</p>}
        <div className="d-reviewer-groups">
          {groupedReviewers.map((group) => (
            <section className="d-reviewer-group" key={group.category}>
              <div className="d-reviewer-group__head">
                <strong>{group.category}</strong>
                <span>{group.items.length} 人</span>
              </div>
              <div className="d-reviewer-grid">
                {group.items.map((reviewer) => {
                  const selected = draft.reviewers.includes(reviewer.name);
                  return (
                    <button
                      key={`${reviewer.id}-${reviewer.name}`}
                      className={`d-reviewer ${selected ? "is-selected" : ""}`}
                      onClick={() =>
                        update({
                          reviewers: selected
                            ? draft.reviewers.filter((item) => item !== reviewer.name)
                            : [...draft.reviewers, reviewer.name],
                        })
                      }
                    >
                      <span className="d-reviewer__avatar">{reviewer.name.slice(0, 1)}</span>
                      <span className="d-reviewer__main">
                        <strong>{reviewer.name}</strong>
                        <small>{reviewer.title || reviewer.specialty || "评审专家"} · {reviewer.currentTaskCount} 个进行中任务</small>
                      </span>
                      <DIcon name={selected ? "check_box" : "check_box_outline_blank"} size={20} />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
      <DesktopUpload
        label="评审方案上传"
        files={draft.planFiles}
        onAppend={onAppend}
        onRemove={onRemove}
        required
      />
    </>
  );
}

function groupReviewersByCategory(reviewers: ReviewerCandidate[]) {
  const groups = new Map<string, ReviewerCandidate[]>();
  reviewers.forEach((reviewer) => {
    const category = reviewer.categoryName || "未分类专家";
    groups.set(category, [...(groups.get(category) ?? []), reviewer]);
  });
  return Array.from(groups, ([category, items]) => ({ category, items }));
}

function Step3({
  draft,
  onAppend,
  onRemove,
}: {
  draft: Draft;
  onAppend: (files: File[]) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <>
      <div>
        <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600 }}>评审报告</h3>
        <p className="col-muted" style={{ margin: 0, fontSize: 13 }}>
          请上传已完成内部初审并加盖电子签章的评审报告
        </p>
      </div>
      <DesktopUpload label="评审报告" files={draft.reportFiles} onAppend={onAppend} onRemove={onRemove} required />
      <div
        style={{
          display: "flex",
          gap: 10,
          background: "var(--d-info-bg)",
          color: "var(--d-info)",
          padding: 12,
          borderRadius: 6,
          fontSize: 13,
        }}
      >
        <DIcon name="info" size={18} />
        <div>
          <strong style={{ display: "block", marginBottom: 2 }}>上传须知</strong>
          未满足要求的文件可能会被退回重新提交，请确保上传文件已加盖电子签章。
        </div>
      </div>
    </>
  );
}

function Step4({
  draft,
  reviewers,
  update,
  onAppendRecheck,
  onRemoveRecheck,
  onAppendRectify,
  onRemoveRectify,
}: {
  draft: Draft;
  reviewers: ReviewerCandidate[];
  update: (p: Partial<Draft>) => void;
  onAppendRecheck: (files: File[]) => void;
  onRemoveRecheck: (id: string) => void;
  onAppendRectify: (files: File[]) => void;
  onRemoveRectify: (id: string) => void;
}) {
  return (
    <>
      <div>
        <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600 }}>复查整改与终审</h3>
        <p className="col-muted" style={{ margin: 0, fontSize: 13 }}>
          选择审核人并上传复查、整改材料，提交后进入终审
        </p>
      </div>
      <div className="d-form-grid">
        <div className="d-field">
          <label>
            审核人<span className="req">*</span>
          </label>
          <select value={draft.auditor} onChange={(e) => update({ auditor: e.target.value })}>
            <option value="">请选择审核人</option>
            {reviewers.map((reviewer) => (
              <option key={`${reviewer.id}-${reviewer.name}`} value={reviewer.name}>
                {reviewer.name} · {reviewer.title || reviewer.categoryName || "评审专家"}
              </option>
            ))}
          </select>
        </div>
      </div>
      <DesktopUpload
        label="复查资料"
        files={draft.recheckFiles}
        onAppend={onAppendRecheck}
        onRemove={onRemoveRecheck}
        required
      />
      <DesktopUpload
        label="企业整改报告"
        files={draft.rectifyFiles}
        onAppend={onAppendRectify}
        onRemove={onRemoveRectify}
        required
      />
    </>
  );
}

// ===== 桌面上传组件 =====

function DesktopUpload({
  label,
  files,
  onAppend,
  onRemove,
  required = false,
}: {
  label: string;
  files: UploadedFile[];
  onAppend: (files: File[]) => void;
  onRemove: (id: string) => void;
  required?: boolean;
}) {
  const inputId = useId();
  const hasFiles = files.length > 0;

  return (
    <div>
      <label style={{ fontSize: 13, fontWeight: 500, color: "var(--d-text-2)", marginBottom: 8, display: "block" }}>
        {label}
        {required && <span className="req"> *</span>}
      </label>
      <input
        id={inputId}
        className="d-upload__input"
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
        onChange={(event) => {
          const selected = Array.from(event.currentTarget.files ?? []);
          if (selected.length) onAppend(selected);
          event.currentTarget.value = "";
        }}
      />
      <label htmlFor={inputId} className={`d-upload ${hasFiles ? "is-ready" : ""}`}>
        <DIcon name={hasFiles ? "description" : "cloud_upload"} size={32} />
        <div className="d-upload__hint">
          <strong>{hasFiles ? `已选择 ${files.length} 个文件` : "点击或拖拽文件到此处上传"}</strong>
          <small>{hasFiles ? "可继续点击追加文件，也可在下方删除" : "支持 PDF / Word / Excel / 图片，可多选"}</small>
        </div>
      </label>
      {hasFiles && (
        <div className="d-upload-files">
          {files.map((file) => (
            <div className="d-upload-file" key={file.id}>
              <span className="d-upload-file__icon">
                <DIcon name="attach_file" size={16} />
              </span>
              <div className="d-upload-file__meta">
                <strong>{file.name}</strong>
                <small>{formatSize(file.size)}</small>
              </div>
              <button
                type="button"
                className="d-upload-file__remove"
                onClick={() => onRemove(file.id)}
                aria-label={`删除 ${file.name}`}
              >
                <DIcon name="close" size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function toUploadedFile(file: File): UploadedFile {
  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified,
    file,
  };
}
