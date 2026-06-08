import { useMemo, useState } from "react";
import { DIcon } from "../../shared/DesktopIcon";
import { PageHeader } from "../../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../../shared/DataTable";
import type { Review, ReviewStatus } from "../../../shared/types";

// 桌面端评审列表：筛选条 + 表格视图 + 状态高亮
export function ReviewListDesktop({
  reviews,
  onDetail,
  onStart,
}: {
  reviews: Review[];
  onDetail: (review: Review) => void;
  onStart: () => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<"all" | ReviewStatus>("all");

  const filtered = useMemo(() => {
    return reviews.filter((review) => {
      if (status !== "all" && review.status !== status) return false;
      if (keyword.trim()) {
        const k = keyword.trim();
        if (!review.title.includes(k) && !review.applicant.includes(k) && !review.id.includes(k)) {
          return false;
        }
      }
      return true;
    });
  }, [reviews, keyword, status]);

  const columns: DataTableColumn<Review>[] = [
    {
      key: "title",
      title: "评审标题",
      render: (r) => (
        <>
          <div className="col-strong">{r.title}</div>
          <div className="col-muted">{r.id}</div>
        </>
      ),
    },
    { key: "applicant", title: "提交人", width: "100px", render: (r) => r.applicant },
    { key: "department", title: "部门", width: "120px", render: (r) => <span className="col-muted">{r.department}</span> },
    { key: "type", title: "分区", width: "140px", render: (r) => <span className="d-tag">{r.zone || r.type}</span> },
    {
      key: "status",
      title: "状态",
      width: "120px",
      render: (r) => (
        <StatusBadge
          text={r.status}
          tone={r.status === "待我审批" ? "warning" : r.status === "已通过" ? "success" : "info"}
        />
      ),
    },
    { key: "currentNode", title: "当前节点", width: "120px", render: (r) => <span className="col-muted">{r.currentNode}</span> },
    { key: "time", title: "更新时间", width: "100px", align: "right", render: (r) => <span className="col-muted">{r.time}</span> },
    {
      key: "action",
      title: "操作",
      width: "100px",
      align: "right",
      render: (r) => (
        <button
          className="d-btn d-btn--ghost"
          onClick={(event) => {
            event.stopPropagation();
            onDetail(r);
          }}
        >
          详情 <DIcon name="chevron_right" size={12} />
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="评审记录"
        subtitle="全部评审单的进度与历史，支持按标题 / 提交人 / 编号筛选"
        actions={
          <>
            <button className="d-btn d-btn--secondary">
              <DIcon name="download" size={14} /> 导出
            </button>
            <button className="d-btn d-btn--primary" onClick={onStart}>
              <DIcon name="add" size={14} /> 发起新评审
            </button>
          </>
        }
      />

      <DataTable<Review>
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        onRowClick={onDetail}
        emptyText={reviews.length === 0 ? "暂无评审记录" : "未匹配到结果，请调整筛选条件"}
        toolbar={
          <>
            <div className="d-table-toolbar__filters">
              <div style={{ position: "relative" }}>
                <input
                  style={{
                    height: 32,
                    padding: "0 12px 0 32px",
                    border: "1px solid var(--d-border-strong)",
                    borderRadius: 6,
                    width: 280,
                    background: "#fff",
                  }}
                  placeholder="搜索评审标题 / 提交人 / 编号"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
                <span style={{ position: "absolute", left: 8, top: 8, color: "var(--d-text-light)" }}>
                  <DIcon name="search" size={14} />
                </span>
              </div>
              <select
                style={{ height: 32, padding: "0 10px", border: "1px solid var(--d-border-strong)", borderRadius: 6, background: "#fff" }}
                value={status}
                onChange={(event) => setStatus(event.target.value as typeof status)}
              >
                <option value="all">全部状态</option>
                <option value="待我审批">待我审批</option>
                <option value="处理中">处理中</option>
                <option value="已通过">已通过</option>
              </select>
              <button className="d-btn d-btn--ghost" onClick={() => { setKeyword(""); setStatus("all"); }}>
                <DIcon name="refresh" size={14} /> 重置
              </button>
            </div>
            <div className="d-table-toolbar__actions">
              <span className="col-muted" style={{ fontSize: 12 }}>共 {filtered.length} 条</span>
            </div>
          </>
        }
        footer={
          filtered.length > 0 ? (
            <>
              <span>共 <b>{filtered.length}</b> 条</span>
              <span className="col-muted">分页能力待后端接入后接入</span>
            </>
          ) : null
        }
      />
    </>
  );
}
