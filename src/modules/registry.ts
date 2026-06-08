import type { AppModule } from "../shared/types";
import { REVIEW_APP_CODE } from "./enterprise-review/data";

export const REVIEW_EXPERT_APP_CODE = "REVIEW_EXPERT_MANAGE";

// 业务模块注册表（前端侧），后端就绪后由 GET /portal/apps 替换。
// 新增业务 = 在此追加一条注册 + 在 modules/ 下新增自包含目录，外壳与门户零改动。
export const appModules: AppModule[] = [
  {
    code: REVIEW_APP_CODE,
    name: "企业标准化评审",
    subtitle: "安全卫生评价评审全流程",
    icon: "shield",
    themeColor: "#0052cc",
    todoCount: 1,
    enabled: true,
    sort: 1,
  },
];

export const desktopAppModules: AppModule[] = [
  ...appModules,
  {
    code: REVIEW_EXPERT_APP_CODE,
    name: "评审专家管理",
    subtitle: "专家库、分类、考勤与费用",
    icon: "person",
    themeColor: "#0f766e",
    todoCount: 0,
    enabled: true,
    sort: 2,
  },
];
