import { useEffect, useMemo, useState } from "react";
import { Icon } from "../../shared/Icon";
import type { Draft, Review } from "../../shared/types";
import { initialDraft } from "./data";
import { ReviewHome } from "./ReviewHome";
import { FlowActions, FlowStep, Stepper } from "./ReviewFlow";
import { ReviewDetail, ReviewList } from "./ReviewViews";

type ReviewView = "home" | "flow" | "list" | "detail";

export interface ModuleChrome {
  title: string;
  flowMode: boolean; // 是否处于带底部操作栏的流程态（外壳据此追加页面底部留白）
}

// 评审模块：自包含管理 首页/发起流程/列表/详情 等内部视图。
// 通过 onChromeChange 向外壳上报顶栏标题与流程态；底部流程操作栏由模块自身渲染（fixed 定位）。
export function ReviewModule({
  reviews,
  onSubmitReview,
  onChromeChange,
}: {
  reviews: Review[];
  onSubmitReview: (draft: Draft) => Review;
  onChromeChange: (chrome: ModuleChrome) => void;
}) {
  const [view, setView] = useState<ReviewView>("home");
  const [step, setStep] = useState(1);
  const [stepDirection, setStepDirection] = useState<"forward" | "backward">("forward");
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [activeReview, setActiveReview] = useState<Review | null>(null);

  const canProceedFlow = useMemo(() => {
    if (step === 1) return draft.enterpriseName.trim().length > 0;
    if (step === 2) return draft.reviewers.length > 0 && draft.planFiles.length > 0;
    if (step === 3) return draft.reportFiles.length > 0;
    return draft.auditor.trim().length > 0 && draft.recheckFiles.length > 0 && draft.rectifyFiles.length > 0;
  }, [draft, step]);

  const topTitle = useMemo(() => {
    if (view === "flow") return `Step${step}.`;
    if (view === "detail") return "评审详情";
    if (view === "list") return "评审记录";
    return "企业标准化评审";
  }, [view, step]);

  useEffect(() => {
    onChromeChange({ title: topTitle, flowMode: view === "flow" });
  }, [topTitle, view, onChromeChange]);

  const startFlow = () => {
    setDraft(initialDraft);
    setStep(1);
    setStepDirection("forward");
    setView("flow");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openDetail = (review: Review) => {
    setActiveReview(review);
    setView("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFlowNext = () => {
    if (!canProceedFlow) return;
    if (step < 4) {
      setStepDirection("forward");
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const created = onSubmitReview(draft);
      setActiveReview(created);
      setView("detail");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleFlowBack = () => {
    if (step === 1) {
      setView("home");
    } else {
      setStepDirection("backward");
      setStep(step - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const detailReview = activeReview ?? reviews[0];

  return (
    <>
      {view !== "home" && (
        <button className="module-back" onClick={() => (view === "flow" ? handleFlowBack() : setView("home"))}>
          <Icon name="arrow_back" size={18} />
          返回评审首页
        </button>
      )}

      {view === "home" && (
        <ReviewHome reviews={reviews} onStart={startFlow} onList={() => setView("list")} onDetail={openDetail} />
      )}

      {view === "flow" && (
        <>
          <Stepper activeStep={step} />
          <div className={`flow-step-shell flow-step-shell--${stepDirection}`} key={step}>
            <FlowStep step={step} draft={draft} setDraft={setDraft} />
          </div>
          <FlowActions step={step} onBack={handleFlowBack} onNext={handleFlowNext} canProceed={canProceedFlow} />
        </>
      )}

      {view === "list" && <ReviewList reviews={reviews} onDetail={openDetail} />}

      {view === "detail" && detailReview && <ReviewDetail review={detailReview} />}
    </>
  );
}
