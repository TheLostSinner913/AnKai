// 评审专家管理 - 主入口
// - 三个 tab：专家库 / 专家分类 / 考勤管理
// - 顶部 KPI + 操作；行末「详情」按钮 → 右侧抽屉
// - 拆分为 types.ts / api.ts / AttendanceCalendar.tsx / AttendanceModal.tsx /
//   ExpertDetailDrawer.tsx / AttendanceManageView.tsx 多文件协作

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DataTable, StatusBadge, type DataTableColumn } from "../../shared/DataTable";
import { DIcon } from "../../shared/DesktopIcon";
import { KpiCard } from "../../shared/KpiCard";
import { PageHeader } from "../../shared/PageHeader";
import { AttendanceManageView } from "./AttendanceManageView";
import { ExpertDetailDrawer } from "./ExpertDetailDrawer";
import {
  deleteCategory,
  deleteExpert,
  fetchCategories,
  fetchExperts,
  saveCategory,
  saveExpert,
} from "./api";
import type { CategoryRow, ExpertRow } from "./types";
import { avatarInitials, formatYuan, pickAvatarBg } from "./types";

type Mode = "experts" | "categories" | "attendance";

interface ExpertForm {
  categoryId: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  title: string;
  specialty: string;
  certificateNo: string;
  currentTaskCount: string;
  totalReviewCount: string;
  dailyFee: string;
  status: "1" | "0";
  remark: string;
}

interface CategoryForm {
  name: string;
  code: string;
  sort: string;
  status: "1" | "0";
  remark: string;
}

const emptyExpertForm: ExpertForm = {
  categoryId: "",
  name: "",
  phone: "",
  email: "",
  company: "",
  title: "",
  specialty: "",
  certificateNo: "",
  currentTaskCount: "0",
  totalReviewCount: "0",
  dailyFee: "0",
  status: "1",
  remark: "",
};

const emptyCategoryForm: CategoryForm = { name: "", code: "", sort: "0", status: "1", remark: "" };

export function ReviewExpertManage() {
  const [mode, setMode] = useState<Mode>("experts");
  const [experts, setExperts] = useState<ExpertRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [keyword, setKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [expertModalOpen, setExpertModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingExpert, setEditingExpert] = useState<ExpertRow | null>(null);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);
  const [expertForm, setExpertForm] = useState<ExpertForm>(emptyExpertForm);
  const [categoryForm, setCategoryForm] = useState<CategoryForm>(emptyCategoryForm);
  const [drawerExpert, setDrawerExpert] = useState<ExpertRow | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [expertRows, categoryRows] = await Promise.all([fetchExperts(), fetchCategories()]);
      setExperts(expertRows);
      setCategories(categoryRows);
      console.info(`评审专家管理加载成功：专家${expertRows.length}条，分类${categoryRows.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "评审专家数据加载失败";
      console.warn(`评审专家管理加载失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const activeCategories = useMemo(() => categories.filter((item) => item.statusValue === 1), [categories]);
  const enabledExperts = experts.filter((item) => item.statusValue === 1).length;
  const busyExperts = experts.filter((item) => item.currentTaskCount > 0 && item.statusValue === 1).length;
  const totalTasks = experts.reduce((sum, item) => sum + item.currentTaskCount, 0);
  const totalDailyFee = experts.filter((item) => item.statusValue === 1).reduce((sum, item) => sum + (Number(item.dailyFee) || 0), 0);

  const filteredExperts = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return experts.filter((expert) => {
      const searchable = [expert.name, expert.company, expert.title, expert.specialty, expert.phone, expert.certificateNo].join(" ").toLowerCase();
      return (!kw || searchable.includes(kw))
        && (!categoryFilter || String(expert.categoryId ?? "") === categoryFilter)
        && (!statusFilter || String(expert.statusValue) === statusFilter);
    });
  }, [categoryFilter, experts, keyword, statusFilter]);

  const filteredCategories = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return categories.filter((category) => {
      const searchable = [category.name, category.code, category.remark].join(" ").toLowerCase();
      return (!kw || searchable.includes(kw)) && (!statusFilter || String(category.statusValue) === statusFilter);
    });
  }, [categories, keyword, statusFilter]);

  const openCreateExpert = () => {
    setEditingExpert(null);
    setExpertForm(emptyExpertForm);
    setError("");
    setExpertModalOpen(true);
  };

  const openEditExpert = (expert: ExpertRow) => {
    setEditingExpert(expert);
    setExpertForm({
      categoryId: expert.categoryId ? String(expert.categoryId) : "",
      name: expert.name,
      phone: expert.phone,
      email: expert.email,
      company: expert.company,
      title: expert.title,
      specialty: expert.specialty,
      certificateNo: expert.certificateNo,
      currentTaskCount: String(expert.currentTaskCount),
      totalReviewCount: String(expert.totalReviewCount),
      dailyFee: String(expert.dailyFee ?? 0),
      status: String(expert.statusValue) as "1" | "0",
      remark: expert.remark,
    });
    setError("");
    setExpertModalOpen(true);
  };

  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryForm(emptyCategoryForm);
    setError("");
    setCategoryModalOpen(true);
  };

  const openEditCategory = (category: CategoryRow) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      code: category.code,
      sort: String(category.sort),
      status: String(category.statusValue) as "1" | "0",
      remark: category.remark,
    });
    setError("");
    setCategoryModalOpen(true);
  };

  const closeExpertModal = () => {
    if (saving) return;
    setExpertModalOpen(false);
    setEditingExpert(null);
    setExpertForm(emptyExpertForm);
    setError("");
  };

  const closeCategoryModal = () => {
    if (saving) return;
    setCategoryModalOpen(false);
    setEditingCategory(null);
    setCategoryForm(emptyCategoryForm);
    setError("");
  };

  const handleSaveExpert = async () => {
    if (!expertForm.name.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = await saveExpert(editingExpert ? editingExpert.id : null, {
        categoryId: expertForm.categoryId ? Number(expertForm.categoryId) : null,
        name: expertForm.name.trim(),
        phone: expertForm.phone.trim(),
        email: expertForm.email.trim(),
        company: expertForm.company.trim(),
        title: expertForm.title.trim(),
        specialty: expertForm.specialty.trim(),
        certificateNo: expertForm.certificateNo.trim(),
        currentTaskCount: Number(expertForm.currentTaskCount) || 0,
        totalReviewCount: Number(expertForm.totalReviewCount) || 0,
        dailyFee: Number(expertForm.dailyFee) || 0,
        status: Number(expertForm.status),
        remark: expertForm.remark.trim(),
      });
      setExperts((prev) => editingExpert ? prev.map((item) => item.id === saved.id ? saved : item) : [saved, ...prev]);
      console.info(`${editingExpert ? "更新" : "创建"}评审专家成功：专家ID${saved.id}`);
      closeExpertModal();
      void loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存评审专家失败";
      console.warn(`保存评审专家失败：${msg}`);
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.name.trim() || !categoryForm.code.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = await saveCategory(editingCategory ? editingCategory.id : null, {
        name: categoryForm.name.trim(),
        code: categoryForm.code.trim(),
        sort: Number(categoryForm.sort) || 0,
        status: Number(categoryForm.status),
        remark: categoryForm.remark.trim(),
      });
      setCategories((prev) => editingCategory ? prev.map((item) => item.id === saved.id ? saved : item) : [...prev, saved]);
      console.info(`${editingCategory ? "更新" : "创建"}专家分类成功：分类ID${saved.id}`);
      closeCategoryModal();
      void loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存专家分类失败";
      console.warn(`保存专家分类失败：${msg}`);
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpert = async (expert: ExpertRow) => {
    if (!window.confirm(`确认删除评审专家"${expert.name}"？`)) return;
    setError("");
    try {
      await deleteExpert(expert.id);
      setExperts((prev) => prev.filter((item) => item.id !== expert.id));
      console.info(`删除评审专家成功：专家ID${expert.id}`);
      void loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除评审专家失败";
      console.warn(`删除评审专家失败：${msg}`);
      setError(msg);
    }
  };

  const handleDeleteCategory = async (category: CategoryRow) => {
    if (!window.confirm(`确认删除专家分类"${category.name}"？`)) return;
    setError("");
    try {
      await deleteCategory(category.id);
      setCategories((prev) => prev.filter((item) => item.id !== category.id));
      console.info(`删除专家分类成功：分类ID${category.id}`);
      void loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除专家分类失败";
      console.warn(`删除专家分类失败：${msg}`);
      setError(msg);
    }
  };

  const expertColumns: DataTableColumn<ExpertRow>[] = [
    { key: "name", title: "专家", width: "150px", render: (r) => (
      <div className="d-cell-stack">
        <span
          className="d-avatar__circle"
          style={{ ["--d-avatar-bg" as string]: pickAvatarBg(r.name || String(r.id)) }}
          aria-hidden="true"
        >
          {avatarInitials(r.name)}
        </span>
        <div>
          <strong className="col-strong">{r.name}</strong>
          <div className="col-muted" style={{ fontSize: 11 }}>{r.title || "未填写职称"}</div>
        </div>
      </div>
    ) },
    { key: "category", title: "分类", width: "130px", render: (r) => r.categoryName ? <span className="d-tag tone-primary">{r.categoryName}</span> : <span className="col-muted">未分类</span> },
    { key: "specialty", title: "专业方向", width: "200px", render: (r) => <span className="d-truncate" title={r.specialty || "未填写"}>{r.specialty || <span className="col-muted">未填写</span>}</span> },
    { key: "company", title: "外部单位", width: "170px", render: (r) => <span className="d-truncate" title={r.company || "未填写"}>{r.company || <span className="col-muted">未填写</span>}</span> },
    { key: "contact", title: "联系方式", width: "180px", render: (r) => (
      <div style={{ lineHeight: 1.3 }}>
        <span>{r.phone || <span className="col-muted">未填写电话</span>}</span>
        <div className="col-muted" style={{ fontSize: 11 }}>{r.email || "—"}</div>
      </div>
    ) },
    { key: "dailyFee", title: "每日费用", width: "110px", render: (r) => r.dailyFee > 0 ? (
      <span className="d-fee-cell"><strong>{formatYuan(r.dailyFee)}</strong><small>/ 天</small></span>
    ) : <span className="col-muted">—</span> },
    { key: "load", title: "任务", width: "80px", render: (r) => <span className="col-strong">{r.currentTaskCount} / {r.totalReviewCount}</span> },
    { key: "status", title: "状态", width: "80px", render: (r) => <StatusBadge text={r.status} tone={r.statusValue === 1 ? "success" : "muted"} /> },
    { key: "action", title: "操作", width: "150px", align: "center", render: (r) => (
      <div className="d-row-actions">
        <button className="d-icon-btn" title="详情" aria-label="详情" onClick={() => setDrawerExpert(r)}><DIcon name="visibility" size={14} /></button>
        <button className="d-icon-btn" title="编辑" aria-label="编辑" onClick={() => openEditExpert(r)}><DIcon name="edit" size={14} /></button>
        <button className="d-icon-btn is-danger" title="删除" aria-label="删除" onClick={() => void handleDeleteExpert(r)}><DIcon name="delete" size={14} /></button>
      </div>
    ) },
  ];

  const categoryColumns: DataTableColumn<CategoryRow>[] = [
    { key: "name", title: "分类名称", width: "190px", render: (r) => <span className="col-strong">{r.name}</span> },
    { key: "code", title: "分类编码", width: "190px", render: (r) => <span className="d-tag tone-primary">{r.code}</span> },
    { key: "expertCount", title: "专家数", width: "90px", render: (r) => <span className="col-strong">{r.expertCount}</span> },
    { key: "sort", title: "排序", width: "70px", render: (r) => r.sort },
    { key: "status", title: "状态", width: "80px", render: (r) => <StatusBadge text={r.status} tone={r.statusValue === 1 ? "success" : "muted"} /> },
    { key: "remark", title: "备注", width: "240px", render: (r) => <span className="d-truncate" title={r.remark || "无"}>{r.remark || <span className="col-muted">无</span>}</span> },
    { key: "action", title: "操作", width: "120px", align: "center", render: (r) => (
      <div className="d-row-actions">
        <button className="d-icon-btn" title="编辑" aria-label="编辑" onClick={() => openEditCategory(r)}><DIcon name="edit" size={14} /></button>
        <button className="d-icon-btn is-danger" title="删除" aria-label="删除" disabled={r.expertCount > 0} onClick={() => void handleDeleteCategory(r)}><DIcon name="delete" size={14} /></button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader
        title="评审专家管理"
        subtitle="编外评审专家库 · 分类 · 每日费用 · 考勤管理"
        actions={
          <>
            <button className="d-btn d-btn--secondary" onClick={() => void loadData()} disabled={loading}>
              <DIcon name="refresh" size={14} className={loading ? "d-spin" : undefined} /> 刷新
            </button>
            {mode !== "attendance" && (
              <button className="d-btn d-btn--primary" onClick={mode === "experts" ? openCreateExpert : openCreateCategory}>
                <DIcon name="add" size={14} /> {mode === "experts" ? "新增专家" : "新增分类"}
              </button>
            )}
          </>
        }
      />

      <div className="d-kpi-grid">
        <KpiCard label="专家总数" value={String(experts.length)} icon="person" tone="primary" hint="编外专家库总人数" />
        <KpiCard label="可用专家" value={String(enabledExperts)} icon="verified" tone="success" hint="状态正常，可参与评审" />
        <KpiCard label="进行中任务" value={String(totalTasks)} icon="assignment_turned_in" tone="info" hint={`${busyExperts} 位专家有在审任务`} />
        <KpiCard label="日均费用合计" value={formatYuan(totalDailyFee)} icon="trending_up" tone="warning" hint="可用专家每日费用之和" />
      </div>

      <div className="d-admin-segment" role="tablist" aria-label="评审专家管理视图">
        <button type="button" role="tab" aria-selected={mode === "experts"} className={mode === "experts" ? "is-active" : ""} onClick={() => setMode("experts")}>专家库</button>
        <button type="button" role="tab" aria-selected={mode === "categories"} className={mode === "categories" ? "is-active" : ""} onClick={() => setMode("categories")}>专家分类</button>
        <button type="button" role="tab" aria-selected={mode === "attendance"} className={mode === "attendance" ? "is-active" : ""} onClick={() => setMode("attendance")}>考勤管理</button>
      </div>

      {error && !expertModalOpen && !categoryModalOpen && <div className="d-admin-alert">{error}</div>}

      {mode === "experts" && (
        <DataTable<ExpertRow>
          columns={expertColumns}
          rows={filteredExperts}
          rowKey={(row) => String(row.id)}
          emptyText={loading ? "正在加载评审专家数据" : "暂无评审专家"}
          toolbar={
            <>
              <div className="d-table-toolbar__filters">
                <input className="d-table-toolbar__input" placeholder="搜索姓名 / 单位 / 专业 / 电话 / 证书" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
                <select className="d-table-toolbar__select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option value="">全部分类</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
                <select className="d-table-toolbar__select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="">全部状态</option>
                  <option value="1">正常</option>
                  <option value="0">停用</option>
                </select>
              </div>
              <div className="d-table-toolbar__actions" />
            </>
          }
          footer={<TableFooter count={filteredExperts.length} />}
        />
      )}

      {mode === "categories" && (
        <DataTable<CategoryRow>
          columns={categoryColumns}
          rows={filteredCategories}
          rowKey={(row) => String(row.id)}
          emptyText={loading ? "正在加载专家分类" : "暂无专家分类"}
          toolbar={
            <>
              <div className="d-table-toolbar__filters">
                <input className="d-table-toolbar__input" placeholder="搜索分类名称 / 编码 / 备注" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
                <select className="d-table-toolbar__select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="">全部状态</option>
                  <option value="1">正常</option>
                  <option value="0">停用</option>
                </select>
              </div>
              <div className="d-table-toolbar__actions" />
            </>
          }
          footer={<TableFooter count={filteredCategories.length} />}
        />
      )}

      {mode === "attendance" && (
        <AttendanceManageView experts={experts} onOpenExpert={(expert) => setDrawerExpert(expert)} />
      )}

      {expertModalOpen && (
        <CrudModal
          title={editingExpert ? "编辑评审专家" : "新增评审专家"}
          subtitle="维护编外专家资料，不关联OA部门和岗位"
          saving={saving}
          error={error}
          canSave={Boolean(expertForm.name.trim())}
          onClose={closeExpertModal}
          onSave={handleSaveExpert}
        >
          <FormField label="专家姓名" required value={expertForm.name} onChange={(value) => setExpertForm((prev) => ({ ...prev, name: value }))} />
          <label className="d-form-field">
            <span>专家分类</span>
            <select value={expertForm.categoryId} onChange={(event) => setExpertForm((prev) => ({ ...prev, categoryId: event.target.value }))}>
              <option value="">暂不分类</option>
              {activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <small>分类用于发起评审时快速筛选专家</small>
          </label>
          <FormField label="手机号" type="tel" value={expertForm.phone} onChange={(value) => setExpertForm((prev) => ({ ...prev, phone: value }))} />
          <FormField label="邮箱" type="email" value={expertForm.email} onChange={(value) => setExpertForm((prev) => ({ ...prev, email: value }))} />
          <FormField label="外部单位" value={expertForm.company} onChange={(value) => setExpertForm((prev) => ({ ...prev, company: value }))} />
          <FormField label="职称/资质" value={expertForm.title} onChange={(value) => setExpertForm((prev) => ({ ...prev, title: value }))} />
          <FormField label="专业方向" value={expertForm.specialty} onChange={(value) => setExpertForm((prev) => ({ ...prev, specialty: value }))} />
          <FormField label="证书编号" value={expertForm.certificateNo} onChange={(value) => setExpertForm((prev) => ({ ...prev, certificateNo: value }))} />
          <label className="d-form-field">
            <span>每日费用（¥/天）</span>
            <input
              type="number"
              min={0}
              step={50}
              value={expertForm.dailyFee}
              onChange={(event) => setExpertForm((prev) => ({ ...prev, dailyFee: event.target.value }))}
              placeholder="如 1500"
            />
            <small>用于按出勤工时自动测算月度应付，0 表示不计费</small>
          </label>
          <FormField label="当前任务数" type="number" value={expertForm.currentTaskCount} onChange={(value) => setExpertForm((prev) => ({ ...prev, currentTaskCount: value }))} />
          <FormField label="累计评审次数" type="number" value={expertForm.totalReviewCount} onChange={(value) => setExpertForm((prev) => ({ ...prev, totalReviewCount: value }))} />
          <label className="d-form-field">
            <span>状态</span>
            <select value={expertForm.status} onChange={(event) => setExpertForm((prev) => ({ ...prev, status: event.target.value as "1" | "0" }))}>
              <option value="1">正常</option>
              <option value="0">停用</option>
            </select>
          </label>
          <FormField label="备注" value={expertForm.remark} onChange={(value) => setExpertForm((prev) => ({ ...prev, remark: value }))} />
        </CrudModal>
      )}

      {categoryModalOpen && (
        <CrudModal
          title={editingCategory ? "编辑专家分类" : "新增专家分类"}
          subtitle="按专业方向维护编外专家分类"
          saving={saving}
          error={error}
          canSave={Boolean(categoryForm.name.trim() && categoryForm.code.trim())}
          onClose={closeCategoryModal}
          onSave={handleSaveCategory}
        >
          <FormField label="分类名称" required value={categoryForm.name} onChange={(value) => setCategoryForm((prev) => ({ ...prev, name: value }))} />
          <FormField label="分类编码" required value={categoryForm.code} onChange={(value) => setCategoryForm((prev) => ({ ...prev, code: value }))} />
          <FormField label="排序" type="number" value={categoryForm.sort} onChange={(value) => setCategoryForm((prev) => ({ ...prev, sort: value }))} />
          <label className="d-form-field">
            <span>状态</span>
            <select value={categoryForm.status} onChange={(event) => setCategoryForm((prev) => ({ ...prev, status: event.target.value as "1" | "0" }))}>
              <option value="1">正常</option>
              <option value="0">停用</option>
            </select>
          </label>
          <FormField label="备注" value={categoryForm.remark} onChange={(value) => setCategoryForm((prev) => ({ ...prev, remark: value }))} />
        </CrudModal>
      )}

      <ExpertDetailDrawer
        expert={drawerExpert}
        onClose={() => setDrawerExpert(null)}
        onAttendanceChanged={() => void loadData()}
      />
    </>
  );
}

function TableFooter({ count }: { count: number }) {
  return (
    <>
      <span className="d-table-foot__stats">共 <b>{count}</b> 条</span>
      <div className="d-pagination" aria-label="分页">
        <button className="d-pagination__btn" disabled aria-label="上一页"><DIcon name="chevron_left" size={14} /></button>
        <span className="d-pagination__page is-current" aria-current="page">1</span>
        <button className="d-pagination__btn" disabled aria-label="下一页"><DIcon name="chevron_right" size={14} /></button>
      </div>
    </>
  );
}

function CrudModal({ title, subtitle, children, saving, error, canSave, onClose, onSave }: { title: string; subtitle: string; children: ReactNode; saving: boolean; error: string; canSave: boolean; onClose: () => void; onSave: () => void }) {
  return (
    <div className="d-modal-mask" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="d-modal" onClick={(event) => event.stopPropagation()}>
        <div className="d-modal__head">
          <div className="d-modal__head-main">
            <h3>{title}</h3>
            <small>{subtitle}</small>
          </div>
          <button className="d-icon-btn" onClick={onClose} aria-label="关闭"><DIcon name="close" size={16} /></button>
        </div>
        <div className="d-modal__body">
          {error && <div className="d-admin-alert" style={{ gridColumn: "1 / -1", margin: 0 }}>{error}</div>}
          {children}
        </div>
        <div className="d-modal__foot">
          <span className="d-modal__foot-hint">{canSave ? "信息完整，可以保存" : "请先填写必填项"}</span>
          <button className="d-btn d-btn--secondary" onClick={onClose} disabled={saving}>取消</button>
          <button className="d-btn d-btn--primary" disabled={!canSave || saving} onClick={() => void onSave()}>
            {saving ? <><DIcon name="refresh" size={14} className="d-spin" /> 保存中</> : <><DIcon name="check" size={14} /> 保存</>}
          </button>
        </div>
      </div>
    </div>
  );
}

function FormField({ label, value, onChange, type = "text", required = false, placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return (
    <label className="d-form-field">
      <span>{label} {required && <i>*</i>}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
