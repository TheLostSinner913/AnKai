import { useRef, useState } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { switchTo } from "../../deviceRouter";
import { login, saveLogin } from "../../shared/auth";

// 桌面端登录页：左品牌插画 + 右表单 双栏 OA 风
// 鼠标聚焦感知：根据焦点动态调整两栏占比，强化用户当前意图区域
type FocusSide = "brand" | "form" | null;

export function DesktopLogin({ onLogin }: { onLogin: () => void }) {
  const [account, setAccount] = useState("admin");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // hover 侧（鼠标悬停产生）
  const [hoverSide, setHoverSide] = useState<FocusSide>(null);
  // 表单内任一输入框 focus 锁定（优先级高于 hover，避免鼠标离开就缩回去）
  const [formLocked, setFormLocked] = useState(false);
  // 容器 ref：用于鼠标跟随光斑（直接改 CSS 变量，避免触发 React 重渲染）
  const containerRef = useRef<HTMLDivElement>(null);

  const canSubmit = account.trim().length > 0 && password.trim().length > 0 && !loading;

  // 输入框聚焦时强制锁定到 form，直到 blur
  const effectiveFocus: FocusSide = formLocked ? "form" : hoverSide;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setError("");
    setLoading(true);
    try {
      const result = await login(account.trim(), password);
      saveLogin(result, remember);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  // 鼠标跟随光斑：直接写 CSS 变量，绕开 React 重渲染开销
  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--login-mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--login-my", `${event.clientY - rect.top}px`);
  };

  return (
    <div
      ref={containerRef}
      className="d-login"
      data-focus={effectiveFocus ?? "idle"}
      onMouseMove={handleMouseMove}
    >
      <section
        className="d-login__brand"
        onMouseEnter={() => setHoverSide("brand")}
        onMouseLeave={() => setHoverSide((cur) => (cur === "brand" ? null : cur))}
      >
        <span className="d-login__brand-edge" aria-hidden="true" />
        <div className="d-login__brand-head">
          <span className="d-login__brand-mark">
            <DIcon name="shield" size={20} filled />
          </span>
          安凯OA办公系统
        </div>
        <div className="d-login__brand-body">
          <h2>
            企业标准化评审 <br />
            协作工作台
          </h2>
          <p>
            为天津安凯安全卫生评价检测中心打造的评审审批协作平台，覆盖企业评价、流程审批、留痕追溯与数据看板全场景。
          </p>
          <div className="d-login__features">
            <div>
              <strong>· 通用流程引擎</strong>
              一套引擎承载多业务，零改动扩容
            </div>
            <div>
              <strong>· 全程留痕审计</strong>
              满足评价检测行业合规要求
            </div>
            <div>
              <strong>· 多端协作</strong>
              手机端 / 桌面端无缝切换
            </div>
            <div>
              <strong>· 角色权限</strong>
              RBAC 与数据范围双重控制
            </div>
          </div>
        </div>
        <div className="d-login__brand-foot">
          © 2026 安凯OA办公系统 · 内部协作平台
        </div>
      </section>

      {/* 中央装饰：抽象流程节点轨道，填补两栏间留白，营造科技氛围 */}
      <div className="d-login__decor" aria-hidden="true">
        <div className="d-login__decor-ring d-login__decor-ring--outer" />
        <div className="d-login__decor-ring d-login__decor-ring--mid" />
        <div className="d-login__decor-ring d-login__decor-ring--inner" />
        <div className="d-login__decor-core" />
        <div className="d-login__decor-node d-login__decor-node--n1" />
        <div className="d-login__decor-node d-login__decor-node--n2" />
        <div className="d-login__decor-node d-login__decor-node--n3" />
        <div className="d-login__decor-node d-login__decor-node--n4" />
      </div>

      <section
        className="d-login__form"
        onMouseEnter={() => setHoverSide("form")}
        onMouseLeave={() => setHoverSide((cur) => (cur === "form" ? null : cur))}
      >
        <div className="d-login__form-inner">
          <h1>账号登录</h1>
          <p>欢迎使用，请输入账号信息进入工作台</p>

          <div className="d-field">
            <label>
              账号<span className="req">*</span>
            </label>
            <input
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              placeholder="请输入账号"
              autoComplete="username"
              onFocus={() => setFormLocked(true)}
              onBlur={() => setFormLocked(false)}
            />
          </div>

          <div className="d-field">
            <label>
              密码<span className="req">*</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
              onFocus={() => setFormLocked(true)}
              onBlur={() => setFormLocked(false)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleSubmit();
              }}
            />
          </div>

          <div className="d-login__form-row">
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              记住登录状态
            </label>
            <a href="#" onClick={(event) => event.preventDefault()}>
              忘记密码？
            </a>
          </div>

          {error && <p className="d-login__error">{error}</p>}

          <button className="d-btn d-btn--primary d-btn--lg" disabled={!canSubmit} onClick={() => void handleSubmit()}>
            <DIcon name="login" size={16} /> {loading ? "登录中" : "登录"}
          </button>

          <button
            className="d-btn d-btn--ghost"
            style={{ marginTop: 16, width: "100%", justifyContent: "center" }}
            onClick={() => switchTo("mobile")}
          >
            <DIcon name="smartphone" size={14} /> 切换到手机版
          </button>
        </div>
      </section>
    </div>
  );
}
