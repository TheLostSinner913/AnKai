import { useMemo, useState } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../shared/DataTable";
import type { MessageItem } from "../../shared/types";

const typeMeta: Record<MessageItem["type"], { label: string; tone: "warning" | "success" | "info" }> = {
  todo: { label: "待办提醒", tone: "warning" },
  result: { label: "结果通知", tone: "success" },
  notice: { label: "系统公告", tone: "info" },
};

// 桌面端消息中心：表格视图 + 类型筛选 + 已读/未读
export function DesktopMessages({
  items,
  onRead,
}: {
  items: MessageItem[];
  onRead: (id: string) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<"all" | MessageItem["type"]>("all");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (unreadOnly && item.read) return false;
      return true;
    });
  }, [items, typeFilter, unreadOnly]);

  const columns: DataTableColumn<MessageItem>[] = [
    {
      key: "title",
      title: "消息标题",
      render: (r) => (
        <>
          <div className="col-strong" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {!r.read && <i style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--d-danger)" }} />}
            {r.title}
          </div>
          <div className="col-muted" style={{ marginTop: 4 }}>{r.content}</div>
        </>
      ),
    },
    {
      key: "type",
      title: "类型",
      width: "140px",
      render: (r) => <StatusBadge text={typeMeta[r.type].label} tone={typeMeta[r.type].tone} />,
    },
    {
      key: "read",
      title: "状态",
      width: "100px",
      render: (r) => <span className={r.read ? "col-muted" : "col-strong"}>{r.read ? "已读" : "未读"}</span>,
    },
    { key: "time", title: "时间", width: "120px", align: "right", render: (r) => <span className="col-muted">{r.time}</span> },
  ];

  const unreadCount = items.filter((item) => !item.read).length;

  return (
    <>
      <PageHeader
        title="消息中心"
        subtitle={`共 ${items.length} 条消息，未读 ${unreadCount} 条`}
        actions={
          <button
            className="d-btn d-btn--secondary"
            onClick={() => items.forEach((item) => !item.read && onRead(item.id))}
            disabled={unreadCount === 0}
          >
            <DIcon name="check" size={14} /> 全部标记已读
          </button>
        }
      />

      <DataTable<MessageItem>
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        onRowClick={(row) => !row.read && onRead(row.id)}
        emptyText="暂无消息"
        toolbar={
          <>
            <div className="d-table-toolbar__filters">
              <select
                style={{ height: 32, padding: "0 10px", border: "1px solid var(--d-border-strong)", borderRadius: 6, background: "#fff" }}
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
              >
                <option value="all">全部类型</option>
                <option value="todo">待办提醒</option>
                <option value="result">结果通知</option>
                <option value="notice">系统公告</option>
              </select>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--d-text-muted)" }}>
                <input
                  type="checkbox"
                  checked={unreadOnly}
                  onChange={(event) => setUnreadOnly(event.target.checked)}
                />
                只看未读
              </label>
            </div>
            <div className="d-table-toolbar__actions">
              <span className="col-muted" style={{ fontSize: 12 }}>共 {filtered.length} 条</span>
            </div>
          </>
        }
      />
    </>
  );
}
