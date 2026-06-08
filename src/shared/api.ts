import { clearLogin, getToken } from "./auth";

interface ApiPayload<T> {
  code: number;
  msg: string;
  data: T;
  timestamp: number;
}

export async function apiRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(url, {
    ...init,
    headers,
  });
  const payload = (await response.json().catch(() => null)) as ApiPayload<T> | null;
  if (payload?.code === 401) {
    clearLogin();
  }
  if (!response.ok || payload?.code !== 200) {
    throw new Error(payload?.msg || "请求失败，请稍后重试");
  }
  return payload.data;
}
