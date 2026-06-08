import type { ReactNode } from "react";

// 统一 SVG 图标集（无 emoji，24x24 viewBox，stroke 跟随 currentColor）
const icons: Record<string, ReactNode> = {
  notifications: <path d="M18 16v-5a6 6 0 0 0-12 0v5l-2 2h16l-2-2ZM9 20h6" />,
  lock: <path d="M7 11V8a5 5 0 0 1 10 0v3m-11 0h12v10H6V11Zm6 5v2" />,
  login: <path d="M10 7V5h9v14h-9v-2m-5-5h9m-4-4 4 4-4 4" />,
  play_arrow: <path d="M8 5v14l11-7L8 5Z" />,
  home: <path d="M3 11 12 4l9 7v9h-6v-6H9v6H3v-9Z" />,
  apps: <path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z" />,
  rate_review: <path d="M5 5h14v11H8l-3 3V5Zm5 8 5-5m-4 0h4v4" />,
  assignment_turned_in: <path d="M8 5h8m-7 0a3 3 0 0 1 6 0m-9 3h12v13H6V8Zm3 6 2 2 4-5" />,
  inbox: <path d="M4 13h4l2 3h4l2-3h4M4 13l2.5-8h11L20 13v6H4v-6Z" />,
  mail: <path d="M4 6h16v12H4V6Zm0 1 8 6 8-6" />,
  person: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0H5Z" />,
  arrow_forward: <path d="M5 12h14m-6-6 6 6-6 6" />,
  arrow_back: <path d="M19 12H5m6 6-6-6 6-6" />,
  chevron_right: <path d="m9 6 6 6-6 6" />,
  description: <path d="M7 3h7l3 3v15H7V3Zm7 0v4h4M9 11h6M9 15h6M9 19h3" />,
  cloud_upload: <path d="M16 16 12 12l-4 4m4-4v9M6 17a4 4 0 0 1 .6-7.95A6 6 0 0 1 18 10a4 4 0 0 1 0 8" />,
  attach_file: <path d="M8 12.5 14.5 6a3 3 0 0 1 4.2 4.2l-8 8a5 5 0 0 1-7.1-7.1l8.5-8.5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  priority_high: <path d="M12 5v9m0 5h.01" />,
  task: <path d="M7 4h10v16H7V4Zm3 8 2 2 4-5" />,
  add_circle: <path d="M12 5v14m-7-7h14" />,
  list_alt: <path d="M7 5h10v14H7V5Zm3 4h5m-5 4h5m-5 4h5" />,
  error: <path d="M12 8v5m0 4h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
  sync: <path d="M18 8a7 7 0 0 0-12-2L4 8m2 8a7 7 0 0 0 12 2l2-2M4 8h5m11 8h-5" />,
  check_box: <path d="M5 5h14v14H5V5Zm4 7 2 2 4-5" />,
  check_box_outline_blank: <path d="M5 5h14v14H5V5Z" />,
  shield: <path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z" />,
  verified: <path d="m9 12 2 2 4-4m-3-7 2.4 1.8 3-.2.6 2.9 2.4 1.9-1.4 2.6 1.4 2.6-2.4 1.9-.6 2.9-3-.2L12 21l-2.4-1.8-3 .2-.6-2.9L3.6 14.6 5 12 3.6 9.4l2.4-1.9.6-2.9 3 .2L12 3Z" />,
  bolt: <path d="M13 3 4 14h7l-1 7 9-11h-7l1-7Z" />,
  history: <path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4m5 1v4l3 2" />,
  info: <path d="M12 10v7m0-10h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
  check: <path d="m5 12 4 4L19 6" />,
  more_horiz: <path d="M6 12h.01M12 12h.01M18 12h.01" />,
  building: <path d="M5 21V4h9v17M14 9h5v12M8 8h2m-2 4h2m-2 4h2" />,
};

export function Icon({
  name,
  filled = false,
  size = 24,
}: {
  name: string;
  filled?: boolean;
  size?: number;
}) {
  return (
    <svg
      className={`app-icon ${filled ? "is-filled" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {icons[name] || icons.info}
    </svg>
  );
}
