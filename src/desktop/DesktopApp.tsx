import { useCallback, useEffect, useState } from "react";
import { DesktopShell } from "./shell/DesktopShell";
import { DesktopLogin } from "./portal/DesktopLogin";
import { DesktopHome } from "./portal/DesktopHome";
import { DesktopTodo } from "./portal/DesktopTodo";
import { DesktopMessages } from "./portal/DesktopMessages";
import { DesktopProfile } from "./portal/DesktopProfile";
import { ReviewHomeDesktop } from "./modules/enterprise-review/ReviewHomeDesktop";
import { ReviewListDesktop } from "./modules/enterprise-review/ReviewListDesktop";
import { ReviewDetailDesktop } from "./modules/enterprise-review/ReviewDetailDesktop";
import { ReviewFlowDesktop } from "./modules/enterprise-review/ReviewFlowDesktop";
import { ReviewExpertManage } from "./modules/review-expert/ReviewExpertManage";
import { UserManage } from "./admin/UserManage";
import { RoleManage } from "./admin/RoleManage";
import { MenuManage } from "./admin/MenuManage";
import { DeptManage } from "./admin/DeptManage";
import { PostManage } from "./admin/PostManage";
import { Dashboard } from "./dashboard/Dashboard";
import { type DesktopView } from "./routes";
import { messageItems as initialMessages, todoItems } from "../portal/data";
import { initialReviews } from "../modules/enterprise-review/data";
import { createEnterpriseReview, fetchEnterpriseReviews } from "../modules/enterprise-review/api";
import { desktopAppModules, REVIEW_EXPERT_APP_CODE } from "../modules/registry";
import { clearLogin, hasToken } from "../shared/auth";
import type { Draft, MessageItem, Review } from "../shared/types";

const USER_NAME = "李总监";
const USER_DEPT = "运营管理部";

// 桌面端根组件：管理登录态 + view 状态机 + 共享业务数据
export default function DesktopApp() {
  const [logged, setLogged] = useState<boolean>(() => hasToken() && !window.location.pathname.includes("login"));
  const [view, setView] = useState<DesktopView>("portal");
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [messages, setMessages] = useState<MessageItem[]>(initialMessages);
  const [activeReview, setActiveReview] = useState<Review | null>(null);

  const todoCount = todoItems.length;
  const unreadCount = messages.filter((m) => !m.read).length;
  const processingTotal = reviews.filter((r) => r.status === "处理中").length;
  const approvedTotal = reviews.filter((r) => r.status === "已通过").length;

  const navigate = useCallback((next: DesktopView) => {
    console.info("[DesktopApp] navigate ->", next);
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleLogin = () => {
    console.info("[DesktopApp] 登录成功");
    setLogged(true);
    window.history.replaceState(null, "", "/");
  };

  const handleLogout = () => {
    console.info("[DesktopApp] 退出登录");
    clearLogin();
    setLogged(false);
    setView("portal");
    window.history.replaceState(null, "", "/login.html");
  };

  useEffect(() => {
    if (!logged) {
      window.history.replaceState(null, "", "/login.html");
    }
  }, [logged]);

  useEffect(() => {
    if (!logged) return;
    fetchEnterpriseReviews()
      .then((rows) => {
        setReviews(rows);
        console.info(`企业标准化评审列表加载成功：共${rows.length}条`);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "企业标准化评审列表加载失败";
        console.warn(`企业标准化评审列表加载失败：${msg}`);
        setReviews(initialReviews);
      });
  }, [logged]);

  const openReviewDetail = (review: Review) => {
    setActiveReview(review);
    navigate("review_detail");
  };

  const openApp = (code: string) => {
    if (code === "ENTERPRISE_REVIEW") {
      navigate("review_home");
    } else if (code === REVIEW_EXPERT_APP_CODE) {
      navigate("review_expert");
    } else {
      console.warn("[DesktopApp] 未知应用编码", code);
    }
  };

  const submitReview = async (draft: Draft) => {
    const created = await createEnterpriseReview(draft);
    setReviews((prev) => [created, ...prev]);
    setActiveReview(created);
    navigate("review_detail");
  };

  const markRead = (id: string) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
  };

  if (!logged) {
    return <DesktopLogin onLogin={handleLogin} />;
  }

  return (
    <DesktopShell
      view={view}
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed((v) => !v)}
      onNavigate={navigate}
      todoCount={todoCount}
      unreadCount={unreadCount}
      userName={USER_NAME}
      userDept={USER_DEPT}
      onLogout={handleLogout}
    >
      {view === "portal" && (
        <DesktopHome
          userName={USER_NAME}
          userDept={USER_DEPT}
          todoTotal={todoCount}
          unreadTotal={unreadCount}
          processingTotal={processingTotal}
          approvedTotal={approvedTotal}
          apps={desktopAppModules}
          recentReviews={reviews.slice(0, 5)}
          onOpenApp={openApp}
          onOpenTodo={() => navigate("todo")}
          onOpenMessages={() => navigate("messages")}
          onOpenReviewDetail={openReviewDetail}
          onOpenReviewList={() => navigate("review_list")}
        />
      )}

      {view === "todo" && (
        <DesktopTodo
          items={todoItems}
          onOpen={() => navigate("review_list")}
        />
      )}

      {view === "messages" && <DesktopMessages items={messages} onRead={markRead} />}

      {view === "profile" && (
        <DesktopProfile
          userName={USER_NAME}
          userDept={USER_DEPT}
          todoTotal={todoCount}
          processingTotal={processingTotal}
          onLogout={handleLogout}
        />
      )}

      {view === "review_home" && (
        <ReviewHomeDesktop
          reviews={reviews}
          onStart={() => navigate("review_flow")}
          onList={() => navigate("review_list")}
          onDetail={openReviewDetail}
        />
      )}

      {view === "review_list" && (
        <ReviewListDesktop
          reviews={reviews}
          onDetail={openReviewDetail}
          onStart={() => navigate("review_flow")}
        />
      )}

      {view === "review_detail" && activeReview && (
        <ReviewDetailDesktop review={activeReview} onBack={() => navigate("review_list")} />
      )}

      {view === "review_flow" && (
        <ReviewFlowDesktop onSubmit={submitReview} onCancel={() => navigate("review_home")} />
      )}

      {view === "review_expert" && <ReviewExpertManage />}

      {view === "admin_user" && <UserManage />}
      {view === "admin_role" && <RoleManage />}
      {view === "admin_menu" && <MenuManage />}
      {view === "admin_dept" && <DeptManage />}
      {view === "admin_post" && <PostManage />}
      {view === "dashboard" && <Dashboard />}
    </DesktopShell>
  );
}
