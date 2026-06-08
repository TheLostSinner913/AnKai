import type { Draft, Review } from "../../shared/types";

// 评审模块编码，与后端 wf_process_def.biz_type / sys_app_module.app_code 对应
export const REVIEW_APP_CODE = "ENTERPRISE_REVIEW";

export const stepLabels = ["企业信息", "评审人及方案", "报告", "复查整改"];

export const beichenTownOptions = [
  "天穆镇",
  "北仓镇",
  "双街镇",
  "双口镇",
  "青光镇",
  "宜兴埠镇",
  "小淀镇",
  "大张庄镇",
  "西堤头镇",
];

export const reviewerOptions = ["张建设", "林晓月", "周文博"];

export const reviewerTitles: Record<string, string> = {
  张建设: "首席技术顾问",
  林晓月: "合规性审查总监",
  周文博: "项目组内部评审",
};

export const initialReviews: Review[] = [
  {
    id: "REV-20260529-001",
    title: "Q4 营销预算追加申请",
    applicant: "张伟",
    department: "市场部",
    type: "预算追加",
    amount: "128000",
    status: "待我审批",
    currentNode: "总监审批",
    time: "10分钟前",
  },
  {
    id: "REV-20260528-007",
    title: "新员工入职设备申领",
    applicant: "王芳",
    department: "人事部",
    type: "资产申领",
    amount: "18600",
    status: "处理中",
    currentNode: "资产确认",
    time: "2小时前",
  },
  {
    id: "REV-20260527-003",
    title: "华东区供应商准入评审",
    applicant: "陈晨",
    department: "采购部",
    type: "供应商准入",
    amount: "0",
    status: "已通过",
    currentNode: "流程结束",
    time: "昨天",
  },
];

export const initialDraft: Draft = {
  enterpriseName: "上海安凯智运科技有限公司",
  creditCode: "91310000MA1K202605",
  zone: "西堤头镇",
  reason: "用于现有审批系统移动端能力升级，补齐流程追踪、附件上传与多人评审能力。",
  reviewers: ["张建设"],
  auditor: "",
  planFiles: [],
  reportFiles: [],
  recheckFiles: [],
  rectifyFiles: [],
};
