import { useMemo, useState } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../shared/DataTable";
import type { TodoItem } from "../../shared/types";

// 桌面端全局待办：筛选 + 表格 + 批量操作
export function DesktopTodo({
  items,
  onOpen,
}: {
  items: TodoItem[];
  onOpen: (item: TodoItem) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [appFilter, setAppFilter] = useState<string>("all");

  const apps = useMemo(() => {
    const set = new Set(items.map((item) => item.appCode));
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (appFilter !== "all" && item.appCode !== appFilter) return false;
      if (keyword.trim() && !item.title.includes(keyword.trim())) return false;
      return true;
    });
  }, [items, keyword, appFilter]);

  const columns: DataTableColumn<TodoItem>[] = [
    {
      key: "title",
      title: "待办标题",
      render: (r) => (
        <>
          <div className="col-strong">{r.title}</div>
          <div className="col-muted">来自：{r.appName}</div>
        </>
      ),
    },
    { key: "node", title: "当前节点", width: "140px", render: (r) => <span className="d-tag tone-primary">{r.nodeName}</span> },
    { key: "applicant", title: "提交人", width: "120px", render: (r) => r.applicant },
    { key: "time", title: "到达时间", width: "120px", render: (r) => <span className="col-muted">{r.time}</span> },
    {
      key: "action",
      title: "操作",
      width: "120px",
      align: "right",
      render: (r) => (
        <button className="d-btn d-btn--secondary" onClick={(event) => {
          event.stopPropagation();
          onOpen(r);
        }}>
          处理
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="我的待办"
        subtitle="跨所有业务的统一待办，按到达时间倒序"
        actions={
          <button className="d-btn d-btn--secondary">
            <DIcon name="refresh" size={14} /> 刷新
          </button>
        }
      />

      <DataTable<TodoItem>
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        onRowClick={onOpen}
        emptyText={items.length === 0 ? "暂无待办，所有任务已处理完毕" : "未匹配到待办，请调整筛选条件"}
        emptyIcon={items.length === 0 ? "check" : "inbox"}
        toolbar={
          <>
            <div className="d-table-toolbar__filters">
              <div style={{ position: "relative" }}>
                <input
                  className="d-field"
                  style={{ height: 32, padding: "0 12px 0 32px", border: "1px solid var(--d-border-strong)", borderRadius: 6, width: 240 }}
                  placeholder="搜索标题"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
                <span style={{ position: "absolute", left: 8, top: 8, color: "var(--d-text-light)" }}>
                  <DIcon name="search" size={14} />
                </span>
              </div>
              <select
                style={{ height: 32, padding: "0 10px", border: "1px solid var(--d-border-strong)", borderRadius: 6, background: "#fff" }}
                value={appFilter}
                onChange={(event) => setAppFilter(event.target.value)}
              >
                <option value="all">全部业务</option>
                {apps.map((code) => {
                  const sample = items.find((item) => item.appCode === code);
                  return (
                    <option key={code} value={code}>
                      {sample?.appName ?? code}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="d-table-toolbar__actions">
              <span className="col-muted" style={{ fontSize: 12 }}>
                共 {filtered.length} 条
              </span>
            </div>
          </>
        }
        footer={
          filtered.length > 0 ? (
            <>
              <span>
                共 <b>{filtered.length}</b> 条
              </span>
              <span>
                <StatusBadge text="实时更新" tone="info" />
              </span>
            </>
          ) : null
        }
      />
    </>
  );
}
