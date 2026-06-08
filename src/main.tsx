import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { shouldUseMobile } from "./deviceRouter";

// 入口运行时分流：根据设备识别加载移动端或桌面端
// 移动端继续沿用原 App + App.css；桌面端走独立 DesktopApp + desktop.css
async function bootstrap() {
  const useMobile = shouldUseMobile();
  console.info(`[main] 启动渲染：${useMobile ? "移动端" : "桌面端"}`);

  if (useMobile) {
    const [{ default: App }] = await Promise.all([
      import("./App"),
      import("./App.css"),
    ]);
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    return;
  }

  const [{ default: DesktopApp }] = await Promise.all([
    import("./desktop/DesktopApp"),
    import("./desktop/desktop.css"),
  ]);
  document.documentElement.classList.add("theme-desktop");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <DesktopApp />
    </StrictMode>,
  );
}

bootstrap().catch((error) => {
  console.error("[main] 入口加载失败", error);
});
