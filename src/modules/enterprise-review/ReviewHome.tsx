import { Icon } from "../../shared/Icon";
import { Card, SectionTitle } from "../../shared/ui";
import type { Review } from "../../shared/types";
import { ReviewItem } from "./ReviewViews";

// 评审模块首页（业务模块级主页，区别于平台工作台门户）
export function ReviewHome({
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
  const pending = reviews.filter((review) => review.status === "待我审批").length;
  const processing = reviews.filter((review) => review.status === "处理中").length;
  const approved = reviews.filter((review) => review.status === "已通过").length;

  return (
    <>
      <section className="module-hero">
        <span className="module-hero__badge">
          <Icon name="shield" filled size={22} />
        </span>
        <div>
          <strong>企业标准化评审</strong>
          <small>安全卫生评价评审全流程 · 留痕可追溯</small>
        </div>
      </section>

      <section className="home-actions">
        <button className="hero-action" onClick={onStart}>
          <span>
            <strong>发起新评审</strong>
            <small>发起新的评审流程，上传材料</small>
          </span>
          <span className="hero-action__icon">
            <Icon name="add_circle" filled size={34} />
          </span>
        </button>
        <button className="plain-action" onClick={onList}>
          <span>
            <strong>查看现有评审</strong>
            <small>追踪进度、查看历史记录和批注详情</small>
          </span>
          <span className="plain-action__icon">
            <Icon name="list_alt" size={30} />
          </span>
        </button>
      </section>

      <section>
        <SectionTitle title="评审看板" />
        <div className="stats stats--triple">
          <Card>
            <span className="stat-label danger">
              <Icon name="error" filled size={20} />
              待我审批
            </span>
            <strong className="stat-value">{String(pending).padStart(2, "0")}</strong>
          </Card>
          <Card>
            <span className="stat-label blue">
              <Icon name="sync" size={20} />
              处理中
            </span>
            <strong className="stat-value">{String(processing).padStart(2, "0")}</strong>
          </Card>
          <Card>
            <span className="stat-label success">
              <Icon name="verified" filled size={20} />
              已通过
            </span>
            <strong className="stat-value">{String(approved).padStart(2, "0")}</strong>
          </Card>
        </div>
      </section>

      <section>
        <SectionTitle title="最近动态" action="查看全部" onAction={onList} />
        <div className="list">
          {reviews.slice(0, 3).map((review) => (
            <ReviewItem key={review.id} review={review} onClick={() => onDetail(review)} />
          ))}
        </div>
      </section>
    </>
  );
}
