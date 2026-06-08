import { useCallback, useMemo, useState } from "react";
import { BottomNav, TopBar, type NavKey } from "./app/AppChrome";
import { Login } from "./portal/Login";
import { PortalHome } from "./portal/PortalHome";
import { TodoCenter } from "./portal/TodoCenter";
import { MessageCenter } from "./portal/MessageCenter";
import { Profile } from "./portal/Profile";
import { messageItems as initialMessages, todoItems } from "./portal/data";
import { appModules } from "./modules/registry";
import { ReviewModule, type ModuleChrome } from "./modules/enterprise-review/ReviewModule";
import { initialReviews } from "./modules/enterprise-review/data";
import { clearLogin, hasToken } from "./shared/auth";
import type { Draft, MessageItem, Review } from "./shared/types";

type ShellView = "login" | "portal" | "todo" | "messages" | "profile" | "module";

const USER_NAME = "李总监";

export default function App() {
  const [view, setView] = useState<ShellView>(() =>
    window.location.pathname.includes("login") || !hasToken() ? "login" : "portal",
  );
  const [activeAppCode, setActiveAppCode] = useState<string | null>(null);
  const [moduleChrome, setModuleChrome] = useState<ModuleChrome>({ title: "", flowMode: false });

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [messages, setMessages] = useState<MessageItem[]>(initialMessages);

  const todoTotal = todoItems.length;
  const unreadTotal = messages.filter((m) => !m.read).length;
  const processingTotal = reviews.filter((r) => r.status === "处理中").length;

  const activeNav: NavKey = useMemo(() => {
    if (view === "todo") return "todo";
    if (view === "messages") return "messages";
    if (view === "profile") return "profile";
    return "portal"; // portal 与 module 都归属"工作台"
  }, [view]);

  const topTitle = useMemo(() => {
    switch (view) {
      case "login":
        return "登录";
      case "todo":
        return "待办任务";
      case "messages":
        return "消息中心";
      case "profile":
        return "个人中心";
      case "module":
        return moduleChrome.title || "业务应用";
      default:
        return "工作台";
    }
  }, [view, moduleChrome.title]);

  const handleLogin = () => {
    setView("portal");
    window.history.replaceState(null, "", "/");
  };

  const handleLogout = () => {
    clearLogin();
    setView("login");
    window.history.replaceState(null, "", "/login.html");
  };

  const openApp = (code: string) => {
    setActiveAppCode(code);
    setModuleChrome({ title: "", flowMode: false });
    setView("module");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigate = (key: NavKey) => {
    setView(key === "portal" ? "portal" : key);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitReview = useCallback(
    (draft: Draft): Review => {
      const created: Review = {
        id: `REV-${Date.now()}`,
        title: `${draft.enterpriseName}标准化评审`,
        applicant: USER_NAME,
        department: "运营管理部",
        type: draft.zone || "未分区",
        amount: "0",
        status: "处理中",
        currentNode: "终审环节",
        time: "刚刚",
      };
      setReviews((prev) => [created, ...prev]);
      return created;
    },
    [],
  );

  const handleChromeChange = useCallback((chrome: ModuleChrome) => {
    setModuleChrome((prev) =>
      prev.title === chrome.title && prev.flowMode === chrome.flowMode ? prev : chrome,
    );
  }, []);

  const markRead = (id: string) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
  };

  if (view === "login") {
    return (
      <div className="app-shell">
        <main className="page page--login">
          <Login onLogin={handleLogin} />
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <TopBar title={topTitle} unread={unreadTotal} />
      <main className={`page ${view === "module" && moduleChrome.flowMode ? "page--with-actions" : ""}`}>
        {view === "portal" && (
          <PortalHome
            userName={USER_NAME}
            todoTotal={todoTotal}
            unreadTotal={unreadTotal}
            apps={appModules}
            onOpenApp={openApp}
          />
        )}

        {view === "module" && activeAppCode === "ENTERPRISE_REVIEW" && (
          <ReviewModule reviews={reviews} onSubmitReview={submitReview} onChromeChange={handleChromeChange} />
        )}

        {view === "todo" && <TodoCenter items={todoItems} onOpen={() => openApp("ENTERPRISE_REVIEW")} />}

        {view === "messages" && <MessageCenter items={messages} onRead={markRead} />}

        {view === "profile" && <Profile todoTotal={todoTotal} processingTotal={processingTotal} onLogout={handleLogout} />}
      </main>
      <BottomNav active={activeNav} onNavigate={navigate} todoCount={todoTotal} unread={unreadTotal} />
    </div>
  );
}
