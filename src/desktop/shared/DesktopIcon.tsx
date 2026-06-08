import type { ReactNode } from "react";

// 桌面端 SVG 图标集（24x24 viewBox，stroke 跟随 currentColor）
// 在移动端 Icon 集合的基础上扩充 OA 后台所需图标
const icons: Record<string, ReactNode> = {
  // 导航与基础
  home: <path d="M3 11 12 4l9 7v9h-6v-6H9v6H3v-9Z" />,
  apps: <path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z" />,
  dashboard: <path d="M3 5a2 2 0 0 1 2-2h6v8H3V5Zm10-2h6a2 2 0 0 1 2 2v3h-8V3Zm0 8h8v8a2 2 0 0 1-2 2h-6v-10Zm-10 2h8v8H5a2 2 0 0 1-2-2v-6Z" />,
  settings: <path d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm8 3a8 8 0 0 1-.1 1.4l2 1.6-2 3.4-2.4-1a8 8 0 0 1-2.4 1.4l-.4 2.6h-4l-.4-2.6a8 8 0 0 1-2.4-1.4l-2.4 1-2-3.4 2-1.6A8 8 0 0 1 4 12c0-.5 0-1 .1-1.4L2 9l2-3.4 2.4 1A8 8 0 0 1 8.8 5.2L9.2 2.6h4l.4 2.6c.9.3 1.7.8 2.4 1.4l2.4-1 2 3.4-2 1.6c.1.4.1.9.1 1.4Z" />,
  notifications: <path d="M18 16v-5a6 6 0 0 0-12 0v5l-2 2h16l-2-2ZM9 20h6" />,
  search: <path d="m21 21-4.5-4.5M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  menu_open: <path d="M4 6h16M4 12h10M4 18h16M16 8l-4 4 4 4" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevron_right: <path d="m9 6 6 6-6 6" />,
  chevron_left: <path d="m15 6-6 6 6 6" />,
  chevron_down: <path d="m6 9 6 6 6-6" />,
  arrow_forward: <path d="M5 12h14m-6-6 6 6-6 6" />,
  arrow_back: <path d="M19 12H5m6 6-6-6 6-6" />,

  // 业务
  shield: <path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z" />,
  rate_review: <path d="M5 5h14v11H8l-3 3V5Zm5 8 5-5m-4 0h4v4" />,
  task: <path d="M7 4h10v16H7V4Zm3 8 2 2 4-5" />,
  assignment_turned_in: <path d="M8 5h8m-7 0a3 3 0 0 1 6 0m-9 3h12v13H6V8Zm3 6 2 2 4-5" />,
  inbox: <path d="M4 13h4l2 3h4l2-3h4M4 13l2.5-8h11L20 13v6H4v-6Z" />,
  mail: <path d="M4 6h16v12H4V6Zm0 1 8 6 8-6" />,
  list_alt: <path d="M7 5h10v14H7V5Zm3 4h5m-5 4h5m-5 4h5" />,
  description: <path d="M7 3h7l3 3v15H7V3Zm7 0v4h4M9 11h6M9 15h6M9 19h3" />,
  history: <path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4m5 1v4l3 2" />,
  bolt: <path d="M13 3 4 14h7l-1 7 9-11h-7l1-7Z" />,

  // 状态
  check: <path d="m5 12 4 4L19 6" />,
  verified: <path d="m9 12 2 2 4-4m-3-7 2.4 1.8 3-.2.6 2.9 2.4 1.9-1.4 2.6 1.4 2.6-2.4 1.9-.6 2.9-3-.2L12 21l-2.4-1.8-3 .2-.6-2.9L3.6 14.6 5 12 3.6 9.4l2.4-1.9.6-2.9 3 .2L12 3Z" />,
  error: <path d="M12 8v5m0 4h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
  info: <path d="M12 10v7m0-10h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
  priority_high: <path d="M12 5v9m0 5h.01" />,
  sync: <path d="M18 8a7 7 0 0 0-12-2L4 8m2 8a7 7 0 0 0 12 2l2-2M4 8h5m11 8h-5" />,
  trending_up: <path d="m3 17 6-6 4 4 8-8m0 0h-5m5 0v5" />,
  trending_down: <path d="m3 7 6 6 4-4 8 8m0 0h-5m5 0v-5" />,

  // 个人 / 用户 / 组织
  person: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0H5Z" />,
  group: <path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7 1a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM2 20a7 7 0 0 1 14 0H2Zm14 0a5 5 0 0 1 6 0v0" />,
  shield_person: <path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-3 4a3 3 0 0 1 6 0H9Z" />,
  workspace: <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm5-2v2m8-2v2M3 11h18" />,
  building: <path d="M5 21V4h9v17M14 9h5v12M8 8h2m-2 4h2m-2 4h2" />,
  briefcase: <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Zm6-4h6a1 1 0 0 1 1 1v3H8V6a1 1 0 0 1 1-1Z" />,

  // 操作
  add: <path d="M12 5v14m-7-7h14" />,
  add_circle: <path d="M12 5v14m-7-7h14" />,
  edit: <path d="M4 20h4l11-11-4-4L4 16v4Zm11-11 4 4" />,
  delete: <path d="M6 7h12l-1 13H7L6 7Zm3-3h6v3H9V4Zm0 7v6m3-6v6m3-6v6" />,
  download: <path d="M12 4v12m-5-5 5 5 5-5M5 21h14" />,
  upload: <path d="M12 20V8m-5 5 5-5 5 5M5 4h14" />,
  cloud_upload: <path d="M16 16 12 12l-4 4m4-4v9M6 17a4 4 0 0 1 .6-7.95A6 6 0 0 1 18 10a4 4 0 0 1 0 8" />,
  attach_file: <path d="M8 12.5 14.5 6a3 3 0 0 1 4.2 4.2l-8 8a5 5 0 0 1-7.1-7.1l8.5-8.5" />,
  filter: <path d="M3 5h18l-7 8v6l-4-2v-4L3 5Z" />,
  refresh: <path d="M4 4v6h6m10 10v-6h-6M20 9a8 8 0 0 0-14-3l-2 4m0 4a8 8 0 0 0 14 3l2-4" />,
  more_vert: <path d="M12 6h.01M12 12h.01M12 18h.01" />,
  more_horiz: <path d="M6 12h.01M12 12h.01M18 12h.01" />,
  visibility: <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,

  // 安全
  lock: <path d="M7 11V8a5 5 0 0 1 10 0v3m-11 0h12v10H6V11Zm6 5v2" />,
  logout: <path d="M16 17l5-5-5-5M21 12H9M12 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7" />,
  login: <path d="M10 7V5h9v14h-9v-2m-5-5h9m-4-4 4 4-4 4" />,
  play_arrow: <path d="M8 5v14l11-7L8 5Z" />,

  // 设备
  smartphone: <path d="M7 3h10v18H7V3Zm5 16h.01" />,
  desktop: <path d="M3 5h18v12H3V5Zm6 16h6m-3-4v4" />,

  // 复选
  check_box: <path d="M5 5h14v14H5V5Zm4 7 2 2 4-5" />,
  check_box_outline_blank: <path d="M5 5h14v14H5V5Z" />,
  radio_checked: <path d="M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />,
  radio_blank: <path d="M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Z" />,
};

export function DIcon({
  name,
  filled = false,
  size = 18,
  className = "",
}: {
  name: string;
  filled?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={`d-icon ${filled ? "is-filled" : ""} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {icons[name] || icons.info}
    </svg>
  );
}
