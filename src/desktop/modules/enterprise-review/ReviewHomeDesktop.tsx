import { DIcon } from "../../shared/DesktopIcon";
import { KpiCard } from "../../shared/KpiCard";
import { PageHeader } from "../../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../../shared/DataTable";
import type { Review } from "../../../shared/types";

// 桌面端评审模块首页：四张 KPI + 快捷入口 + 最近评审列表
export function ReviewHomeDesktop({
  reviews,
  onStart,
  onList,
  onDetail,
}: {
  reviews: Review[];
  onStart: () => void;
  onList: () => void;
  onDetail: (review: Review) => void;
}) {
  const pending = reviews.filter((r) => r.status === "待我审批").length;
  const processing = reviews.filter((r) => r.status === "处理中").length;
  const approved = reviews.filter((r) => r.status === "已通过").length;
  const total = reviews.length;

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
    { key: "type", title: "类型", width: "140px", render: (r) => <span className="d-tag">{r.type}</span> },
    {
      key: "status",
      title: "状态",
      width: "120px",
      render: (r) => (
        <StatusBadge text={r.status} tone={r.status === "待我审批" ? "warning" : r.status === "已通过" ? "success" : "info"} />
      ),
    },
    { key: "currentNode", title: "当前节点", width: "120px", render: (r) => <span className="col-muted">{r.currentNode}</span> },
    { key: "time", title: "更新时间", width: "100px", align: "right", render: (r) => <span className="col-muted">{r.time}</span> },
  ];

  return (
    <>
      <PageHeader
        title="企业标准化评审"
        subtitle="安全卫生评价评审全流程 · 留痕可追溯"
        actions={
          <>
            <button className="d-btn d-btn--secondary" onClick={onList}>
              <DIcon name="list_alt" size={14} /> 评审记录
            </button>
            <button className="d-btn d-btn--primary" onClick={onStart}>
              <DIcon name="add" size={14} /> 发起新评审
            </button>
          </>
        }
      />

      <div className="d-kpi-grid">
        <KpiCard label="待我审批" value={String(pending).padStart(2, "0")} icon="priority_high" tone="danger" hint="需要您处理的评审" />
        <KpiCard label="处理中" value={String(processing).padStart(2, "0")} icon="sync" tone="info" hint="流程进行中" />
        <KpiCard label="已通过" value={String(approved).padStart(2, "0")} icon="verified" tone="success" hint="本月累计" />
        <KpiCard label="评审总数" value={String(total).padStart(2, "0")} icon="rate_review" tone="primary" hint="所有评审单数量" />
      </div>

      <section className="d-card">
        <div className="d-card__head">
          <h3>最近评审</h3>
          <span className="d-link" onClick={onList}>
            查看全部 <DIcon name="chevron_right" size={12} />
          </span>
        </div>
        <DataTable<Review>
          columns={columns}
          rows={reviews.slice(0, 5)}
          rowKey={(row) => row.id}
          onRowClick={onDetail}
        />
      </section>
    </>
  );
}
