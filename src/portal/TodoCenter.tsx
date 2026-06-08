import { Icon } from "../shared/Icon";
import { PageHeader } from "../shared/ui";
import type { TodoItem } from "../shared/types";

// 全局待办中心（跨所有业务，对应后端 wf_task）
export function TodoCenter({ items, onOpen }: { items: TodoItem[]; onOpen: (item: TodoItem) => void }) {
  return (
    <>
      <PageHeader title="我的待办" subtitle="优先处理紧急和即将超时的节点" />
      {items.length === 0 ? (
        <div className="empty-state">
          <Icon name="check" size={34} />
          <strong>暂无待办</strong>
          <small>所有任务都已处理完毕</small>
        </div>
      ) : (
        <div className="list">
          {items.map((item) => (
            <button key={item.id} className="review-item" onClick={() => onOpen(item)}>
              <span className="review-item__icon danger">
                <Icon name="priority_high" size={20} />
              </span>
              <span className="review-item__main">
                <span className="review-item__top">
                  <strong>{item.title}</strong>
                  <em>{item.time}</em>
                </span>
                <span>
                  提交人：{item.applicant}｜当前节点：{item.nodeName}
                </span>
                <span className="tag-row">
                  <i className="tag blue">{item.appName}</i>
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
