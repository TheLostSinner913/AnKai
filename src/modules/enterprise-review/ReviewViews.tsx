import { Icon } from "../../shared/Icon";
import { Card, PageHeader } from "../../shared/ui";
import type { Review } from "../../shared/types";

export function ReviewItem({ review, onClick }: { review: Review; onClick: () => void }) {
  const type = review.status === "待我审批" ? "danger" : review.status === "已通过" ? "success" : "blue";
  return (
    <button className="review-item" onClick={onClick}>
      <span className={`review-item__icon ${type}`}>
        <Icon name={review.status === "待我审批" ? "priority_high" : "task"} size={20} />
      </span>
      <span className="review-item__main">
        <span className="review-item__top">
          <strong>{review.title}</strong>
          <em>{review.time}</em>
        </span>
        <span>
          提交人：{review.applicant}｜部门：{review.department}
        </span>
        <span className="tag-row">
          <i className={`tag ${type}`}>{review.status}</i>
          <i className="tag">{review.type}</i>
        </span>
      </span>
    </button>
  );
}

export function ReviewList({ reviews, onDetail }: { reviews: Review[]; onDetail: (review: Review) => void }) {
  return (
    <>
      <PageHeader title="评审记录" subtitle="查看全部评审单的进度与历史" />
      <div className="list">
        {reviews.map((review) => (
          <ReviewItem key={review.id} review={review} onClick={() => onDetail(review)} />
        ))}
      </div>
    </>
  );
}

export function ReviewDetail({ review }: { review: Review }) {
  return (
    <>
      <PageHeader title="评审详情与审核" subtitle={`${review.id}｜当前状态：${review.status}`} />
      <Card>
        <div className="detail-head">
          <h2>{review.title}</h2>
          <i className="tag blue">{review.currentNode}</i>
        </div>
        <div className="kv-list">
          <p>
            <span>提交人</span>
            <strong>{review.applicant}</strong>
          </p>
          <p>
            <span>所属部门</span>
            <strong>{review.department}</strong>
          </p>
          <p>
            <span>评审类型</span>
            <strong>{review.type}</strong>
          </p>
          <p>
            <span>预算金额</span>
            <strong>{Number(review.amount) ? `¥${Number(review.amount).toLocaleString("zh-CN")}` : "无需预算"}</strong>
          </p>
        </div>
      </Card>
      <Card>
        <h2>流程日志</h2>
        <div className="timeline">
          {["企业信息已提交", "评审人与方案已确认", "报告材料已上传", "等待终审处理"].map((item, index) => (
            <div className="timeline__item" key={item}>
              <span>
                <Icon name={index < 3 ? "check" : "more_horiz"} size={18} />
              </span>
              <div>
                <strong>{item}</strong>
                <p>{index < 3 ? "模拟流程已完成" : "当前节点"}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
