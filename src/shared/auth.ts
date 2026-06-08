const TOKEN_KEY = "ankai-auth-token";
const USER_KEY = "ankai-auth-user";

export interface AuthUser {
  id: number;
  username: string;
  nickname: string;
  deptId?: number | null;
  deptName: string;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
  roles: string[];
  permissions: string[];
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function hasToken() {
  return Boolean(getToken());
}

export function saveLogin(result: LoginResult, remember: boolean) {
  const storage = remember ? localStorage : sessionStorage;
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(USER_KEY);
  storage.setItem(TOKEN_KEY, result.token);
  storage.setItem(USER_KEY, JSON.stringify(result.user));
}

export function clearLogin() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export async function login(username: string, password: string): Promise<LoginResult> {
  const response = await fetch("/api/v1/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.code !== 200) {
    throw new Error(payload?.msg || "登录失败，请稍后重试");
  }
  return payload.data as LoginResult;
}
