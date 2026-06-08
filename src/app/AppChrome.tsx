import { Icon } from "../shared/Icon";

export type NavKey = "portal" | "todo" | "messages" | "profile";

export function TopBar({ title, unread }: { title: string; unread?: number }) {
  return (
    <header className="topbar">
      <div className="topbar__brand">
        <div className="avatar">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCd-Se47_3EOOGaj8nMTDEJPoX6UJAIhKLQ2MP48E_kFZZm1oXiIjnuiyCBmeSBfPVSD0tl1AtBjgyBdUQ-GItr9vcK4RYl9-8OTfAl0ICEyhbuXCcoVXHFl0IK322BgccIpExQigxcgJWY3yA5TyT0qRrW4kIXYEDxoZZBYiOV9Pv9QWTqGpMjJs-pK_l6C2ml37LXsgqBZB7k9KE8r0kpk9CGsaPqYL0BXbm8Gp-0x-PjhCLz8Xghmp9N3cl8sSHJuvZP5oKYQ6jg"
            alt="用户头像"
          />
        </div>
        <strong>{title}</strong>
      </div>
      <button className="icon-button" aria-label="通知">
        <Icon name="notifications" />
        {unread ? <i className="icon-button__dot" /> : null}
      </button>
    </header>
  );
}

export function BottomNav({
  active,
  onNavigate,
  todoCount,
  unread,
}: {
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  todoCount: number;
  unread: number;
}) {
  const items: { key: NavKey; label: string; icon: string; badge?: number }[] = [
    { key: "portal", label: "工作台", icon: "apps" },
    { key: "todo", label: "待办", icon: "assignment_turned_in", badge: todoCount },
    { key: "messages", label: "消息", icon: "notifications", badge: unread },
    { key: "profile", label: "我的", icon: "person" },
  ];
  return (
    <nav className="bottom-nav" aria-label="底部导航">
      {items.map((item) => (
        <button
          key={item.key}
          className={`bottom-nav__item ${active === item.key ? "is-active" : ""}`}
          onClick={() => onNavigate(item.key)}
        >
          <span className="bottom-nav__icon-wrap">
            <Icon name={item.icon} filled={active === item.key} size={28} />
            {item.badge ? <i className="bottom-nav__badge">{item.badge > 99 ? "99+" : item.badge}</i> : null}
          </span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
