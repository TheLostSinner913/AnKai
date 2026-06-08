import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";

// 桌面端个人中心：账户信息 + 偏好 + 安全
export function DesktopProfile({
  userName,
  userDept,
  todoTotal,
  processingTotal,
  onLogout,
}: {
  userName: string;
  userDept: string;
  todoTotal: number;
  processingTotal: number;
  onLogout: () => void;
}) {
  return (
    <>
      <PageHeader title="个人中心" subtitle="账户信息、偏好与安全设置" />

      <div className="d-two-col">
        <section className="d-card">
          <div className="d-card__head">
            <h3>基本信息</h3>
            <button className="d-btn d-btn--secondary">
              <DIcon name="edit" size={14} /> 编辑
            </button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 20 }}>
            <span
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background: "var(--d-primary)",
                color: "#fff",
                fontSize: 22,
                fontWeight: 600,
                display: "grid",
                placeItems: "center",
              }}
            >
              {userName.slice(-2)}
            </span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{userName}</div>
              <div className="col-muted" style={{ marginTop: 4 }}>{userDept}｜审批负责人</div>
            </div>
          </div>

          <div className="d-desc-list">
            <div>
              <label>登录账号</label>
              <strong>li.zongjian</strong>
            </div>
            <div>
              <label>所属部门</label>
              <strong>{userDept}</strong>
            </div>
            <div>
              <label>主要角色</label>
              <strong>中心管理员 / 审核人</strong>
            </div>
            <div>
              <label>邮箱</label>
              <strong>li.zongjian@ankai.cn</strong>
            </div>
            <div>
              <label>手机号</label>
              <strong>138 0000 ****</strong>
            </div>
            <div>
              <label>最后登录</label>
              <strong>2026-05-30 11:48</strong>
            </div>
          </div>
        </section>

        <section className="d-card">
          <div className="d-card__head">
            <h3>工作概览</h3>
          </div>
          <div className="d-desc-list">
            <div>
              <label>今日待审</label>
              <strong>{todoTotal} 项</strong>
            </div>
            <div>
              <label>处理中</label>
              <strong>{processingTotal} 项</strong>
            </div>
          </div>

          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 8 }}>
            <button className="d-btn d-btn--secondary" style={{ justifyContent: "flex-start" }}>
              <DIcon name="lock" size={14} /> 修改密码
            </button>
            <button className="d-btn d-btn--secondary" style={{ justifyContent: "flex-start" }}>
              <DIcon name="settings" size={14} /> 偏好设置
            </button>
            <button className="d-btn d-btn--danger" style={{ justifyContent: "flex-start" }} onClick={onLogout}>
              <DIcon name="logout" size={14} /> 退出登录
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
