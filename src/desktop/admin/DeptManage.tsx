import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../shared/DataTable";
import { apiRequest } from "../../shared/api";

interface DeptRow {
  id: number;
  parentId: number;
  name: string;
  code: string;
  leader: string;
  phone: string;
  email: string;
  sort: number;
  status: string;
  statusValue: number;
}

interface DeptForm {
  parentId: string;
  name: string;
  code: string;
  leader: string;
  phone: string;
  email: string;
  sort: string;
  status: "1" | "0";
}

const emptyForm: DeptForm = { parentId: "0", name: "", code: "", leader: "", phone: "", email: "", sort: "0", status: "1" };

function normalizeDept(row: unknown): DeptRow {
  const obj = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
  return {
    id: Number(obj.id) || 0,
    parentId: Number(obj.parentId) || 0,
    name: String(obj.name ?? ""),
    code: String(obj.code ?? ""),
    leader: String(obj.leader ?? ""),
    phone: String(obj.phone ?? ""),
    email: String(obj.email ?? ""),
    sort: Number(obj.sort) || 0,
    status: String(obj.status ?? "正常"),
    statusValue: Number(obj.statusValue ?? 1),
  };
}

export function DeptManage() {
  const [depts, setDepts] = useState<DeptRow[]>([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeptRow | null>(null);
  const [form, setForm] = useState<DeptForm>(emptyForm);

  const loadDepts = async () => {
    setLoading(true);
    setError("");
    try {
      const rows = (await apiRequest<unknown[]>("/api/v1/system/depts")).map(normalizeDept);
      setDepts(rows);
      console.info(`部门管理加载成功：部门${rows.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "部门数据加载失败";
      console.warn(`部门管理加载失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDepts();
  }, []);

  const filteredDepts = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return depts.filter((dept) => {
      const searchable = [dept.name, dept.code, dept.leader, dept.phone].join(" ").toLowerCase();
      return (!kw || searchable.includes(kw)) && (!statusFilter || String(dept.statusValue) === statusFilter);
    });
  }, [depts, keyword, statusFilter]);

  const openCreate = (parentId = "0") => {
    setEditing(null);
    setForm({ ...emptyForm, parentId });
    setError("");
    setModalOpen(true);
  };

  const openEdit = (dept: DeptRow) => {
    setEditing(dept);
    setForm({
      parentId: String(dept.parentId),
      name: dept.name,
      code: dept.code,
      leader: dept.leader,
      phone: dept.phone,
      email: dept.email,
      sort: String(dept.sort),
      status: String(dept.statusValue) as "1" | "0",
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
    setError("");
  };

  const canSave = Boolean(form.name.trim());

  const saveDept = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = normalizeDept(await apiRequest<unknown>(editing ? `/api/v1/system/depts/${editing.id}` : "/api/v1/system/depts", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          parentId: Number(form.parentId) || 0,
          name: form.name.trim(),
          code: form.code.trim(),
          leader: form.leader.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          sort: Number(form.sort) || 0,
          status: Number(form.status),
        }),
      }));
      setDepts((prev) => editing ? prev.map((item) => item.id === saved.id ? saved : item) : [...prev, saved]);
      console.info(`${editing ? "更新" : "创建"}部门成功：部门ID${saved.id}`);
      closeModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存部门失败";
      console.warn(`保存部门失败：${msg}`);
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteDept = async (dept: DeptRow) => {
    if (!window.confirm(`确认删除部门“${dept.name}”？`)) return;
    setError("");
    try {
      await apiRequest<void>(`/api/v1/system/depts/${dept.id}`, { method: "DELETE" });
      setDepts((prev) => prev.filter((item) => item.id !== dept.id));
      console.info(`删除部门成功：部门ID${dept.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除部门失败";
      console.warn(`删除部门失败：${msg}`);
      setError(msg);
    }
  };

  const columns: DataTableColumn<DeptRow>[] = [
    { key: "name", title: "部门名称", render: (r) => <span style={{ paddingLeft: r.parentId === 0 ? 0 : 20 }}>{r.parentId !== 0 && <span style={{ color: "var(--d-text-light)", marginRight: 6 }}>└</span>}<span className="col-strong">{r.name}</span></span> },
    { key: "leader", title: "负责人", width: "140px", render: (r) => r.leader || <span className="col-muted">-</span> },
    { key: "phone", title: "联系电话", width: "170px", render: (r) => <span className="col-muted">{r.phone || "-"}</span> },
    { key: "sort", title: "排序", width: "70px", align: "right", render: (r) => r.sort },
    { key: "status", title: "状态", width: "90px", render: (r) => <StatusBadge text={r.status} tone={r.statusValue === 1 ? "success" : "muted"} /> },
    { key: "action", title: "操作", width: "150px", align: "center", render: (r) => <div className="d-row-actions"><button className="d-icon-btn" title="新增子部门" aria-label="新增子部门" onClick={() => openCreate(String(r.id))}><DIcon name="add" size={14} /></button><button className="d-icon-btn" title="编辑" aria-label="编辑" onClick={() => openEdit(r)}><DIcon name="edit" size={14} /></button><button className="d-icon-btn is-danger" title="删除" aria-label="删除" onClick={() => void deleteDept(r)}><DIcon name="delete" size={14} /></button></div> },
  ];

  return (
    <>
      <PageHeader title="部门管理" subtitle="组织架构维护，支持树状层级（对应 sys_dept 表）" actions={<><button className="d-btn d-btn--secondary" onClick={() => void loadDepts()} disabled={loading}><DIcon name="refresh" size={14} className={loading ? "d-spin" : undefined} /> 刷新</button><button className="d-btn d-btn--primary" onClick={() => openCreate()}><DIcon name="add" size={14} /> 新增部门</button></>} />
      {error && !modalOpen && <div className="d-admin-alert">{error}</div>}
      <DataTable<DeptRow> columns={columns} rows={filteredDepts} rowKey={(row) => String(row.id)} emptyText={loading ? "正在加载部门数据" : "暂无部门"} toolbar={<><div className="d-table-toolbar__filters"><input className="d-table-toolbar__input" placeholder="搜索部门 / 负责人 / 电话" value={keyword} onChange={(event) => setKeyword(event.target.value)} /><select className="d-table-toolbar__select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">全部状态</option><option value="1">正常</option><option value="0">停用</option></select></div><div className="d-table-toolbar__actions" /></>} footer={<><span className="d-table-foot__stats">共 <b>{filteredDepts.length}</b> 条</span><div className="d-pagination" aria-label="分页"><button className="d-pagination__btn" disabled aria-label="上一页"><DIcon name="chevron_left" size={14} /></button><span className="d-pagination__page is-current" aria-current="page">1</span><button className="d-pagination__btn" disabled aria-label="下一页"><DIcon name="chevron_right" size={14} /></button></div></>} />
      {modalOpen && <CrudModal title={editing ? "编辑部门" : "新增部门"} saving={saving} error={error} canSave={canSave} onClose={closeModal} onSave={saveDept}><label className="d-form-field"><span>上级部门</span><select value={form.parentId} onChange={(event) => setForm((prev) => ({ ...prev, parentId: event.target.value }))}><option value="0">顶级部门</option>{depts.filter((dept) => dept.id !== editing?.id).map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}</select></label><FormField label="部门名称" required value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} /><FormField label="部门编码" value={form.code} onChange={(value) => setForm((prev) => ({ ...prev, code: value }))} /><FormField label="负责人" value={form.leader} onChange={(value) => setForm((prev) => ({ ...prev, leader: value }))} /><FormField label="联系电话" value={form.phone} onChange={(value) => setForm((prev) => ({ ...prev, phone: value }))} /><FormField label="邮箱" value={form.email} onChange={(value) => setForm((prev) => ({ ...prev, email: value }))} /><FormField label="排序" type="number" value={form.sort} onChange={(value) => setForm((prev) => ({ ...prev, sort: value }))} /><label className="d-form-field"><span>状态</span><select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as "1" | "0" }))}><option value="1">正常</option><option value="0">停用</option></select></label></CrudModal>}
    </>
  );
}

function CrudModal({ title, children, saving, error, canSave, onClose, onSave }: { title: string; children: ReactNode; saving: boolean; error: string; canSave: boolean; onClose: () => void; onSave: () => void }) {
  return <div className="d-modal-mask" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && onClose()}><div className="d-modal" onClick={(event) => event.stopPropagation()}><div className="d-modal__head"><div className="d-modal__head-main"><h3>{title}</h3><small>维护部门基础信息和层级关系</small></div><button className="d-icon-btn" onClick={onClose} aria-label="关闭"><DIcon name="close" size={16} /></button></div><div className="d-modal__body">{error && <div className="d-admin-alert" style={{ gridColumn: "1 / -1", margin: 0 }}>{error}</div>}{children}</div><div className="d-modal__foot"><span className="d-modal__foot-hint">{canSave ? "信息完整，可以保存" : "请先填写必填项"}</span><button className="d-btn d-btn--secondary" onClick={onClose} disabled={saving}>取消</button><button className="d-btn d-btn--primary" disabled={!canSave || saving} onClick={() => void onSave()}>{saving ? <><DIcon name="refresh" size={14} className="d-spin" /> 保存中</> : <><DIcon name="check" size={14} /> 保存</>}</button></div></div></div>;
}

function FormField({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="d-form-field"><span>{label} {required && <i>*</i>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
