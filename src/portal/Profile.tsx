import { Card, PageHeader, SecondaryButton } from "../shared/ui";

// 个人中心（平台级，业务无关）
export function Profile({
  todoTotal,
  processingTotal,
  onLogout,
}: {
  todoTotal: number;
  processingTotal: number;
  onLogout: () => void;
}) {
  return (
    <>
      <PageHeader title="我的" subtitle="当前登录身份：审批负责人" />
      <Card>
        <h2>李总监</h2>
        <p className="muted">运营管理部｜审批中心</p>
        <div className="kv-list">
          <p>
            <span>今日待审</span>
            <strong>{todoTotal} 项</strong>
          </p>
          <p>
            <span>处理中</span>
            <strong>{processingTotal} 项</strong>
          </p>
        </div>
      </Card>
      <Card>
        <SecondaryButton onClick={onLogout}>退出登录</SecondaryButton>
      </Card>
    </>
  );
}
