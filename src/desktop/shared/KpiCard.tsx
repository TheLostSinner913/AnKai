import type { ReactNode } from "react";
import { DIcon } from "./DesktopIcon";

// KPI 数值卡：图标 + 标签 + 数值 + 趋势子文案
export function KpiCard({
  label,
  value,
  icon,
  tone = "primary",
  trend,
  hint,
  onClick,
}: {
  label: string;
  value: ReactNode;
  icon: string;
  tone?: "primary" | "warning" | "success" | "info" | "danger";
  trend?: { delta: string; direction: "up" | "down" | "flat" };
  hint?: string;
  onClick?: () => void;
}) {
  return (
    <div
      className={`d-kpi-card ${onClick ? "is-clickable" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="d-kpi-card__head">
        <span>{label}</span>
        <span className={`d-kpi-card__icon tone-${tone}`}>
          <DIcon name={icon} size={18} filled />
        </span>
      </div>
      <div className="d-kpi-card__value">{value}</div>
      <div className="d-kpi-card__sub">
        {trend ? (
          <>
            <b className={trend.direction === "up" ? "up" : trend.direction === "down" ? "down" : ""}>
              {trend.direction === "up" ? "↑ " : trend.direction === "down" ? "↓ " : ""}
              {trend.delta}
            </b>{" "}
            {hint ?? ""}
          </>
        ) : (
          hint
        )}
      </div>
    </div>
  );
}
