import { Icon } from "../shared/Icon";
import { PageHeader } from "../shared/ui";
import type { MessageItem } from "../shared/types";

const typeMeta: Record<MessageItem["type"], { icon: string; tone: string; label: string }> = {
  todo: { icon: "assignment_turned_in", tone: "danger", label: "待办提醒" },
  result: { icon: "verified", tone: "success", label: "结果通知" },
  notice: { icon: "info", tone: "blue", label: "系统公告" },
};

// 消息中心（站内通知/公告，对应后端 sys_notice）
export function MessageCenter({ items, onRead }: { items: MessageItem[]; onRead: (id: string) => void }) {
  return (
    <>
      <PageHeader title="消息中心" subtitle="评审动态、结果通知与系统公告" />
      <div className="msg-list">
        {items.map((item) => {
          const meta = typeMeta[item.type];
          return (
            <button
              key={item.id}
              className={`msg-item ${item.read ? "is-read" : ""}`}
              onClick={() => onRead(item.id)}
            >
              <span className={`msg-item__icon ${meta.tone}`}>
                <Icon name={meta.icon} filled size={20} />
              </span>
              <span className="msg-item__main">
                <span className="msg-item__top">
                  <strong>{item.title}</strong>
                  {!item.read && <i className="msg-dot" />}
                </span>
                <p>{item.content}</p>
                <span className="tag-row">
                  <i className={`tag ${meta.tone}`}>{meta.label}</i>
                  <em className="msg-time">{item.time}</em>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
