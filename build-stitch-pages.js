const fs = require("fs");

const pages = [
  ["stitch-home.html", "index.html", "home"],
  ["stitch-step1.html", "step1.html", "step1"],
  ["stitch-step2.html", "step2.html", "step2"],
  ["stitch-step3.html", "step3.html", "step3"],
  ["stitch-step4.html", "step4.html", "step4"],
  ["stitch-detail.html", "detail.html", "detail"],
];

function commonScript(page) {
  return `
<script>
(function () {
  const currentPage = ${JSON.stringify(page)};
  const routes = {
    home: 'index.html',
    step1: 'step1.html',
    step2: 'step2.html',
    step3: 'step3.html',
    step4: 'step4.html',
    detail: 'detail.html'
  };

  const defaultDraft = {
    enterpriseName: '上海安凯智运科技有限公司',
    reviewers: ['王建国', '李娜'],
    planFile: '',
    reportFile: '',
    finalFiles: []
  };

  function getText(element) {
    return (element && element.textContent || '').replace(/\\s+/g, ' ').trim();
  }

  function go(pageName) {
    window.location.href = routes[pageName];
  }

  function notice(message) {
    window.alert(message);
  }

  function readDraft() {
    try {
      return Object.assign({}, defaultDraft, JSON.parse(localStorage.getItem('ankai_review_draft') || '{}'));
    } catch (error) {
      console.warn('读取模拟草稿失败', error);
      return Object.assign({}, defaultDraft);
    }
  }

  function writeDraft(nextDraft) {
    localStorage.setItem('ankai_review_draft', JSON.stringify(Object.assign({}, readDraft(), nextDraft, {
      updatedAt: new Date().toLocaleString('zh-CN')
    })));
  }

  function saveFormDraft() {
    const draft = readDraft();
    const inputs = Array.from(document.querySelectorAll('input, textarea, select'));
    inputs.forEach((input, index) => {
      const label = input.closest('label') ? getText(input.closest('label')) : '';
      const key = input.name || input.id || label || ('字段' + index);
      draft[key] = input.value || input.getAttribute('value') || '';
    });
    writeDraft(draft);
  }

  function setButtonLoading(button, text) {
    if (!button) return;
    button.disabled = true;
    button.style.opacity = '0.78';
    button.innerHTML = '<span class="material-symbols-outlined animate-spin">sync</span> ' + text;
  }

  function initStep1() {
    const draft = readDraft();
    const input = document.getElementById('enterprise_name');
    if (input && !input.value) input.value = draft.enterpriseName;
  }

  function initStep2() {
    document.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
      const card = checkbox.closest('.bg-white');
      if (checkbox.checked && card) {
        card.classList.add('border-primary-container', 'bg-surface-container-low');
      }
    });
    document.querySelectorAll('.border-dashed').forEach((area) => {
      area.addEventListener('click', function () {
        writeDraft({ planFile: '评审方案_模拟上传.pdf' });
        if (!area.querySelector('[data-mock-file]')) {
          area.insertAdjacentHTML('beforeend', '<div data-mock-file class="mt-sm w-full rounded-lg bg-surface-container-low border border-outline-variant p-sm flex items-center gap-2"><span class="material-symbols-outlined text-secondary">description</span><span class="font-body-md text-on-surface">评审方案_模拟上传.pdf</span></div>');
        }
      }, { once: true });
    });
  }

  function initStep3() {
    document.querySelectorAll('.upload-dashed').forEach((area) => {
      area.addEventListener('click', function () {
        writeDraft({ reportFile: '评审报告_模拟上传.pdf' });
      });
    });
  }

  function initStep4() {
    const submitBtn = document.getElementById('submitBtn');
    const markReady = function () {
      if (!submitBtn) return;
      const ready = !document.getElementById('file_list_1')?.classList.contains('hidden') &&
        !document.getElementById('file_list_2')?.classList.contains('hidden');
      if (ready) {
        writeDraft({ finalFiles: ['审计报告_模拟上传.pdf', '整改报告_模拟上传.docx'] });
      }
    };
    document.getElementById('upload_1')?.addEventListener('click', markReady);
    document.getElementById('upload_2')?.addEventListener('click', markReady);
  }

  function initDetail() {
    const lastSubmit = localStorage.getItem('ankai_last_submit');
    if (!lastSubmit) return;
    const main = document.querySelector('main');
    if (!main || document.querySelector('[data-submit-note]')) return;
    main.insertAdjacentHTML('afterbegin', '<section data-submit-note class="mx-margin mt-md mb-md bg-surface-container-low border border-primary/20 rounded-xl p-md"><p class="font-label-md text-primary">模拟提交成功</p><p class="font-body-md text-on-surface-variant mt-xs">最近提交时间：' + lastSubmit + '</p></section>');
  }

  function initMockPrototype() {
    if (currentPage === 'step1') initStep1();
    if (currentPage === 'step2') initStep2();
    if (currentPage === 'step3') initStep3();
    if (currentPage === 'step4') initStep4();
    if (currentPage === 'detail') initDetail();
  }

  function handleFlowClick(button) {
    const label = getText(button);
    const inFooter = !!button.closest('footer');

    if (inFooter && label.includes('取消')) {
      go('home');
      return true;
    }

    if (inFooter && label.includes('上一步')) {
      if (currentPage === 'step2') go('step1');
      else if (currentPage === 'step3') go('step2');
      else if (currentPage === 'step4') go('step3');
      return true;
    }

    const isNextButton = inFooter &&
      (currentPage === 'step1' || currentPage === 'step2' || currentPage === 'step3') &&
      (label.includes('下一步') || button.classList.contains('bg-primary-container'));

    if (isNextButton) {
      saveFormDraft();
      if (currentPage === 'step1') {
        const input = document.getElementById('enterprise_name');
        if (input && !input.value.trim()) {
          input.focus();
          notice('请先填写企业名称。');
          return true;
        }
        setButtonLoading(button, '正在校验企业信息');
        setTimeout(() => go('step2'), 450);
      } else if (currentPage === 'step2') {
        setButtonLoading(button, '正在保存评审方案');
        setTimeout(() => go('step3'), 450);
      } else if (currentPage === 'step3') {
        setButtonLoading(button, '正在检查报告材料');
        setTimeout(() => go('step4'), 450);
      }
      return true;
    }

    if (currentPage === 'step4' && button.id === 'submitBtn') {
      if (button.disabled) return true;
      saveFormDraft();
      localStorage.setItem('ankai_last_submit', new Date().toLocaleString('zh-CN'));
      setButtonLoading(button, '正在提交申请');
      setTimeout(() => go('detail'), 650);
      return true;
    }

    return false;
  }

  document.addEventListener('click', function (event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (handleFlowClick(button)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener('click', function (event) {
    const button = event.target.closest('button');
    if (!button) return;
    const label = getText(button);

    if (label.includes('发起新评审')) {
      event.preventDefault();
      writeDraft(defaultDraft);
      go('step1');
      return;
    }
    if (label.includes('查看现有评审') || label.includes('查看全部') || label.includes('评审')) {
      if (currentPage === 'home') {
        event.preventDefault();
        go('detail');
        return;
      }
    }
    if (label.includes('首页')) {
      event.preventDefault();
      go('home');
      return;
    }
    if (label.includes('待办')) {
      event.preventDefault();
      go('detail');
      return;
    }
    if (label.includes('我的')) {
      event.preventDefault();
      notice('个人中心将在后续接入真实账号数据。');
      return;
    }
    if (label.includes('取消')) {
      event.preventDefault();
      go('home');
      return;
    }
    if (label.includes('上一步')) {
      event.preventDefault();
      if (currentPage === 'step2') go('step1');
      else if (currentPage === 'step3') go('step2');
      else if (currentPage === 'step4') go('step3');
      return;
    }
    if (label.includes('下一步')) {
      event.preventDefault();
      saveFormDraft();
      if (currentPage === 'step1') {
        const input = document.getElementById('enterprise_name');
        if (input && !input.value.trim()) {
          input.focus();
          notice('请先填写企业名称。');
          return;
        }
        setButtonLoading(button, '正在校验企业信息');
        setTimeout(() => go('step2'), 450);
      }
      else if (currentPage === 'step2') {
        setButtonLoading(button, '正在保存评审方案');
        setTimeout(() => go('step3'), 450);
      }
      else if (currentPage === 'step3') {
        setButtonLoading(button, '正在检查报告材料');
        setTimeout(() => go('step4'), 450);
      }
      return;
    }
    if (label.includes('提交申请')) {
      event.preventDefault();
      if (button.disabled) return;
      saveFormDraft();
      localStorage.setItem('ankai_last_submit', new Date().toLocaleString('zh-CN'));
      setButtonLoading(button, '正在提交申请');
      setTimeout(() => go('detail'), 650);
      return;
    }
    if (label.includes('确认审核并完结')) {
      event.preventDefault();
      setButtonLoading(button, '正在提交审核');
      setTimeout(() => {
        button.innerHTML = '<span class="material-symbols-outlined">check_circle</span> 审核已提交';
        notice('已完成模拟审核，后续可接入真实审批接口。');
      }, 650);
    }
  });

  initMockPrototype();
})();
</script>`;
}

function mobileFixStyle() {
  return `
<style id="ankai-mobile-fidelity-fix">
  html, body {
    overflow-x: hidden;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  body > header,
  body > main {
    width: 100vw !important;
    max-width: min(430px, 100vw);
    margin-left: auto;
    margin-right: auto;
  }

  main, section, article, div, button {
    min-width: 0;
  }

  .max-w-2xl,
  .max-w-3xl,
  .max-w-screen-md {
    max-width: 100vw !important;
  }

  .w-full {
    max-width: 100vw;
  }

  .tracking-widest {
    letter-spacing: 0 !important;
  }

  .fixed.bottom-0 {
    left: 50%;
    transform: translateX(-50%);
    max-width: 430px;
  }

  nav.fixed.bottom-0.max-w-none {
    left: 0 !important;
    right: 0 !important;
    transform: none !important;
    width: 100vw !important;
    max-width: none !important;
  }

  .ankai-canonical-stepper {
    width: min(calc(100vw - 88px), 320px);
    margin: 0 auto 24px auto;
    padding: 24px 0 0 0;
    overflow: visible;
  }

  .ankai-canonical-stepper .stepper-inner {
    width: 100%;
  }

  .ankai-canonical-stepper span {
    font-size: 11px !important;
    line-height: 14px !important;
    word-break: keep-all;
  }

  .ankai-page-end {
    width: 100%;
    max-width: 430px;
    margin: 24px auto 0 auto;
    padding: 20px 16px calc(176px + env(safe-area-inset-bottom)) 16px;
    color: #737685;
    font: 500 11px/14px Inter, system-ui, sans-serif;
    text-align: center;
  }

  .ankai-page-end::before {
    content: "";
    display: block;
    width: 40px;
    height: 1px;
    margin: 0 auto 10px auto;
    background: rgba(115, 118, 133, 0.35);
  }

  .ankai-flow-actions {
    bottom: calc(80px + env(safe-area-inset-bottom)) !important;
    z-index: 45 !important;
    width: 100vw !important;
    max-width: none !important;
    left: 0 !important;
    right: 0 !important;
    transform: none !important;
  }

  body:has(.ankai-flow-actions) main {
    padding-bottom: calc(176px + env(safe-area-inset-bottom)) !important;
  }
</style>`;
}

function canonicalStepper(activeStep) {
  const labels = ["企业信息", "评审人及方案", "报告", "复查整改"];
  const widthMap = ["12%", "25.33%", "50.67%", "76%"];
  const items = labels.map((label, index) => {
    const step = index + 1;
    const isActiveOrDone = step <= activeStep;
    const circleClass = isActiveOrDone
      ? "bg-primary text-on-primary shadow-md"
      : "bg-surface-container-highest text-on-surface-variant border border-outline-variant";
    const labelClass = isActiveOrDone ? "text-primary" : "text-on-surface-variant";
    const left = ["12%", "37%", "62%", "88%"][index];
    return `
<div class="absolute top-0 z-10 flex flex-col items-center gap-xs w-[72px] -translate-x-1/2" style="left: ${left};">
<div class="w-8 h-8 rounded-full ${circleClass} flex items-center justify-center font-label-md text-label-md">${step}</div>
<span class="font-label-md text-label-md ${labelClass} text-center">${label}</span>
</div>`;
  }).join("");
  return `
<!-- Horizontal Stepper -->
<section class="ankai-canonical-stepper">
<div class="stepper-inner relative h-[64px]">
<div class="absolute top-4 left-[12%] w-[76%] h-[2px] bg-outline-variant z-0 mt-[2px]"></div>
<div class="absolute top-4 left-[12%] h-[2px] step-active-line z-0 mt-[2px]" style="width: ${widthMap[activeStep - 1]};"></div>
${items}
</div>
</section>`;
}

function pageEnd(page) {
  if (page === "home") return "";
  return `<div class="ankai-page-end">已到达页面底部</div>`;
}

function normalizeStepper(html, page) {
  const activeMap = { step1: 1, step2: 2, step3: 3, step4: 4 };
  const activeStep = activeMap[page];
  if (!activeStep) return html;
  const stepper = canonicalStepper(activeStep);

  if (page === "step1") {
    return html.replace(/<!-- Horizontal Stepper -->[\s\S]*?<!-- Form Card Content -->/, `${stepper}\n<!-- Form Card Content -->`);
  }
  if (page === "step2") {
    return html.replace(/<!-- Horizontal Stepper -->[\s\S]*?<!-- Search Section -->/, `${stepper}\n<!-- Search Section -->`);
  }
  if (page === "step3") {
    return html.replace(/<!-- Stepper Component -->[\s\S]*?<!-- Upload Area 2: 评审报告 -->/, `${stepper}\n<!-- Upload Area 2: 评审报告 -->`);
  }
  if (page === "step4") {
    return html.replace(/<!-- Horizontal Stepper -->[\s\S]*?<!-- Form Content -->/, `${stepper}\n<!-- Form Content -->`);
  }
  return html;
}

function iosBottomNav(activePage = "home") {
  const item = (page, icon, label, filled = false) => {
    const active = page === activePage;
    const fill = active || filled ? " style=\"font-variation-settings: 'FILL' 1;\"" : "";
    return `
<button data-bottom-nav="${page}" class="flex flex-col items-center justify-center gap-1 ${active ? "text-primary" : "text-on-surface-variant"} active:scale-95 transition-transform duration-200">
<span class="material-symbols-outlined text-[30px]"${fill}>${icon}</span>
<span class="font-label-md text-label-md">${label}</span>
</button>`;
  };
  return `
<!-- BottomNavBar -->
<nav class="bg-surface text-on-surface border-t border-outline-variant/70 shadow-[0px_-2px_8px_rgba(9,30,66,0.08)] fixed bottom-0 left-0 right-0 w-full max-w-none z-50 grid grid-cols-4 items-center h-20 px-gutter rounded-t-xl">
${item("home", "home", "首页")}
${item("reviews", "rate_review", "评审")}
${item("tasks", "assignment_turned_in", "待办")}
${item("profile", "person", "我的")}
</nav>`;
}

function activeBottomPage(page) {
  if (page === "home") return "home";
  if (page === "detail") return "reviews";
  if (["step1", "step2", "step3", "step4"].includes(page)) return "reviews";
  return "home";
}

function normalizeBottomNav(html, page) {
  const nav = iosBottomNav(activeBottomPage(page));
  html = html.replace(/<!-- BottomNavBar \(Hidden on desktop[\s\S]*?-->/g, "");
  if (/<!-- BottomNavBar -->[\s\S]*?<\/nav>/.test(html)) {
    return html.replace(/<!-- BottomNavBar -->[\s\S]*?<\/nav>/, nav);
  }
  return html.replace("</body>", `${nav}\n</body>`);
}

function normalizeFlowActions(html, page) {
  if (!["step1", "step2", "step3", "step4", "detail"].includes(page)) return html;
  return html.replace(/<footer class="/g, '<footer class="ankai-flow-actions ');
}

function normalizeStep2Layout(html, page) {
  if (page !== "step2") return html;
  return html
    .replace('<main class="max-w-screen-md mx-auto pb-32">', '<main class="w-full max-w-2xl px-margin pt-xl pb-32 flex flex-col gap-xl">')
    .replace('<section class="px-margin py-md">', '<section class="bg-surface-container-lowest rounded-xl p-lg elevation-1 border border-outline-variant/30">')
    .replaceAll('<section class="px-margin mb-lg">', '<section class="bg-surface-container-lowest rounded-xl p-lg elevation-1 border border-outline-variant/30">')
    .replace('<footer class="fixed bottom-0 w-full bg-surface border-t border-outline-variant shadow-lg z-50 p-margin pb-safe">\n<div class="max-w-screen-md mx-auto flex gap-md">', '<footer class="fixed bottom-0 w-full bg-surface border-t border-outline-variant shadow-lg z-50 p-margin pb-safe">\n<div class="w-full max-w-2xl mx-auto flex gap-md">');
}

function normalize(html, page) {
  const titleMap = {
    home: "审批流管理中心",
    step1: "发起评审 - 企业信息",
    step2: "发起评审 - 评审方案",
    step3: "发起评审 - 报告上传",
    step4: "发起评审 - 资料提交",
    detail: "评审详情与流程追踪",
  };
  let output = html
    .replace(/<title>Enterprise Approval Dashboard<\/title>/g, "<title>审批流管理中心</title>")
    .replace(/>Approvals</g, ">审批中心<")
    .replace(/>Home</g, ">首页<")
    .replace(/>Reviews</g, ">评审<")
    .replace(/>Tasks</g, ">待办<")
    .replace(/>Profile</g, ">我的<")
    .replace(/Level 1/g, "一级")
    .replace(/Level 2/g, "二级")
    .replace(/Level 3/g, "三级")
    .replace(/上传告搞/g, "上传材料")
    .replace(/告搞/g, "材料")
    .replace(/src="https:\/\/lh3\.googleusercontent\.com\/aida-public\/AB6AXuAeGYGPJXPQRCERA6CS91GJpIwVcjpSm3DjfGJpalrDTGoKkDkC8_IURIX7umLgyXG-HludCHuCCZWB8qYlBC3HRYZLXPEQykk6e0xlA9AbtuN1ccDtFrxioJE51-H__yJgsvruY6wXPDtkM-CI1gGiZE-0lzSa7_QhwcXFBNei5kq1MLzX8xkOIxCa6Nt9h6Tb2eh4fxEIi7lN2vqfxDh2mxC0h3qj0DJhMxh0cXS0wNty-FqdgRmVyN-bZJ7arTjVdX7l7cGTPvun"/g, 'src="assets/step1-building.jpg"')
    .replace(/mock/gi, "模拟")
    .replace("</head>", `${mobileFixStyle()}\n</head>`)
    .replace("</body>", `${pageEnd(page)}\n${commonScript(page)}\n</body>`);
  output = normalizeStepper(output, page);
  output = normalizeFlowActions(output, page);
  output = normalizeBottomNav(output, page);
  output = normalizeStep2Layout(output, page);
  if (!/<title>[\s\S]*?<\/title>/.test(output)) {
    output = output.replace("<head>", `<head>\n<title>${titleMap[page]}</title>`);
  }
  return output;
}

for (const [src, dest, page] of pages) {
  const html = fs.readFileSync(src, "utf8");
  fs.writeFileSync(dest, normalize(html, page), "utf8");
  console.log(`已生成 ${dest}`);
}
