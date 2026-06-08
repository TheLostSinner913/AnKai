import { Icon } from "../../shared/Icon";
import {
  Card,
  Field,
  InfoHint,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  UploadBox,
} from "../../shared/ui";
import type { Draft, UploadedFile } from "../../shared/types";
import { beichenTownOptions, stepLabels } from "./data";
import { useEffect, useMemo, useState } from "react";
import {
  fallbackReviewerCandidates,
  fetchReviewerCandidates,
  type ReviewerCandidate,
} from "./reviewerApi";

export function Stepper({ activeStep }: { activeStep: number }) {
  const positions = ["8%", "36%", "64%", "92%"];
  const activeWidth = activeStep === 1 ? "6%" : `${((activeStep - 1) / 3) * 84}%`;

  return (
    <section className="stepper" aria-label="评审流程步骤">
      <div className="stepper__line" />
      <div className="stepper__line stepper__line--active" style={{ width: activeWidth }} />
      {stepLabels.map((label, index) => {
        const step = index + 1;
        const active = step <= activeStep;
        return (
          <div className="stepper__item" style={{ left: positions[index] }} key={label}>
            <div className={`stepper__dot ${active ? "is-active" : ""}`}>{step}</div>
            <span className={active ? "is-active" : ""}>{label}</span>
          </div>
        );
      })}
    </section>
  );
}

export function FlowActions({
  step,
  onBack,
  onNext,
  canProceed,
}: {
  step: number;
  onBack: () => void;
  onNext: () => void;
  canProceed: boolean;
}) {
  return (
    <footer className="flow-actions">
      <SecondaryButton onClick={onBack}>{step === 1 ? "取消" : "上一步"}</SecondaryButton>
      <PrimaryButton onClick={onNext} disabled={!canProceed}>
        {step === 4 ? "提交申请" : "下一步"}
        {step !== 4 && <Icon name="arrow_forward" size={18} />}
      </PrimaryButton>
    </footer>
  );
}

export function FlowStep({
  step,
  draft,
  setDraft,
}: {
  step: number;
  draft: Draft;
  setDraft: (draft: Draft) => void;
}) {
  const [reviewers, setReviewers] = useState<ReviewerCandidate[]>(() => fallbackReviewerCandidates());
  const [reviewerLoading, setReviewerLoading] = useState(false);
  const [reviewerError, setReviewerError] = useState("");
  const groupedReviewers = useMemo(() => groupReviewersByCategory(reviewers), [reviewers]);
  const update = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const appendFiles = (field: "planFiles" | "reportFiles" | "recheckFiles" | "rectifyFiles", files: File[]) => {
    update({ [field]: [...draft[field], ...files.map(toUploadedFile)] });
  };
  const removeFile = (field: "planFiles" | "reportFiles" | "recheckFiles" | "rectifyFiles", fileId: string) => {
    update({ [field]: draft[field].filter((file) => file.id !== fileId) });
  };

  useEffect(() => {
    let ignore = false;
    setReviewerLoading(true);
    fetchReviewerCandidates()
      .then((rows) => {
        if (ignore) return;
        setReviewers(rows);
        setReviewerError("");
        console.info(`移动端评审流程加载专家候选成功：共${rows.length}人`);
      })
      .catch((err) => {
        if (ignore) return;
        const msg = err instanceof Error ? err.message : "评审专家候选加载失败";
        setReviewers(fallbackReviewerCandidates());
        setReviewerError(msg);
        console.warn(`移动端评审流程加载专家候选失败：${msg}`);
      })
      .finally(() => {
        if (!ignore) setReviewerLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  if (step === 1) {
    return (
      <>
        <Card>
          <h2>企业基本情况</h2>
          <p className="muted">请提供待评审企业的官方注册信息，确保后续流程的合规性。</p>
          <Field
            label="企业名称"
            value={draft.enterpriseName}
            onChange={(enterpriseName) => update({ enterpriseName })}
            required
          />
          <Field
            label="统一社会信用代码"
            value={draft.creditCode}
            onChange={(creditCode) => update({ creditCode })}
          />
          <SelectField
            label="分区"
            value={draft.zone}
            onChange={(zone) => update({ zone })}
            options={beichenTownOptions}
            placeholder="请选择分区"
          />
          <div className="hint-grid">
            <InfoHint icon="info" title="合规检查" text="输入后系统将自动对比数据库中的信用评级状态。" />
            <InfoHint icon="shield" title="隐私安全" text="所有输入信息均受到企业级 AES-256 加密协议保护。" />
          </div>
        </Card>
        <div className="image-card">
          <img src="/assets/step1-building.jpg" alt="企业楼宇" />
          <div>
            <strong>数字化评审加速</strong>
            <span>智能工作流减少 40% 手动审核时间</span>
          </div>
        </div>
      </>
    );
  }

  if (step === 2) {
    return (
      <>
        <Card>
          <h2>评审人及方案</h2>
          <p className="muted">选择评审人并上传本次评审方案，系统会记录为模拟草稿。</p>
          <span className="required-label">
            评审人<i className="required-star">*</i>
          </span>
          {reviewerLoading && <p className="muted">正在加载评审专家库...</p>}
          {reviewerError && <p className="muted">专家库加载失败，已使用默认候选：{reviewerError}</p>}
          <div className="reviewer-groups">
            {groupedReviewers.map((group) => (
              <section className="reviewer-group" key={group.category}>
                <div className="reviewer-group__head">
                  <strong>{group.category}</strong>
                  <span>{group.items.length} 人</span>
                </div>
                <div className="reviewer-list">
                  {group.items.map((reviewer) => {
                    const selected = draft.reviewers.includes(reviewer.name);
                    return (
                      <button
                        key={`${reviewer.id}-${reviewer.name}`}
                        className={`reviewer ${selected ? "is-selected" : ""}`}
                        onClick={() =>
                          update({
                            reviewers: selected
                              ? draft.reviewers.filter((item) => item !== reviewer.name)
                              : [...draft.reviewers, reviewer.name],
                          })
                        }
                      >
                        <span>{reviewer.name.slice(0, 1)}</span>
                        <strong>{reviewer.name}</strong>
                        <small>{reviewer.title || reviewer.specialty || "评审专家"} · {reviewer.currentTaskCount} 个进行中任务</small>
                        <Icon name={selected ? "check_box" : "check_box_outline_blank"} size={24} />
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </Card>
        <Card>
          <UploadBox
            label="评审方案上传"
            files={draft.planFiles}
            onFilesSelected={(files) => appendFiles("planFiles", files)}
            onFileRemove={(fileId) => removeFile("planFiles", fileId)}
            required
          />
        </Card>
      </>
    );
  }

  if (step === 3) {
    return (
      <>
        <Card>
          <h2>评审报告上传</h2>
          <p className="muted">请上传已完成内部初审并加盖电子签章的评审报告。</p>
          <UploadBox
            label="评审报告"
            files={draft.reportFiles}
            onFilesSelected={(files) => appendFiles("reportFiles", files)}
            onFileRemove={(fileId) => removeFile("reportFiles", fileId)}
            required
          />
        </Card>
        <Card className="notice-card">
          <InfoHint
            icon="info"
            title="上传须知"
            text="未满足要求的文件可能会被退回重新提交。当前会先在手机端选择并暂存文件，提交接口接入后再统一上传。"
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <Card>
        <h2>补充最终证明材料</h2>
        <p className="muted">请上传以下必要资料以完成此次评审申请。</p>
        <SelectField
          label="审核人"
          value={draft.auditor}
          onChange={(auditor) => update({ auditor })}
          options={reviewers.map((reviewer) => reviewer.name)}
          placeholder="请选择审核人"
          required
        />
        <UploadBox
          label="复查资料上传"
          files={draft.recheckFiles}
          onFilesSelected={(files) => appendFiles("recheckFiles", files)}
          onFileRemove={(fileId) => removeFile("recheckFiles", fileId)}
          required
        />
        <UploadBox
          label="企业整改报告上传"
          files={draft.rectifyFiles}
          onFilesSelected={(files) => appendFiles("rectifyFiles", files)}
          onFileRemove={(fileId) => removeFile("rectifyFiles", fileId)}
          required
        />
      </Card>
      <Card className="notice-card">
        <InfoHint icon="info" title="提交声明" text="提交后资料将进入终审阶段，请确保上传资料真实、完整。" />
      </Card>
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
