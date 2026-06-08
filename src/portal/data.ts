import type { MessageItem, TodoItem } from "../shared/types";

export const todoItems: TodoItem[] = [
  {
    id: "T-001",
    appCode: "ENTERPRISE_REVIEW",
    appName: "企业标准化评审",
    title: "Q4 营销预算追加申请",
    nodeName: "专家评审",
    applicant: "张伟",
    time: "10分钟前",
  },
  {
    id: "T-002",
    appCode: "ENTERPRISE_REVIEW",
    appName: "企业标准化评审",
    title: "新员工入职设备申领",
    nodeName: "报告核验",
    applicant: "王芳",
    time: "2小时前",
  },
];

export const messageItems: MessageItem[] = [
  {
    id: "M-001",
    type: "todo",
    title: "您有新的评审待办",
    content: "「Q4 营销预算追加申请」已进入专家评审节点，等待您处理。",
    time: "10分钟前",
    read: false,
  },
  {
    id: "M-002",
    type: "result",
    title: "评审已通过",
    content: "「华东区供应商准入评审」已完成全部审核并通过。",
    time: "昨天",
    read: false,
  },
  {
    id: "M-003",
    type: "notice",
    title: "系统公告",
    content: "评审平台移动端已上线流程追踪与附件上传能力。",
    time: "3天前",
    read: true,
  },
];
