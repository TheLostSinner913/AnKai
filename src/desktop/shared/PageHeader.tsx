import type { ReactNode } from "react";

// 桌面端页头：标题 + 副标题 + 右侧操作按钮区
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="d-page-header">
      <div className="d-page-header__main">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="d-page-header__actions">{actions}</div>}
    </header>
  );
}
