// 平台管理后台 mock 数据（与后端 sys_ 表对应，首版用于骨架页演示）

export interface AdminUser {
  id: number;
  username: string;
  nickname: string;
  dept: string;
  roles: string[];
  phone: string;
  status: "正常" | "停用";
  lastLogin: string;
}

export const adminUsers: AdminUser[] = [
  {
    id: 1,
    username: "admin",
    nickname: "李总监",
    dept: "运营管理部",
    roles: ["系统管理员", "中心管理员"],
    phone: "138 0000 1001",
    status: "正常",
    lastLogin: "2026-05-30 11:48",
  },
  {
    id: 2,
    username: "zhangjs",
    nickname: "张建设",
    dept: "评审部",
    roles: ["评审专家"],
    phone: "139 0000 1002",
    status: "正常",
    lastLogin: "2026-05-29 17:12",
  },
  {
    id: 3,
    username: "linxy",
    nickname: "林晓月",
    dept: "评审部",
    roles: ["评审专家", "审核人"],
    phone: "139 0000 1003",
    status: "正常",
    lastLogin: "2026-05-29 16:30",
  },
  {
    id: 4,
    username: "zhouwb",
    nickname: "周文博",
    dept: "综合部",
    roles: ["评审专家"],
    phone: "139 0000 1004",
    status: "正常",
    lastLogin: "2026-05-28 10:05",
  },
  {
    id: 5,
    username: "wangq",
    nickname: "王琪",
    dept: "综合部",
    roles: ["普通员工"],
    phone: "139 0000 1005",
    status: "停用",
    lastLogin: "2026-04-12 09:20",
  },
];

export interface AdminRole {
  id: number;
  name: string;
  key: string;
  scope: "全部数据" | "本部门及以下" | "本部门" | "仅本人" | "自定义";
  userCount: number;
  status: "正常" | "停用";
}

export const adminRoles: AdminRole[] = [
  { id: 1, name: "系统管理员", key: "admin", scope: "全部数据", userCount: 1, status: "正常" },
  { id: 2, name: "中心管理员", key: "center_manager", scope: "全部数据", userCount: 2, status: "正常" },
  { id: 3, name: "评审专家", key: "reviewer", scope: "仅本人", userCount: 8, status: "正常" },
  { id: 4, name: "审核人", key: "auditor", scope: "本部门", userCount: 3, status: "正常" },
  { id: 5, name: "普通员工", key: "staff", scope: "仅本人", userCount: 16, status: "正常" },
];

export interface AdminMenu {
  id: number;
  parentId: number;
  name: string;
  type: "目录" | "菜单" | "按钮";
  permission?: string;
  path?: string;
  icon?: string;
  sort: number;
  status: "显示" | "隐藏";
}

export const adminMenus: AdminMenu[] = [
  { id: 1, parentId: 0, name: "审批中心", type: "目录", icon: "shield", path: "/apps", sort: 1, status: "显示" },
  { id: 2, parentId: 1, name: "企业评审", type: "菜单", path: "/apps/enterprise-review", sort: 1, status: "显示" },
  { id: 3, parentId: 2, name: "评审列表查询", type: "按钮", permission: "review:review:list", sort: 1, status: "显示" },
  { id: 4, parentId: 2, name: "发起评审", type: "按钮", permission: "review:review:add", sort: 2, status: "显示" },
  { id: 5, parentId: 2, name: "审批通过", type: "按钮", permission: "review:review:approve", sort: 3, status: "显示" },
  { id: 6, parentId: 0, name: "平台管理", type: "目录", icon: "settings", path: "/admin", sort: 9, status: "显示" },
  { id: 7, parentId: 6, name: "用户管理", type: "菜单", path: "/admin/users", sort: 1, status: "显示" },
  { id: 8, parentId: 6, name: "角色管理", type: "菜单", path: "/admin/roles", sort: 2, status: "显示" },
  { id: 9, parentId: 6, name: "菜单配置", type: "菜单", path: "/admin/menus", sort: 3, status: "显示" },
];

export interface AdminDept {
  id: number;
  parentId: number;
  name: string;
  leader?: string;
  phone?: string;
  sort: number;
  status: "正常" | "停用";
}

export const adminDepts: AdminDept[] = [
  { id: 1, parentId: 0, name: "天津安凯安全卫生评价检测中心", leader: "李总监", phone: "022-0000-1000", sort: 1, status: "正常" },
  { id: 2, parentId: 1, name: "运营管理部", leader: "李总监", phone: "022-0000-1001", sort: 1, status: "正常" },
  { id: 3, parentId: 1, name: "评审部", leader: "张建设", phone: "022-0000-1002", sort: 2, status: "正常" },
  { id: 4, parentId: 1, name: "综合部", leader: "周文博", phone: "022-0000-1003", sort: 3, status: "正常" },
];

export interface AdminPost {
  id: number;
  code: string;
  name: string;
  sort: number;
  userCount: number;
  status: "正常" | "停用";
}

export const adminPosts: AdminPost[] = [
  { id: 1, code: "REPORT_AUDIT", name: "报告核验岗", sort: 1, userCount: 2, status: "正常" },
  { id: 2, code: "REVIEW_LEAD", name: "评审负责人", sort: 2, userCount: 1, status: "正常" },
  { id: 3, code: "OPS_MANAGER", name: "运营经理", sort: 3, userCount: 1, status: "正常" },
  { id: 4, code: "EXPERT", name: "专家评审岗", sort: 4, userCount: 6, status: "正常" },
];
