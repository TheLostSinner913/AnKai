import { DIcon } from "../shared/DesktopIcon";
import { KpiCard } from "../shared/KpiCard";
import { PageHeader } from "../shared/PageHeader";

// 数据看板：首版无图表库，预留容器 + 模拟柱形/进度展示
// 后续接入 ECharts / Recharts 替换占位区域
export function Dashboard() {
  // mock 节点耗时数据（小时）
  const nodeData = [
    { name: "提交申请", hours: 0.5, color: "var(--d-success)" },
    { name: "专家评审", hours: 18, color: "var(--d-info)" },
    { name: "报告核验", hours: 6, color: "var(--d-primary)" },
    { name: "复查整改审核", hours: 12, color: "var(--d-warning)" },
  ];
  const maxHours = Math.max(...nodeData.map((n) => n.hours));

  // mock 人员负载
  const reviewerLoad = [
    { name: "张建设", count: 5, max: 10 },
    { name: "林晓月", count: 7, max: 10 },
    { name: "周文博", count: 3, max: 10 },
    { name: "王琪", count: 1, max: 10 },
  ];

  return (
    <>
      <PageHeader
        title="数据看板"
        subtitle="评审业务整体运行指标，按月统计"
        actions={
          <>
            <button className="d-btn d-btn--secondary">
              <DIcon name="refresh" size={14} /> 刷新
            </button>
            <button className="d-btn d-btn--secondary">
              <DIcon name="download" size={14} /> 导出报表
            </button>
          </>
        }
      />

      <div className="d-kpi-grid">
        <KpiCard label="本月新增评审" value="24" icon="rate_review" tone="primary" trend={{ delta: "较上月 +18%", direction: "up" }} />
        <KpiCard label="本月通过率" value="92%" icon="verified" tone="success" trend={{ delta: "较上月 +3%", direction: "up" }} />
        <KpiCard label="平均流转时长" value="36h" icon="history" tone="info" trend={{ delta: "较上月 -5h", direction: "down" }} hint="时长缩短代表效率提升" />
        <KpiCard label="超时未处理" value="3" icon="error" tone="danger" trend={{ delta: "较上月 +1", direction: "up" }} hint="需关注" />
      </div>

      <div className="d-two-col">
        <section className="d-card">
          <div className="d-card__head">
            <h3>各节点平均耗时</h3>
            <span className="d-link">本月</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {nodeData.map((item) => (
              <div key={item.name}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                  <span className="col-strong">{item.name}</span>
                  <span className="col-muted">{item.hours} h</span>
                </div>
                <div style={{ height: 8, background: "var(--d-surface-3)", borderRadius: 4, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${(item.hours / maxHours) * 100}%`,
                      height: "100%",
                      background: item.color,
                      transition: "width 200ms",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              marginTop: 16,
              padding: 12,
              background: "var(--d-surface-2)",
              borderRadius: 6,
              fontSize: 12,
              color: "var(--d-text-muted)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <DIcon name="info" size={14} />
            首版用纯 CSS 进度条占位，后续接入 ECharts 后替换为柱状图。
          </div>
        </section>

        <section className="d-card">
          <div className="d-card__head">
            <h3>评审专家负载</h3>
            <span className="d-link">同时进行中</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {reviewerLoad.map((r) => {
              const pct = (r.count / r.max) * 100;
              const tone = pct > 70 ? "var(--d-danger)" : pct > 40 ? "var(--d-warning)" : "var(--d-success)";
              return (
                <div key={r.name}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          background: tone,
                          color: "#fff",
                          fontSize: 11,
                          fontWeight: 600,
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        {r.name.slice(0, 1)}
                      </span>
                      <span className="col-strong">{r.name}</span>
                    </span>
                    <span className="col-muted">{r.count} / {r.max}</span>
                  </div>
                  <div style={{ height: 6, background: "var(--d-surface-3)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: tone, transition: "width 200ms" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="d-placeholder">
        <DIcon name="trending_up" size={32} />
        <strong>更多图表待接入图表库后实现</strong>
        <p>规划：评审趋势折线图、企业分布饼图、月度通过率对比图等。技术选型待定（ECharts / Recharts）。</p>
      </div>
    </>
  );
}
