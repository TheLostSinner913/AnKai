// 评审专家详情抽屉
// - 右侧滑入：基本信息 + 月度费用统计 + 月历考勤 + 关联评审
// - 月份切换 / 单元格点击 → 打开当日考勤面板（新增/编辑）
// - 关闭：遮罩点击、ESC、关闭按钮

import { useEffect, useMemo, useState } from "react";
import { DIcon } from "../../shared/DesktopIcon";
import { AttendanceCalendar } from "./AttendanceCalendar";
import { AttendanceModal } from "./AttendanceModal";
import {
  deleteAttendance,
  fetchExpertDetail,
  fetchReviewOptions,
  saveAttendance,
} from "./api";
import {
  ATTEND_TYPE_OPTIONS,
  type AttendanceFormPayload,
  type AttendanceRow,
  type ExpertDetail,
  type ExpertRow,
  type ReviewBrief,
  attendTypeLabel,
  avatarInitials,
  currentYearMonth,
  formatYuan,
  pickAvatarBg,
  shiftYearMonth,
} from "./types";

interface ExpertDetailDrawerProps {
  expert: ExpertRow | null;
  onClose: () => void;
  onAttendanceChanged?: () => void;
}

export function ExpertDetailDrawer({ expert, onClose, onAttendanceChanged }: ExpertDetailDrawerProps) {
  const [yearMonth, setYearMonth] = useState<string>(currentYearMonth());
  const [detail, setDetail] = useState<ExpertDetail | null>(null);
  const [reviewOptions, setReviewOptions] = useState<ReviewBrief[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    if (!expert) return;
    void loadDetail();
    void loadReviews();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expert?.id, yearMonth]);

  useEffect(() => {
    if (!expert) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [expert, onClose]);

  const loadDetail = async () => {
    if (!expert) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchExpertDetail(expert.id, yearMonth);
      setDetail(data);
      console.info(`评审专家详情加载成功：专家ID${expert.id}，月份${yearMonth}，考勤${data.attendances.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "评审专家详情加载失败";
      console.warn(`评审专家详情加载失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    try {
      const list = await fetchReviewOptions();
      setReviewOptions(list);
    } catch (err) {
      console.warn(`加载评审下拉失败：${err instanceof Error ? err.message : err}`);
    }
  };

  const dayRecords = useMemo(() => {
    if (!detail || !selectedDate) return [];
    return detail.attendances.filter((row) => row.attendDate === selectedDate);
  }, [detail, selectedDate]);

  const openCreate = (date?: string) => {
    setEditingRecord(null);
    setModalError("");
    if (date) setSelectedDate(date);
    setModalOpen(true);
  };

  const openEdit = (record: AttendanceRow) => {
    setEditingRecord(record);
    setSelectedDate(record.attendDate);
    setModalError("");
    setModalOpen(true);
  };

  const handleSave = async (payload: AttendanceFormPayload) => {
    if (!expert) return;
    setSaving(true);
    setModalError("");
    try {
      await saveAttendance(expert.id, editingRecord?.id ?? null, payload);
      console.info(`${editingRecord ? "更新" : "录入"}考勤成功：专家ID${expert.id}，日期${payload.attendDate}`);
      setModalOpen(false);
      setEditingRecord(null);
      await loadDetail();
      onAttendanceChanged?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存考勤失败";
      console.warn(`保存考勤失败：${msg}`);
      setModalError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingRecord) return;
    if (!window.confirm(`确认删除 ${editingRecord.attendDate} 的考勤记录？`)) return;
    setSaving(true);
    setModalError("");
    try {
      await deleteAttendance(editingRecord.id);
      console.info(`删除考勤成功：考勤ID${editingRecord.id}`);
      setModalOpen(false);
      setEditingRecord(null);
      await loadDetail();
      onAttendanceChanged?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除考勤失败";
      console.warn(`删除考勤失败：${msg}`);
      setModalError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (!expert) return null;

  const summary = detail?.monthlySummary;

  return (
    <div className="d-drawer-mask" role="dialog" aria-modal="true" aria-label="评审专家详情" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="d-drawer">
        <header className="d-drawer__head">
          <div className="d-drawer__title">
            <span
              className="d-avatar__circle d-avatar__circle--lg"
              style={{ ["--d-avatar-bg" as string]: pickAvatarBg(expert.name || String(expert.id)) }}
              aria-hidden="true"
            >
              {avatarInitials(expert.name)}
            </span>
            <div>
              <h2>{expert.name}</h2>
              <div className="d-drawer__meta">
                {expert.categoryName && <span className="d-tag tone-primary">{expert.categoryName}</span>}
                <span className={`d-tag ${expert.statusValue === 1 ? "tone-success" : "tone-muted"}`}>{expert.status}</span>
                {expert.title && <span className="d-tag tone-info">{expert.title}</span>}
              </div>
            </div>
          </div>
          <button className="d-icon-btn" onClick={onClose} aria-label="关闭"><DIcon name="close" size={18} /></button>
        </header>

        <div className="d-drawer__body">
          {error && <div className="d-admin-alert">{error}</div>}

          <section className="d-fee-summary">
            <div className="d-fee-summary__main">
              <span className="d-fee-summary__label">本月应付</span>
              <span className="d-fee-summary__value">{formatYuan(summary?.totalFee ?? 0)}</span>
              <small>每日 {formatYuan(expert.dailyFee)}</small>
            </div>
            <div className="d-fee-summary__metrics">
              <Metric label="出勤" value={`${summary?.dutyDays ?? 0} 天`} tone="primary" />
              <Metric label="加班" value={`${summary?.overtimeHours ?? 0} 工时`} tone="warning" />
              <Metric label="请假" value={`${summary?.leaveDays ?? 0} 天`} tone="muted" />
              <Metric label="缺勤" value={`${summary?.absentDays ?? 0} 天`} tone="danger" />
            </div>
            <div className="d-fee-summary__nav">
              <button className="d-icon-btn" aria-label="上月" onClick={() => setYearMonth(shiftYearMonth(yearMonth, -1))} disabled={loading}><DIcon name="chevron_left" size={14} /></button>
              <span className="d-fee-summary__month">{yearMonth}</span>
              <button className="d-icon-btn" aria-label="下月" onClick={() => setYearMonth(shiftYearMonth(yearMonth, 1))} disabled={loading}><DIcon name="chevron_right" size={14} /></button>
              <button className="d-btn d-btn--primary d-btn--small" onClick={() => openCreate()}><DIcon name="add" size={12} /> 录入考勤</button>
            </div>
          </section>

          <section className="d-drawer__section">
            <header className="d-drawer__section-head">
              <h3>考勤月历</h3>
              <div className="d-att-legend">
                {ATTEND_TYPE_OPTIONS.map((opt) => (
                  <span key={opt.value} className="d-att-legend__item"><i className={`d-att-dot d-att-dot--${opt.value}`} />{opt.label}</span>
                ))}
              </div>
            </header>
            <AttendanceCalendar
              yearMonth={yearMonth}
              attendances={detail?.attendances ?? []}
              selectedDate={selectedDate}
              onSelectDay={(date) => {
                setSelectedDate(date);
                const sameDay = (detail?.attendances ?? []).filter((row) => row.attendDate === date);
                if (sameDay.length === 1) {
                  openEdit(sameDay[0]);
                } else if (sameDay.length === 0) {
                  openCreate(date);
                }
              }}
            />
          </section>

          {selectedDate && dayRecords.length > 0 && (
            <section className="d-drawer__section">
              <header className="d-drawer__section-head">
                <h3>{selectedDate} 当日考勤（{dayRecords.length} 条）</h3>
                <button className="d-btn d-btn--secondary d-btn--small" onClick={() => openCreate(selectedDate)}><DIcon name="add" size={12} /> 新增</button>
              </header>
              <ul className="d-att-day-list">
                {dayRecords.map((row) => (
                  <li key={row.id} className={`d-att-day-list__item d-att-day-list__item--${row.attendType}`}>
                    <span className={`d-tag tone-${row.attendType === "duty" ? "primary" : row.attendType === "overtime" ? "warning" : row.attendType === "leave" ? "muted" : "danger"}`}>{attendTypeLabel(row.attendType)}</span>
                    <span className="d-att-day-list__hours">{row.hours} 工时</span>
                    <span className="d-att-day-list__review">{row.reviewNo ? `${row.reviewNo} · ${row.projectName}` : "未关联评审"}</span>
                    <span className="d-att-day-list__fee">{formatYuan(row.feeSnapshot)}</span>
                    <button className="d-icon-btn" onClick={() => openEdit(row)} aria-label="编辑"><DIcon name="edit" size={14} /></button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="d-drawer__section">
            <header className="d-drawer__section-head"><h3>本月关联评审（{detail?.reviews.length ?? 0}）</h3></header>
            {detail && detail.reviews.length > 0 ? (
              <ul className="d-review-brief-list">
                {detail.reviews.map((review) => (
                  <li key={review.id} className="d-review-brief">
                    <div>
                      <strong>{review.reviewNo}</strong>
                      <span className="d-tag tone-info">{review.reviewStatus}</span>
                    </div>
                    <div className="col-muted">{review.projectName}</div>
                    <div className="col-muted">出勤 {review.attendanceCount} 次 · {review.enterpriseName || "未知企业"}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="d-placeholder">本月暂无关联评审</div>
            )}
          </section>

          <section className="d-drawer__section">
            <header className="d-drawer__section-head"><h3>基本信息</h3></header>
            <dl className="d-info-grid">
              <InfoItem label="外部单位" value={expert.company} />
              <InfoItem label="职称/资质" value={expert.title} />
              <InfoItem label="专业方向" value={expert.specialty} />
              <InfoItem label="证书编号" value={expert.certificateNo} />
              <InfoItem label="手机号" value={expert.phone} />
              <InfoItem label="邮箱" value={expert.email} />
              <InfoItem label="当前任务" value={`${expert.currentTaskCount} 个`} />
              <InfoItem label="累计评审" value={`${expert.totalReviewCount} 次`} />
              <InfoItem label="备注" value={expert.remark} fullWidth />
            </dl>
          </section>
        </div>
      </aside>

      <AttendanceModal
        open={modalOpen}
        expertName={expert.name}
        dailyFee={expert.dailyFee}
        defaultDate={selectedDate ?? undefined}
        reviewOptions={reviewOptions}
        editing={editingRecord}
        saving={saving}
        error={modalError}
        onClose={() => { setModalOpen(false); setEditingRecord(null); }}
        onSave={handleSave}
        onDelete={editingRecord ? handleDelete : undefined}
      />
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className={`d-fee-metric d-fee-metric--${tone}`}>
      <span className="d-fee-metric__label">{label}</span>
      <span className="d-fee-metric__value">{value}</span>
    </div>
  );
}

function InfoItem({ label, value, fullWidth }: { label: string; value: string; fullWidth?: boolean }) {
  return (
    <div className={`d-info-grid__item ${fullWidth ? "is-full" : ""}`}>
      <dt>{label}</dt>
      <dd>{value || <span className="col-muted">未填写</span>}</dd>
    </div>
  );
}
