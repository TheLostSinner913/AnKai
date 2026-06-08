import { useState } from "react";
import { Icon } from "../shared/Icon";
import { PrimaryButton } from "../shared/ui";
import { login, saveLogin } from "../shared/auth";

function LoginField({
  icon,
  label,
  type = "text",
  value,
  placeholder,
  onChange,
  required = false,
}: {
  icon: string;
  label: string;
  type?: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="field login-field">
      <span>
        {label}
        {required && <i className="required-star">*</i>}
      </span>
      <span className="login-input-wrap">
        <Icon name={icon} size={22} />
        <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      </span>
    </label>
  );
}

export function Login({ onLogin }: { onLogin: () => void }) {
  const [account, setAccount] = useState("admin");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!account.trim() || !password.trim() || loading) return;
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

  return (
    <section className="login-page">
      <section className="login-hero">
        <div className="login-mark">
          <Icon name="shield" size={30} filled />
        </div>
        <span>安凯OA办公系统</span>
        <h1>欢迎登录</h1>
        <p>进入标准化审批与评审工作台</p>
      </section>
      <section className="login-panel">
        <LoginField icon="person" label="账号" value={account} placeholder="请输入账号" onChange={setAccount} required />
        <LoginField
          icon="lock"
          label="密码"
          type="password"
          value={password}
          placeholder="请输入密码"
          onChange={setPassword}
          required
        />
        <label className="login-check">
          <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
          <span>记住登录状态</span>
        </label>
        {error && <p className="login-error">{error}</p>}
        <PrimaryButton onClick={handleLogin} disabled={!account.trim() || !password.trim() || loading}>
          {loading ? "登录中" : "登录"}
          <Icon name="play_arrow" size={18} />
        </PrimaryButton>
      </section>
      <p className="login-footnote">安凯OA办公系统</p>
    </section>
  );
}
