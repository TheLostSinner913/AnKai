import { Icon } from "../shared/Icon";
import { SectionTitle } from "../shared/ui";
import type { AppModule } from "../shared/types";

// 工作台门户：首页只保留统计展示和业务应用入口。
export function PortalHome({
  userName,
  todoTotal,
  unreadTotal,
  apps,
  onOpenApp,
}: {
  userName: string;
  todoTotal: number;
  unreadTotal: number;
  apps: AppModule[];
  onOpenApp: (code: string) => void;
}) {
  return (
    <>
      <section className="portal-greeting">
        <h1>您好，{userName}</h1>
        <p>
          今日待处理 <b>{todoTotal}</b> 项 · 未读消息 <b>{unreadTotal}</b> 条
        </p>
      </section>

      <section className="portal-overview">
        <div className="overview-card overview-card--todo">
          <span className="overview-card__icon">
            <Icon name="assignment_turned_in" filled size={24} />
          </span>
          <span className="overview-card__meta">
            <strong>{String(todoTotal).padStart(2, "0")}</strong>
            <small>我的待办</small>
          </span>
        </div>
        <div className="overview-card overview-card--msg">
          <span className="overview-card__icon">
            <Icon name="mail" size={24} />
          </span>
          <span className="overview-card__meta">
            <strong>{String(unreadTotal).padStart(2, "0")}</strong>
            <small>未读消息</small>
          </span>
        </div>
      </section>

      <section>
        <SectionTitle title="业务应用" />
        <div className="app-grid">
          {apps.map((app) => (
            <button
              key={app.code}
              className="app-card"
              style={{ ["--app-theme" as string]: app.themeColor }}
              onClick={() => onOpenApp(app.code)}
              disabled={!app.enabled}
            >
              {app.todoCount > 0 && <i className="app-card__badge">{app.todoCount > 99 ? "99+" : app.todoCount}</i>}
              <span className="app-card__icon">
                <Icon name={app.icon} filled size={28} />
              </span>
              <strong>{app.name}</strong>
              <small>{app.subtitle}</small>
            </button>
          ))}

          <div className="app-card app-card--placeholder" aria-hidden="true">
            <span className="app-card__icon">
              <Icon name="add_circle" size={28} />
            </span>
            <strong>更多业务</strong>
            <small>敬请期待</small>
          </div>
        </div>
      </section>
    </>
  );
}
