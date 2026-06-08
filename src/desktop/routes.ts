// 桌面端视图路由表（不引入 React Router，使用受控状态机）
// 每个 view 对应一个页面组件，sideMenu 决定它在侧栏的归属

export type DesktopView =
  // 工作台
  | "portal"
  // 跨业务
  | "todo"
  | "messages"
  | "profile"
  // 评审业务
  | "review_home"
  | "review_list"
  | "review_detail"
  | "review_flow"
  | "review_expert"
  // 平台管理后台
  | "admin_user"
  | "admin_role"
  | "admin_menu"
  | "admin_dept"
  | "admin_post"
  // 数据看板
  | "dashboard";

// 侧栏菜单项
export interface SideMenuItem {
  key: string;
  label: string;
  icon: string;
  view?: DesktopView;       // 单菜单
  children?: SideMenuItem[]; // 多级
}

export interface SideMenuGroup {
  title: string;
  items: SideMenuItem[];
}

// 侧栏菜单分组配置（数据驱动）
export const sideMenu: SideMenuGroup[] = [
  {
    title: "我的工作",
    items: [
      { key: "portal", label: "工作台", icon: "dashboard", view: "portal" },
      { key: "todo", label: "我的待办", icon: "assignment_turned_in", view: "todo" },
      { key: "messages", label: "消息中心", icon: "mail", view: "messages" },
    ],
  },
  {
    title: "业务应用",
    items: [
      { key: "review_home", label: "企业标准化评审", icon: "shield", view: "review_home" },
      { key: "review_expert", label: "评审专家管理", icon: "person", view: "review_expert" },
    ],
  },
  {
    title: "数据中心",
    items: [
      { key: "dashboard", label: "数据看板", icon: "trending_up", view: "dashboard" },
    ],
  },
  {
    title: "平台管理",
    items: [
      { key: "admin_user", label: "用户管理", icon: "person", view: "admin_user" },
      { key: "admin_role", label: "角色权限", icon: "shield_person", view: "admin_role" },
      { key: "admin_menu", label: "菜单配置", icon: "list_alt", view: "admin_menu" },
      { key: "admin_dept", label: "部门管理", icon: "workspace", view: "admin_dept" },
      { key: "admin_post", label: "岗位管理", icon: "briefcase", view: "admin_post" },
    ],
  },
];

// 视图标题（用于面包屑/顶栏）
export const viewMeta: Record<DesktopView, { title: string; group: string; sub?: string }> = {
  portal: { title: "工作台", group: "我的工作", sub: "全局概览与业务应用入口" },
  todo: { title: "我的待办", group: "我的工作", sub: "跨所有业务的统一待办" },
  messages: { title: "消息中心", group: "我的工作", sub: "评审动态、结果通知与系统公告" },
  profile: { title: "个人中心", group: "我的工作", sub: "账户信息、偏好与安全设置" },
  review_home: { title: "企业标准化评审", group: "业务应用", sub: "评审模块首页" },
  review_list: { title: "评审记录", group: "业务应用", sub: "全部评审单的进度与历史" },
  review_detail: { title: "评审详情", group: "业务应用", sub: "评审单完整信息与流程时间线" },
  review_flow: { title: "发起评审", group: "业务应用", sub: "按 4 个步骤完成评审申请提交" },
  review_expert: { title: "评审专家管理", group: "业务应用", sub: "编外评审专家库与专家分类" },
  admin_user: { title: "用户管理", group: "平台管理", sub: "维护系统用户、角色绑定与状态" },
  admin_role: { title: "角色权限", group: "平台管理", sub: "配置角色权限与数据范围" },
  admin_menu: { title: "菜单配置", group: "平台管理", sub: "管理目录 / 菜单 / 按钮三级权限节点" },
  admin_dept: { title: "部门管理", group: "平台管理", sub: "组织架构维护" },
  admin_post: { title: "岗位管理", group: "平台管理", sub: "岗位编码与分类" },
  dashboard: { title: "数据看板", group: "数据中心", sub: "评审统计、节点耗时与人员负载" },
};
