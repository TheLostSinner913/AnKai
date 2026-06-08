// 评审专家考勤月历组件
// - 6 行 x 7 列 = 42 单元格，覆盖一个月（含上下月填充）
// - 单元格内显示日期和该日所有考勤记录（小色块）
// - 单元格可点击：onSelectDay(date) 由父组件处理（弹出当日记录列表 / 新增）

import { useMemo } from "react";
import type { AttendanceRow, AttendanceType } from "./types";

interface AttendanceCalendarProps {
  yearMonth: string; // YYYY-MM
  attendances: AttendanceRow[];
  selectedDate?: string | null;
  onSelectDay?: (date: string) => void;
}

interface DayCell {
  date: string;            // YYYY-MM-DD
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
}

const WEEK_LABELS = ["一", "二", "三", "四", "五", "六", "日"];
const TYPE_TONE: Record<AttendanceType, string> = {
  duty: "duty",
  overtime: "overtime",
  leave: "leave",
  absent: "absent",
};

function buildCalendar(yearMonth: string): DayCell[] {
  const [year, month] = yearMonth.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const todayStr = formatDate(new Date());
  // 转为周一为首：JS getDay() 周日=0，转为周一=0
  const firstDow = (firstDay.getDay() + 6) % 7;
  const cells: DayCell[] = [];
  // 上月末尾
  for (let i = firstDow - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, -i);
    cells.push(toCell(d, false, todayStr));
  }
  // 本月
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const d = new Date(year, month - 1, i);
    cells.push(toCell(d, true, todayStr));
  }
  // 下月填满 42 格
  while (cells.length < 42) {
    const last = cells[cells.length - 1];
    const lastDate = new Date(last.date);
    lastDate.setDate(lastDate.getDate() + 1);
    cells.push(toCell(lastDate, false, todayStr));
  }
  return cells;
}

function toCell(date: Date, isCurrentMonth: boolean, todayStr: string): DayCell {
  const iso = formatDate(date);
  const dow = date.getDay(); // 0=周日 6=周六
  return {
    date: iso,
    day: date.getDate(),
    isCurrentMonth,
    isToday: iso === todayStr,
    isWeekend: dow === 0 || dow === 6,
  };
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AttendanceCalendar({ yearMonth, attendances, selectedDate, onSelectDay }: AttendanceCalendarProps) {
  const cells = useMemo(() => buildCalendar(yearMonth), [yearMonth]);
  const grouped = useMemo(() => {
    const map = new Map<string, AttendanceRow[]>();
    for (const row of attendances) {
      const list = map.get(row.attendDate) ?? [];
      list.push(row);
      map.set(row.attendDate, list);
    }
    return map;
  }, [attendances]);

  return (
    <div className="d-att-calendar" role="grid" aria-label="评审专家考勤月历">
      <div className="d-att-calendar__head">
        {WEEK_LABELS.map((label, idx) => (
          <span key={label} className={idx >= 5 ? "is-weekend" : ""}>{label}</span>
        ))}
      </div>
      <div className="d-att-calendar__body">
        {cells.map((cell) => {
          const records = grouped.get(cell.date) ?? [];
          const classes = [
            "d-att-cell",
            cell.isCurrentMonth ? "" : "is-other",
            cell.isToday ? "is-today" : "",
            cell.isWeekend ? "is-weekend" : "",
            selectedDate === cell.date ? "is-selected" : "",
            records.length > 0 ? "has-record" : "",
          ].filter(Boolean).join(" ");
          return (
            <button
              type="button"
              key={cell.date}
              className={classes}
              role="gridcell"
              aria-label={`${cell.date} 共 ${records.length} 条考勤`}
              onClick={() => onSelectDay?.(cell.date)}
            >
              <span className="d-att-cell__day">{cell.day}</span>
              {records.length > 0 && (
                <span className="d-att-cell__dots" aria-hidden>
                  {records.slice(0, 3).map((row) => (
                    <i key={row.id} className={`d-att-dot d-att-dot--${TYPE_TONE[row.attendType]}`} title={`${row.attendTypeLabel} · ${row.hours}h`} />
                  ))}
                  {records.length > 3 && <i className="d-att-dot d-att-dot--more">+{records.length - 3}</i>}
                </span>
              )}
              {records.length > 0 && (
                <span className="d-att-cell__label">{records[0].attendTypeLabel}{records[0].reviewNo ? ` · ${records[0].reviewNo.slice(-4)}` : ""}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
