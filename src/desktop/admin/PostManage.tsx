import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../shared/DataTable";
import { apiRequest } from "../../shared/api";

interface PostRow {
  id: number;
  code: string;
  name: string;
  sort: number;
  userCount: number;
  status: string;
  statusValue: number;
  remark: string;
}

interface PostForm {
  code: string;
  name: string;
  sort: string;
  status: "1" | "0";
  remark: string;
}

const emptyForm: PostForm = { code: "", name: "", sort: "0", status: "1", remark: "" };

function normalizePost(row: unknown): PostRow {
  const obj = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
  return {
    id: Number(obj.id) || 0,
    code: String(obj.code ?? ""),
    name: String(obj.name ?? ""),
    sort: Number(obj.sort) || 0,
    userCount: Number(obj.userCount) || 0,
    status: String(obj.status ?? "正常"),
    statusValue: Number(obj.statusValue ?? 1),
    remark: String(obj.remark ?? ""),
  };
}

export function PostManage() {
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PostRow | null>(null);
  const [form, setForm] = useState<PostForm>(emptyForm);

  const loadPosts = async () => {
    setLoading(true);
    setError("");
    try {
      const rows = (await apiRequest<unknown[]>("/api/v1/system/posts")).map(normalizePost);
      setPosts(rows);
      console.info(`岗位管理加载成功：岗位${rows.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "岗位数据加载失败";
      console.warn(`岗位管理加载失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPosts();
  }, []);

  const filteredPosts = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return posts.filter((post) => {
      const searchable = [post.code, post.name].join(" ").toLowerCase();
      return (!kw || searchable.includes(kw)) && (!statusFilter || String(post.statusValue) === statusFilter);
    });
  }, [keyword, posts, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (post: PostRow) => {
    setEditing(post);
    setForm({ code: post.code, name: post.name, sort: String(post.sort), status: String(post.statusValue) as "1" | "0", remark: post.remark });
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

  const canSave = form.code.trim() && form.name.trim();

  const savePost = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = normalizePost(await apiRequest<unknown>(editing ? `/api/v1/system/posts/${editing.id}` : "/api/v1/system/posts", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({ code: form.code.trim(), name: form.name.trim(), sort: Number(form.sort) || 0, status: Number(form.status), remark: form.remark.trim() }),
      }));
      setPosts((prev) => editing ? prev.map((item) => item.id === saved.id ? saved : item) : [...prev, saved]);
      console.info(`${editing ? "更新" : "创建"}岗位成功：岗位ID${saved.id}`);
      closeModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存岗位失败";
      console.warn(`保存岗位失败：${msg}`);
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const deletePost = async (post: PostRow) => {
    if (!window.confirm(`确认删除岗位“${post.name}”？`)) return;
    setError("");
    try {
      await apiRequest<void>(`/api/v1/system/posts/${post.id}`, { method: "DELETE" });
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
      console.info(`删除岗位成功：岗位ID${post.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除岗位失败";
      console.warn(`删除岗位失败：${msg}`);
      setError(msg);
    }
  };

  const columns: DataTableColumn<PostRow>[] = [
    { key: "code", title: "岗位编码", width: "190px", render: (r) => <span className="d-tag tone-primary">{r.code}</span> },
    { key: "name", title: "岗位名称", width: "220px", render: (r) => <span className="col-strong">{r.name}</span> },
    { key: "userCount", title: "在岗人数", width: "110px", align: "right", render: (r) => <span className="col-strong">{r.userCount}</span> },
    { key: "sort", title: "排序", width: "70px", align: "right", render: (r) => r.sort },
    { key: "status", title: "状态", width: "90px", render: (r) => <StatusBadge text={r.status} tone={r.statusValue === 1 ? "success" : "muted"} /> },
    { key: "action", title: "操作", width: "120px", align: "center", render: (r) => <div className="d-row-actions"><button className="d-icon-btn" title="编辑" aria-label="编辑" onClick={() => openEdit(r)}><DIcon name="edit" size={14} /></button><button className="d-icon-btn is-danger" title="删除" aria-label="删除" onClick={() => void deletePost(r)}><DIcon name="delete" size={14} /></button></div> },
  ];

  return (
    <>
      <PageHeader title="岗位管理" subtitle="岗位编码与分类，可作为审批节点 assignee_type=post 的来源（对应 sys_post 表）" actions={<><button className="d-btn d-btn--secondary" onClick={() => void loadPosts()} disabled={loading}><DIcon name="refresh" size={14} className={loading ? "d-spin" : undefined} /> 刷新</button><button className="d-btn d-btn--primary" onClick={openCreate}><DIcon name="add" size={14} /> 新增岗位</button></>} />
      {error && !modalOpen && <div className="d-admin-alert">{error}</div>}
      <DataTable<PostRow> columns={columns} rows={filteredPosts} rowKey={(row) => String(row.id)} emptyText={loading ? "正在加载岗位数据" : "暂无岗位"} toolbar={<><div className="d-table-toolbar__filters"><input className="d-table-toolbar__input" placeholder="搜索岗位编码 / 名称" value={keyword} onChange={(event) => setKeyword(event.target.value)} /><select className="d-table-toolbar__select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">全部状态</option><option value="1">正常</option><option value="0">停用</option></select></div><div className="d-table-toolbar__actions" /></>} footer={<><span className="d-table-foot__stats">共 <b>{filteredPosts.length}</b> 条</span><div className="d-pagination" aria-label="分页"><button className="d-pagination__btn" disabled aria-label="上一页"><DIcon name="chevron_left" size={14} /></button><span className="d-pagination__page is-current" aria-current="page">1</span><button className="d-pagination__btn" disabled aria-label="下一页"><DIcon name="chevron_right" size={14} /></button></div></>} />
      {modalOpen && <CrudModal title={editing ? "编辑岗位" : "新增岗位"} saving={saving} error={error} canSave={Boolean(canSave)} onClose={closeModal} onSave={savePost}><FormField label="岗位编码" required value={form.code} onChange={(value) => setForm((prev) => ({ ...prev, code: value }))} /><FormField label="岗位名称" required value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} /><FormField label="排序" type="number" value={form.sort} onChange={(value) => setForm((prev) => ({ ...prev, sort: value }))} /><label className="d-form-field"><span>状态</span><select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as "1" | "0" }))}><option value="1">正常</option><option value="0">停用</option></select></label><FormField label="备注" value={form.remark} onChange={(value) => setForm((prev) => ({ ...prev, remark: value }))} /></CrudModal>}
    </>
  );
}

function CrudModal({ title, children, saving, error, canSave, onClose, onSave }: { title: string; children: ReactNode; saving: boolean; error: string; canSave: boolean; onClose: () => void; onSave: () => void }) {
  return <div className="d-modal-mask" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && onClose()}><div className="d-modal" onClick={(event) => event.stopPropagation()}><div className="d-modal__head"><div className="d-modal__head-main"><h3>{title}</h3><small>维护岗位基础信息</small></div><button className="d-icon-btn" onClick={onClose} aria-label="关闭"><DIcon name="close" size={16} /></button></div><div className="d-modal__body">{error && <div className="d-admin-alert" style={{ gridColumn: "1 / -1", margin: 0 }}>{error}</div>}{children}</div><div className="d-modal__foot"><span className="d-modal__foot-hint">{canSave ? "信息完整，可以保存" : "请先填写必填项"}</span><button className="d-btn d-btn--secondary" onClick={onClose} disabled={saving}>取消</button><button className="d-btn d-btn--primary" disabled={!canSave || saving} onClick={() => void onSave()}>{saving ? <><DIcon name="refresh" size={14} className="d-spin" /> 保存中</> : <><DIcon name="check" size={14} /> 保存</>}</button></div></div></div>;
}

function FormField({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="d-form-field"><span>{label} {required && <i>*</i>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
