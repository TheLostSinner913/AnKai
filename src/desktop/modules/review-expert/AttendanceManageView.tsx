// 评审专家考勤管理 - 跨专家月历总览
// - 左侧专家列表（姓名 + 当月应付）
// - 右侧 31 列日期网格，单元格用色块表示考勤类型
// - 点击单元格 → 通过 onOpenExpert 触发详情抽屉

import { useEffect, useMemo, useState } from "react";
import { DIcon } from "../../shared/DesktopIcon";
import { fetchAllAttendances } from "./api";
import { ATTEND_TYPE_OPTIONS, type AttendanceRow, type ExpertRow, avatarInitials, currentYearMonth, formatYuan, pickAvatarBg, shiftYearMonth } from "./types";

interface AttendanceManageViewProps {
  experts: ExpertRow[];
  onOpenExpert: (expert: ExpertRow) => void;
}

export function AttendanceManageView({ experts, onOpenExpert }: AttendanceManageViewProps) {
  const [yearMonth, setYearMonth] = useState<string>(currentYearMonth());
  const [keyword, setKeyword] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [attendances, setAttendances] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearMonth]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await fetchAllAttendances(yearMonth);
      setAttendances(rows);
      console.info(`加载月度考勤总览成功：月份${yearMonth}，${rows.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "考勤总览加载失败";
      console.warn(`加载月度考勤总览失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const daysInMonth = useMemo(() => {
    const [year, month] = yearMonth.split("-").map(Number);
    return new Date(year, month, 0).getDate();
  }, [yearMonth]);

  const filteredExperts = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return experts.filter((expert) => !kw || expert.name.toLowerCase().includes(kw) || (expert.categoryName || "").toLowerCase().includes(kw));
  }, [experts, keyword]);

  const matrix = useMemo(() => {
    const map = new Map<number, Map<number, AttendanceRow[]>>();
    for (const row of attendances) {
      if (typeFilter && row.attendType !== typeFilter) continue;
      const day = Number(row.attendDate.split("-")[2]);
      let row1 = map.get(row.expertId);
      if (!row1) {
        row1 = new Map();
        map.set(row.expertId, row1);
      }
      const list = row1.get(day) ?? [];
      list.push(row);
      row1.set(day, list);
    }
    return map;
  }, [attendances, typeFilter]);

  const totalsByExpert = useMemo(() => {
    const totals = new Map<number, { fee: number; days: number }>();
    for (const row of attendances) {
      const prev = totals.get(row.expertId) ?? { fee: 0, days: 0 };
      prev.fee += Number(row.feeSnapshot) || 0;
      if (row.attendType === "duty" || row.attendType === "overtime") {
        prev.days += Number(row.hours) || 0;
      }
      totals.set(row.expertId, prev);
    }
    return totals;
  }, [attendances]);

  return (
    <div className="d-att-manage">
      <div className="d-att-manage__head">
        <div className="d-att-manage__nav">
          <button className="d-icon-btn" onClick={() => setYearMonth(shiftYearMonth(yearMonth, -1))} disabled={loading} aria-label="上月"><DIcon name="chevron_left" size={14} /></button>
          <span className="d-att-manage__month">{yearMonth}</span>
          <button className="d-icon-btn" onClick={() => setYearMonth(shiftYearMonth(yearMonth, 1))} disabled={loading} aria-label="下月"><DIcon name="chevron_right" size={14} /></button>
          <button className="d-btn d-btn--secondary d-btn--small" onClick={() => setYearMonth(currentYearMonth())}>本月</button>
        </div>
        <div className="d-att-manage__filters">
          <input className="d-table-toolbar__input" placeholder="按专家姓名/分类搜索" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
          <select className="d-table-toolbar__select" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="">全部类型</option>
            {ATTEND_TYPE_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <button className="d-btn d-btn--secondary" onClick={() => void load()} disabled={loading}>
            <DIcon name="refresh" size={14} className={loading ? "d-spin" : undefined} /> 刷新
          </button>
        </div>
      </div>

      {error && <div className="d-admin-alert">{error}</div>}

      <div className="d-att-grid">
        <div className="d-att-grid__head">
          <div className="d-att-grid__head-expert">专家</div>
          <div className="d-att-grid__head-days">
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const date = new Date(`${yearMonth}-${String(day).padStart(2, "0")}`);
              const dow = date.getDay();
              const isWeekend = dow === 0 || dow === 6;
              return <span key={day} className={`d-att-grid__day ${isWeekend ? "is-weekend" : ""}`}>{day}</span>;
            })}
          </div>
          <div className="d-att-grid__head-total">本月应付</div>
        </div>
        <div className="d-att-grid__body">
          {filteredExperts.map((expert) => {
            const row = matrix.get(expert.id) ?? new Map();
            const total = totalsByExpert.get(expert.id) ?? { fee: 0, days: 0 };
            return (
              <div key={expert.id} className="d-att-grid__row" onClick={() => onOpenExpert(expert)}>
                <div className="d-att-grid__expert">
                  <span
                    className="d-avatar__circle"
                    style={{ ["--d-avatar-bg" as string]: pickAvatarBg(expert.name || String(expert.id)) }}
                    aria-hidden="true"
                  >
                    {avatarInitials(expert.name)}
                  </span>
                  <div>
                    <strong>{expert.name}</strong>
                    <small>{expert.categoryName || "未分类"} · {formatYuan(expert.dailyFee)}/天</small>
                  </div>
                </div>
                <div className="d-att-grid__days">
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const records = row.get(day) ?? [];
                    if (records.length === 0) return <span key={day} className="d-att-grid__cell" />;
                    const main = records[0];
                    return (
                      <span
                        key={day}
                        className={`d-att-grid__cell d-att-grid__cell--${main.attendType}`}
                        title={`${main.attendDate} ${main.attendTypeLabel} ${main.hours}h${main.reviewNo ? ` ${main.reviewNo}` : ""}`}
                      >
                        {records.length > 1 ? records.length : ""}
                      </span>
                    );
                  })}
                </div>
                <div className="d-att-grid__total">
                  <strong>{formatYuan(total.fee)}</strong>
                  <small>{total.days.toFixed(1)} 工时</small>
                </div>
              </div>
            );
          })}
          {filteredExperts.length === 0 && <div className="d-placeholder">没有匹配的专家</div>}
        </div>
      </div>
    </div>
  );
}
