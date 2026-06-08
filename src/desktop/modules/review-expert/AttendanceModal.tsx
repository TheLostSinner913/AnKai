// 评审专家考勤录入/编辑弹窗
// - 复用现有 d-modal 样式，新增 d-attendance-form 内部布局
// - 考勤类型 segmented；工时按 0.5/1/1.5/2 快捷选择
// - 实时预览应付费用：dailyFee × hours（仅出勤/加班）

import { useEffect, useMemo, useState } from "react";
import { DIcon } from "../../shared/DesktopIcon";
import { ATTEND_TYPE_OPTIONS, type AttendanceFormPayload, type AttendanceRow, type AttendanceType, type ReviewBrief, formatYuan } from "./types";

interface AttendanceModalProps {
  open: boolean;
  expertName: string;
  dailyFee: number;
  defaultDate?: string;
  reviewOptions: ReviewBrief[];
  editing?: AttendanceRow | null;
  saving?: boolean;
  error?: string;
  onClose: () => void;
  onSave: (payload: AttendanceFormPayload) => void;
  onDelete?: () => void;
}

const HOURS_QUICK = [0.5, 1, 1.5, 2];

export function AttendanceModal({ open, expertName, dailyFee, defaultDate, reviewOptions, editing, saving, error, onClose, onSave, onDelete }: AttendanceModalProps) {
  const [attendDate, setAttendDate] = useState<string>(defaultDate ?? "");
  const [attendType, setAttendType] = useState<AttendanceType>("duty");
  const [reviewId, setReviewId] = useState<string>("");
  const [hours, setHours] = useState<number>(1);
  const [remark, setRemark] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setAttendDate(editing.attendDate);
      setAttendType(editing.attendType);
      setReviewId(editing.reviewId ? String(editing.reviewId) : "");
      setHours(Number(editing.hours) || 1);
      setRemark(editing.remark ?? "");
    } else {
      setAttendDate(defaultDate ?? "");
      setAttendType("duty");
      setReviewId("");
      setHours(1);
      setRemark("");
    }
  }, [open, editing, defaultDate]);

  const isPaid = attendType === "duty" || attendType === "overtime";
  const previewFee = useMemo(() => (isPaid ? dailyFee * hours : 0), [isPaid, dailyFee, hours]);
  const canSave = Boolean(attendDate) && hours > 0 && hours <= 2;

  if (!open) return null;

  return (
    <div className="d-modal-mask" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="d-modal d-modal--narrow" onClick={(event) => event.stopPropagation()}>
        <div className="d-modal__head">
          <div className="d-modal__head-main">
            <h3>{editing ? "编辑考勤" : "录入考勤"}</h3>
            <small>{expertName}{dailyFee > 0 ? ` · 每日 ${formatYuan(dailyFee)}` : " · 每日费用未设置"}</small>
          </div>
          <button className="d-icon-btn" onClick={onClose} aria-label="关闭"><DIcon name="close" size={16} /></button>
        </div>
        <div className="d-modal__body d-modal__body--single">
          {error && <div className="d-admin-alert" style={{ margin: 0 }}>{error}</div>}

          <label className="d-form-field">
            <span>考勤日期 <i>*</i></span>
            <input type="date" value={attendDate} onChange={(event) => setAttendDate(event.target.value)} />
          </label>

          <label className="d-form-field">
            <span>考勤类型 <i>*</i></span>
            <div className="d-chip-group">
              {ATTEND_TYPE_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  className={`d-chip d-chip--${opt.tone} ${attendType === opt.value ? "is-selected" : ""}`}
                  onClick={() => setAttendType(opt.value)}
                >{opt.label}</button>
              ))}
            </div>
          </label>

          <label className="d-form-field">
            <span>工时 <i>*</i></span>
            <div className="d-chip-group">
              {HOURS_QUICK.map((value) => (
                <button
                  type="button"
                  key={value}
                  className={`d-chip ${hours === value ? "is-selected" : ""}`}
                  onClick={() => setHours(value)}
                >{value === 1 ? "全天" : value === 0.5 ? "半天" : `${value} 倍`}</button>
              ))}
              <input
                className="d-chip-input"
                type="number"
                step={0.5}
                min={0.5}
                max={2}
                value={hours}
                onChange={(event) => setHours(Number(event.target.value) || 0)}
                aria-label="自定义工时"
              />
            </div>
            <small>1=全天 / 0.5=半天 / 1.5、2=加班，仅出勤/加班计入费用</small>
          </label>

          <label className="d-form-field">
            <span>关联评审</span>
            <select value={reviewId} onChange={(event) => setReviewId(event.target.value)}>
              <option value="">不关联评审</option>
              {reviewOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.reviewNo} · {opt.projectName}</option>
              ))}
            </select>
            <small>关联具体评审任务后，详情页会汇总该评审的总出勤次数</small>
          </label>

          <label className="d-form-field">
            <span>备注</span>
            <textarea rows={2} value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="如：现场核查 / 报告评审" />
          </label>

          <div className="d-fee-preview">
            <span className="d-fee-preview__label">应付费用预览</span>
            <span className={`d-fee-preview__value ${isPaid ? "" : "is-zero"}`}>{formatYuan(previewFee)}</span>
            <small>{isPaid ? `每日 ${formatYuan(dailyFee)} × ${hours}` : "请假/缺勤不计费"}</small>
          </div>
        </div>
        <div className="d-modal__foot">
          {editing && onDelete ? (
            <button className="d-btn d-btn--danger" onClick={onDelete} disabled={saving}>
              <DIcon name="delete" size={14} /> 删除
            </button>
          ) : <span />}
          <span className="d-modal__foot-hint">{canSave ? "可以保存" : "请填写日期与工时"}</span>
          <button className="d-btn d-btn--secondary" onClick={onClose} disabled={saving}>取消</button>
          <button
            className="d-btn d-btn--primary"
            disabled={!canSave || saving}
            onClick={() => onSave({
              attendDate,
              attendType,
              reviewId: reviewId ? Number(reviewId) : null,
              hours,
              remark,
            })}
          >
            {saving ? <><DIcon name="refresh" size={14} className="d-spin" /> 保存中</> : <><DIcon name="check" size={14} /> 保存</>}
          </button>
        </div>
      </div>
    </div>
  );
}
