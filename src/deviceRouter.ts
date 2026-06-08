// 设备识别工具：判断当前应访问移动端还是桌面端
// 优先级：当前会话手动偏好(sessionStorage) > 明确桌面 UA > 明确移动 UA > 屏幕宽度兜底
// 日志关键词：[deviceRouter]，便于浏览器控制台过滤

const SESSION_KEY = "ankai-device-pref-session";
const LEGACY_STORAGE_KEY = "ankai-device-pref";

export type DevicePref = "mobile" | "desktop";

// 移动端 UA 特征关键词（覆盖主流移动设备与国内浏览器）
const MOBILE_UA_REGEX = /Android|iPhone|iPod|iPad|Windows Phone|HarmonyOS|Mobile|MicroMessenger|MiuiBrowser|HuaweiBrowser|VivoBrowser|OppoBrowser/i;

// 桌面端 UA 特征关键词。桌面浏览器即使窗口较窄，也应优先进入桌面端。
const DESKTOP_UA_REGEX = /Windows NT|Macintosh|X11|Linux x86_64|CrOS/i;

// 清理旧版持久偏好，避免以前点过"手机版"后每次默认进入手机端
function clearLegacyStoredPref(): void {
  try {
    if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      console.info("[deviceRouter] 已清理旧版长期设备偏好");
    }
  } catch (error) {
    console.warn("[deviceRouter] localStorage 不可用，跳过旧偏好清理", error);
  }
}

// 读取当前会话手动设置的设备偏好
export function getStoredPref(): DevicePref | null {
  try {
    const v = sessionStorage.getItem(SESSION_KEY);
    if (v === "mobile" || v === "desktop") return v;
    return null;
  } catch (error) {
    console.warn("[deviceRouter] sessionStorage 不可用，忽略会话偏好读取", error);
    return null;
  }
}

// 写入当前会话设备偏好（顶栏切换按钮触发）。关闭浏览器或新会话会恢复自动识别。
export function setStoredPref(pref: DevicePref): void {
  try {
    sessionStorage.setItem(SESSION_KEY, pref);
    console.info("[deviceRouter] 已保存当前会话设备偏好:", pref);
  } catch (error) {
    console.warn("[deviceRouter] sessionStorage 不可用，会话偏好未保存", error);
  }
}

// 清除偏好（用于"恢复自动检测"）
export function clearStoredPref(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    console.info("[deviceRouter] 已清除设备偏好，恢复自动检测");
  } catch (error) {
    console.warn("[deviceRouter] sessionStorage 不可用", error);
  }
}

// 判断当前 UA 是否为移动设备
export function detectMobileByUA(ua: string = navigator.userAgent): boolean {
  return MOBILE_UA_REGEX.test(ua);
}

// 判断当前 UA 是否为桌面设备
export function detectDesktopByUA(ua: string = navigator.userAgent): boolean {
  return DESKTOP_UA_REGEX.test(ua);
}

// 综合判定：是否使用移动端
export function shouldUseMobile(): boolean {
  clearLegacyStoredPref();
  const pref = getStoredPref();
  if (pref) {
    console.info("[deviceRouter] 命中用户偏好:", pref);
    return pref === "mobile";
  }
  const isDesktopUA = detectDesktopByUA();
  const isMobileUA = detectMobileByUA();
  const isNarrow = window.innerWidth < 768;
  const useMobile = isDesktopUA ? false : isMobileUA || isNarrow;
  console.info(
    `[deviceRouter] 自动识别 -> UA桌面端=${isDesktopUA}, UA移动端=${isMobileUA}, 窄屏=${isNarrow}, 选择=${useMobile ? "mobile" : "desktop"}`,
  );
  return useMobile;
}

// 切换到对端，并刷新页面（前端运行时分流，必须 reload 以加载对应入口模块）
export function switchTo(target: DevicePref): void {
  setStoredPref(target);
  console.info(`[deviceRouter] 切换到 ${target}，即将刷新页面`);
  window.location.reload();
}
