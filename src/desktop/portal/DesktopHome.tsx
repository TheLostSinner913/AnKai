import { DIcon } from "../shared/DesktopIcon";
import { KpiCard } from "../shared/KpiCard";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../shared/DataTable";
import type { AppModule, Review } from "../../shared/types";

// 桌面端工作台首页：KPI 4 卡 + 业务应用宫格 + 最近评审记录
export function DesktopHome({
  userName,
  userDept,
  todoTotal,
  unreadTotal,
  processingTotal,
  approvedTotal,
  apps,
  recentReviews,
  onOpenApp,
  onOpenTodo,
  onOpenMessages,
  onOpenReviewDetail,
  onOpenReviewList,
}: {
  userName: string;
  userDept: string;
  todoTotal: number;
  unreadTotal: number;
  processingTotal: number;
  approvedTotal: number;
  apps: AppModule[];
  recentReviews: Review[];
  onOpenApp: (code: string) => void;
  onOpenTodo: () => void;
  onOpenMessages: () => void;
  onOpenReviewDetail: (review: Review) => void;
  onOpenReviewList: () => void;
}) {
  const reviewColumns: DataTableColumn<Review>[] = [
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
    {
      key: "applicant",
      title: "提交人",
      width: "120px",
      render: (r) => r.applicant,
    },
    {
      key: "department",
      title: "部门",
      width: "120px",
      render: (r) => <span className="col-muted">{r.department}</span>,
    },
    {
      key: "type",
      title: "类型",
      width: "140px",
      render: (r) => <span className="d-tag">{r.type}</span>,
    },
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
    {
      key: "currentNode",
      title: "当前节点",
      width: "120px",
      render: (r) => <span className="col-muted">{r.currentNode}</span>,
    },
    {
      key: "time",
      title: "更新时间",
      width: "100px",
      align: "right",
      render: (r) => <span className="col-muted">{r.time}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title={`您好，${userName}`}
        subtitle={`${userDept}｜今日待处理 ${todoTotal} 项 · 未读消息 ${unreadTotal} 条`}
        actions={
          <button className="d-btn d-btn--primary" onClick={() => onOpenApp("ENTERPRISE_REVIEW")}>
            <DIcon name="add" size={14} /> 发起评审
          </button>
        }
      />

      <div className="d-kpi-grid">
        <KpiCard
          label="我的待办"
          value={String(todoTotal).padStart(2, "0")}
          icon="assignment_turned_in"
          tone="warning"
          hint="点击查看待办列表"
          trend={{ delta: "较昨日 +1", direction: "up" }}
          onClick={onOpenTodo}
        />
        <KpiCard
          label="未读消息"
          value={String(unreadTotal).padStart(2, "0")}
          icon="mail"
          tone="info"
          hint="点击查看消息中心"
          onClick={onOpenMessages}
        />
        <KpiCard
          label="处理中评审"
          value={String(processingTotal).padStart(2, "0")}
          icon="sync"
          tone="primary"
          hint="跨业务进行中的流程"
        />
        <KpiCard
          label="已通过评审"
          value={String(approvedTotal).padStart(2, "0")}
          icon="verified"
          tone="success"
          hint="本月累计通过数"
          trend={{ delta: "较上月 +12%", direction: "up" }}
        />
      </div>

      <section className="d-card">
        <div className="d-card__head">
          <h3>业务应用</h3>
          <span className="d-link">数据驱动 · 按权限自动出卡</span>
        </div>
        <div className="d-app-grid">
          {apps.map((app) => (
            <button
              key={app.code}
              className="d-app-card"
              style={{ ["--app-theme" as string]: app.themeColor }}
              onClick={() => onOpenApp(app.code)}
              disabled={!app.enabled}
            >
              {app.todoCount > 0 && (
                <span className="d-app-card__badge">{app.todoCount > 99 ? "99+" : app.todoCount}</span>
              )}
              <span className="d-app-card__icon">
                <DIcon name={app.icon} size={20} filled />
              </span>
              <span className="d-app-card__main">
                <strong>{app.name}</strong>
                <small>{app.subtitle}</small>
              </span>
            </button>
          ))}
          <div className="d-app-card is-placeholder" aria-hidden="true">
            <span className="d-app-card__icon">
              <DIcon name="add_circle" size={20} />
            </span>
            <span className="d-app-card__main">
              <strong>更多业务</strong>
              <small>敬请期待</small>
            </span>
          </div>
        </div>
      </section>

      <section className="d-card">
        <div className="d-card__head">
          <h3>最近评审</h3>
          <span className="d-link" onClick={onOpenReviewList}>
            查看全部 <DIcon name="chevron_right" size={12} />
          </span>
        </div>
        <DataTable<Review>
          columns={reviewColumns}
          rows={recentReviews}
          rowKey={(row) => row.id}
          onRowClick={onOpenReviewDetail}
          emptyText="暂无评审记录"
        />
      </section>
    </>
  );
}
