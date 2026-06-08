import { DIcon } from "../../shared/DesktopIcon";
import { PageHeader } from "../../shared/PageHeader";
import { StatusBadge } from "../../shared/DataTable";
import type { Review } from "../../../shared/types";

// 桌面端评审详情：顶部状态条 + 左信息卡 + 右流程时间线
export function ReviewDetailDesktop({
  review,
  onBack,
}: {
  review: Review;
  onBack: () => void;
}) {
  const tone = review.status === "待我审批" ? "warning" : review.status === "已通过" ? "success" : "info";

  const timeline = [
    { title: "企业信息已提交", desc: "申请人填写完成", time: "5月29日 10:30", state: "done" as const },
    { title: "评审人与方案已确认", desc: `由${review.reviewers?.join("、") || "评审专家"}会签`, time: "5月29日 14:12", state: "done" as const },
    { title: "评审报告已上传", desc: "材料合规，进入终审", time: "5月29日 17:48", state: "done" as const },
    { title: review.currentNode, desc: "等待审核人处理", time: review.time, state: "current" as const },
    { title: "流程结束", desc: "通过后自动归档", time: "—", state: "pending" as const },
  ];

  return (
    <>
      <PageHeader
        title={review.title}
        subtitle={`${review.id}｜当前状态：${review.status}`}
        actions={
          <>
            <button className="d-btn d-btn--ghost" onClick={onBack}>
              <DIcon name="arrow_back" size={14} /> 返回列表
            </button>
            {review.status === "待我审批" && (
              <>
                <button className="d-btn d-btn--secondary">
                  <DIcon name="close" size={14} /> 驳回
                </button>
                <button className="d-btn d-btn--primary">
                  <DIcon name="check" size={14} /> 同意
                </button>
              </>
            )}
          </>
        }
      />

      {/* 顶部状态条 */}
      <section
        className="d-card"
        style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: "var(--d-primary-soft)",
              color: "var(--d-primary)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <DIcon name="shield" size={22} filled />
          </span>
          <div>
            <strong style={{ fontSize: 15 }}>{review.type}</strong>
            <div className="col-muted" style={{ fontSize: 12, marginTop: 2 }}>评审编号 {review.id}</div>
          </div>
        </div>
        <div style={{ width: 1, height: 32, background: "var(--d-border)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="col-muted" style={{ fontSize: 12 }}>当前节点</span>
          <span className="col-strong">{review.currentNode}</span>
        </div>
        <div style={{ width: 1, height: 32, background: "var(--d-border)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="col-muted" style={{ fontSize: 12 }}>状态</span>
          <StatusBadge text={review.status} tone={tone} />
        </div>
        <div style={{ width: 1, height: 32, background: "var(--d-border)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="col-muted" style={{ fontSize: 12 }}>更新时间</span>
          <span className="col-strong">{review.time || "刚刚"}</span>
        </div>
      </section>

      <div className="d-two-col">
        {/* 左：基本信息 + 评审材料 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="d-card">
            <div className="d-card__head">
              <h3>基本信息</h3>
            </div>
            <div className="d-desc-list">
              <div>
                <label>提交人</label>
                <strong>{review.applicant}</strong>
              </div>
              <div>
                <label>所属部门</label>
                <strong>{review.department}</strong>
              </div>
              <div>
                <label>分区</label>
                <strong>{review.zone || review.type}</strong>
              </div>
              <div>
                <label>评审专家</label>
                <strong>{review.reviewers?.join("、") || "未记录"}</strong>
              </div>
              <div>
                <label>提交时间</label>
                <strong>{review.time}</strong>
              </div>
              <div>
                <label>当前环节</label>
                <strong>{review.currentNode}</strong>
              </div>
            </div>
          </section>

          <section className="d-card">
            <div className="d-card__head">
              <h3>评审材料</h3>
              <span className="d-link">
                <DIcon name="download" size={12} /> 一键下载
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(review.attachments?.length
                ? review.attachments.map((file) => ({ name: file.name, size: "", type: materialTypeLabel(file.materialType) }))
                : [
                    { name: "暂无材料", size: "", type: "待上传" },
                  ]).map((file) => (
                <div
                  key={file.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 12px",
                    border: "1px solid var(--d-border)",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "var(--d-primary)" }}>
                    <DIcon name="description" size={20} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="col-strong" style={{ fontSize: 13 }}>{file.name}</div>
                    <div className="col-muted" style={{ fontSize: 11, marginTop: 2 }}>
                      <span className="d-tag">{file.type}</span>{file.size ? ` · ${file.size}` : ""}
                    </div>
                  </div>
                  <button className="d-btn d-btn--ghost">
                    <DIcon name="visibility" size={14} /> 预览
                  </button>
                  <button className="d-btn d-btn--ghost">
                    <DIcon name="download" size={14} /> 下载
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* 右：流程时间线 */}
        <section className="d-card" style={{ position: "sticky", top: "calc(var(--d-top-height) + 16px)" }}>
          <div className="d-card__head">
            <h3>流程时间线</h3>
          </div>
          <div className="d-timeline">
            {timeline.map((item) => (
              <div className="d-timeline__item" key={item.title}>
                <div
                  className={`d-timeline__dot ${
                    item.state === "done" ? "is-done" : item.state === "current" ? "is-current" : ""
                  }`}
                >
                  <DIcon
                    name={item.state === "done" ? "check" : item.state === "current" ? "sync" : "more_horiz"}
                    size={12}
                  />
                </div>
                <div className="d-timeline__main">
                  <strong>{item.title}</strong>
                  <p>{item.desc}</p>
                  <em>{item.time}</em>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function materialTypeLabel(type: string) {
  switch (type) {
    case "plan":
      return "评审方案";
    case "report":
      return "评审报告";
    case "recheck":
      return "复查资料";
    case "rectify":
      return "整改报告";
    default:
      return "评审材料";
  }
}
