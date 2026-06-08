import type { ReactNode } from "react";
import { DIcon } from "./DesktopIcon";

// 通用数据表格：列驱动，支持空状态、行点击、状态徽标渲染
// 不依赖任何业务，纯结构组件

export interface DataTableColumn<T> {
  key: string;
  title: string;
  width?: string;          // 如 "120px"
  align?: "left" | "right" | "center";
  render: (row: T, index: number) => ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  emptyText = "暂无数据",
  emptyIcon = "inbox",
  toolbar,
  footer,
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  emptyText?: string;
  emptyIcon?: string;
  toolbar?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="d-table-wrap">
      {toolbar && <div className="d-table-toolbar">{toolbar}</div>}
      <div className="d-table-scroll">
        {rows.length === 0 ? (
          <div className="d-table-empty">
            <DIcon name={emptyIcon} size={28} />
            <strong>{emptyText}</strong>
          </div>
        ) : (
          <table className="d-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`d-table__cell d-table__cell--${col.key}`}
                    style={{ width: col.width, textAlign: "center" }}
                  >
                    {col.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={rowKey(row, index)}
                  className={onRowClick ? "is-clickable" : ""}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`d-table__cell d-table__cell--${col.key}`}
                      style={{ textAlign: "center" }}
                    >
                      {col.render(row, index)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {footer && <div className="d-table-foot">{footer}</div>}
    </div>
  );
}

// 状态徽标：圆点 + 文字
export function StatusBadge({
  text,
  tone,
}: {
  text: string;
  tone: "success" | "warning" | "info" | "danger" | "muted";
}) {
  return <span className={`d-status tone-${tone}`}>{text}</span>;
}
