// 平台级通用类型定义

// 平台路由视图（业务无关的外壳级视图）
export type ShellView = "login" | "portal" | "todo" | "messages" | "profile" | "module";

// 评审业务状态（后续可按业务拆分到各模块）
export type ReviewStatus = "待我审批" | "处理中" | "已通过";

export interface Review {
  id: string;
  numericId?: number;
  title: string;
  enterpriseName?: string;
  applicant: string;
  department: string;
  type: string;
  zone?: string;
  amount: string;
  status: ReviewStatus;
  statusValue?: string;
  currentNode: string;
  time: string;
  reason?: string;
  reviewers?: string[];
  attachments?: ReviewAttachment[];
}

export interface ReviewAttachment {
  id: number;
  name: string;
  url: string;
  materialType: string;
  stepNo: number;
}

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  file?: File;
}

export interface Draft {
  enterpriseName: string;
  creditCode: string;
  zone: string;
  reason: string;
  reviewers: string[];
  auditor: string;
  planFiles: UploadedFile[];
  reportFiles: UploadedFile[];
  recheckFiles: UploadedFile[];
  rectifyFiles: UploadedFile[];
}

// 业务应用模块（工作台门户宫格的数据模型，对应后端 sys_app_module）
export interface AppModule {
  code: string;            // 业务编码，对应 wf_process_def.biz_type
  name: string;            // 业务名称
  subtitle: string;        // 副标题
  icon: string;            // 图标键
  themeColor: string;      // 主题色
  todoCount: number;       // 我的待办角标数
  enabled: boolean;        // 是否启用（停用则置灰）
  sort: number;            // 排序
}

// 全局待办项（跨业务，对应后端 wf_task）
export interface TodoItem {
  id: string;
  appCode: string;
  appName: string;
  title: string;
  nodeName: string;
  applicant: string;
  time: string;
}

// 站内消息（对应后端 sys_notice）
export interface MessageItem {
  id: string;
  type: "todo" | "result" | "notice";
  title: string;
  content: string;
  time: string;
  read: boolean;
}
