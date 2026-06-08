import type { ReactNode } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { sideMenu, viewMeta, type DesktopView } from "../routes";
import { switchTo } from "../../deviceRouter";

// 桌面端外壳：左侧栏 + 顶栏 + 内容区 + 面包屑
// 不引入路由库，view 状态由 DesktopApp 持有

export function DesktopShell({
  view,
  collapsed,
  onToggleCollapse,
  onNavigate,
  todoCount,
  unreadCount,
  userName,
  userDept,
  onLogout,
  children,
}: {
  view: DesktopView;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: (view: DesktopView) => void;
  todoCount: number;
  unreadCount: number;
  userName: string;
  userDept: string;
  onLogout: () => void;
  children: ReactNode;
}) {
  const meta = viewMeta[view];
  return (
    <div className={`d-shell ${collapsed ? "d-shell--collapsed" : ""}`}>
      <SideNav view={view} onNavigate={onNavigate} todoCount={todoCount} unreadCount={unreadCount} />
      <div className="d-main">
        <TopBar
          onToggleCollapse={onToggleCollapse}
          unreadCount={unreadCount}
          userName={userName}
          userDept={userDept}
          onLogout={onLogout}
          onMessages={() => onNavigate("messages")}
          onProfile={() => onNavigate("profile")}
        />
        <div className="d-content">
          <Breadcrumb groupName={meta.group} pageName={meta.title} onHome={() => onNavigate("portal")} />
          {children}
        </div>
      </div>
    </div>
  );
}

function SideNav({
  view,
  onNavigate,
  todoCount,
  unreadCount,
}: {
  view: DesktopView;
  onNavigate: (view: DesktopView) => void;
  todoCount: number;
  unreadCount: number;
}) {
  return (
    <aside className="d-side" aria-label="主导航">
      <div className="d-side__brand">
        <span className="d-side__brand-mark">
          <DIcon name="shield" size={18} filled />
        </span>
        <span className="d-side__brand-text">安凯OA办公系统</span>
      </div>
      <nav className="d-side__nav">
        {sideMenu.map((group) => (
          <div key={group.title}>
            <div className="d-side__group-title">{group.title}</div>
            {group.items.map((item) => {
              if (!item.view) return null;
              const active = isMenuActive(item.view, view);
              const badge =
                item.view === "todo" ? todoCount : item.view === "messages" ? unreadCount : 0;
              return (
                <button
                  key={item.key}
                  className={`d-side__item ${active ? "is-active" : ""}`}
                  onClick={() => onNavigate(item.view!)}
                >
                  <span className="d-side__item-icon">
                    <DIcon name={item.icon} size={18} />
                  </span>
                  <span className="d-side__item-text">{item.label}</span>
                  {badge > 0 && <span className="d-side__item-badge">{badge > 99 ? "99+" : badge}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}

// 子视图的高亮归属：评审子页面都高亮"企业标准化评审"
function isMenuActive(menuView: DesktopView, currentView: DesktopView): boolean {
  if (menuView === currentView) return true;
  if (menuView === "review_home") {
    return ["review_list", "review_detail", "review_flow"].includes(currentView);
  }
  return false;
}

function TopBar({
  onToggleCollapse,
  unreadCount,
  userName,
  userDept,
  onLogout,
  onMessages,
  onProfile,
}: {
  onToggleCollapse: () => void;
  unreadCount: number;
  userName: string;
  userDept: string;
  onLogout: () => void;
  onMessages: () => void;
  onProfile: () => void;
}) {
  const initial = userName.slice(-2);
  return (
    <header className="d-top">
      <button className="d-top__toggle" onClick={onToggleCollapse} aria-label="折叠侧栏">
        <DIcon name="menu" size={20} />
      </button>
      <div className="d-top__search">
        <span className="d-top__search-icon">
          <DIcon name="search" size={16} />
        </span>
        <input placeholder="搜索评审单 / 用户 / 文档" />
      </div>
      <div className="d-top__actions">
        <button
          className="d-top__device"
          onClick={() => switchTo("mobile")}
          aria-label="切换到手机版"
          title="切换到手机版"
        >
          <DIcon name="smartphone" size={14} /> 手机版
        </button>
        <button className="d-top__icon-btn" onClick={onMessages} aria-label="消息中心">
          <DIcon name="notifications" size={18} />
          {unreadCount > 0 && <i className="d-dot" />}
        </button>
        <button className="d-top__user" onClick={onProfile} aria-label="个人中心">
          <span className="d-top__user-avatar">{initial}</span>
          <span className="d-top__user-meta">
            <strong>{userName}</strong>
            <small>{userDept}</small>
          </span>
        </button>
        <button className="d-top__icon-btn" onClick={onLogout} aria-label="退出登录" title="退出登录">
          <DIcon name="logout" size={18} />
        </button>
      </div>
    </header>
  );
}

function Breadcrumb({
  groupName,
  pageName,
  onHome,
}: {
  groupName: string;
  pageName: string;
  onHome: () => void;
}) {
  return (
    <nav className="d-breadcrumb" aria-label="面包屑">
      <span className="d-breadcrumb__item" onClick={onHome}>
        <DIcon name="home" size={12} /> 工作台
      </span>
      <span className="d-breadcrumb__sep">
        <DIcon name="chevron_right" size={12} />
      </span>
      <span className="d-breadcrumb__item">{groupName}</span>
      <span className="d-breadcrumb__sep">
        <DIcon name="chevron_right" size={12} />
      </span>
      <span className="d-breadcrumb__item is-current">{pageName}</span>
    </nav>
  );
}
