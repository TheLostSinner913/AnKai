import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../shared/DataTable";
import { apiRequest } from "../../shared/api";

interface MenuRow {
  id: number;
  parentId: number;
  name: string;
  type: string;
  typeCode: string;
  path: string;
  component: string;
  permission: string;
  icon: string;
  sort: number;
  visible: string;
  visibleValue: number;
  status: string;
  statusValue: number;
  remark: string;
}

interface MenuForm {
  parentId: string;
  name: string;
  type: string;
  path: string;
  component: string;
  permission: string;
  icon: string;
  sort: string;
  visible: "1" | "0";
  status: "1" | "0";
  remark: string;
}

const emptyForm: MenuForm = { parentId: "0", name: "", type: "C", path: "", component: "", permission: "", icon: "", sort: "0", visible: "1", status: "1", remark: "" };

function normalizeMenu(row: unknown): MenuRow {
  const obj = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
  return {
    id: Number(obj.id) || 0,
    parentId: Number(obj.parentId) || 0,
    name: String(obj.name ?? ""),
    type: String(obj.type ?? "菜单"),
    typeCode: String(obj.typeCode ?? "C"),
    path: String(obj.path ?? ""),
    component: String(obj.component ?? ""),
    permission: String(obj.permission ?? ""),
    icon: String(obj.icon ?? ""),
    sort: Number(obj.sort) || 0,
    visible: String(obj.visible ?? "显示"),
    visibleValue: Number(obj.visibleValue ?? 1),
    status: String(obj.status ?? "正常"),
    statusValue: Number(obj.statusValue ?? 1),
    remark: String(obj.remark ?? ""),
  };
}

export function MenuManage() {
  const [menus, setMenus] = useState<MenuRow[]>([]);
  const [keyword, setKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenuRow | null>(null);
  const [form, setForm] = useState<MenuForm>(emptyForm);

  const loadMenus = async () => {
    setLoading(true);
    setError("");
    try {
      const rows = (await apiRequest<unknown[]>("/api/v1/system/menus")).map(normalizeMenu);
      setMenus(rows);
      console.info(`菜单配置加载成功：菜单${rows.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "菜单数据加载失败";
      console.warn(`菜单配置加载失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMenus();
  }, []);

  const filteredMenus = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return menus.filter((menu) => {
      const searchable = [menu.name, menu.permission, menu.path, menu.type].join(" ").toLowerCase();
      return (!kw || searchable.includes(kw)) && (!typeFilter || menu.typeCode === typeFilter) && (!statusFilter || String(menu.visibleValue) === statusFilter);
    });
  }, [keyword, menus, statusFilter, typeFilter]);

  const openCreate = (parentId = "0") => {
    setEditing(null);
    setForm({ ...emptyForm, parentId });
    setError("");
    setModalOpen(true);
  };

  const openEdit = (menu: MenuRow) => {
    setEditing(menu);
    setForm({
      parentId: String(menu.parentId),
      name: menu.name,
      type: menu.typeCode,
      path: menu.path,
      component: menu.component,
      permission: menu.permission,
      icon: menu.icon,
      sort: String(menu.sort),
      visible: String(menu.visibleValue) as "1" | "0",
      status: String(menu.statusValue) as "1" | "0",
      remark: menu.remark,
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

  const canSave = Boolean(form.name.trim() && form.type);

  const saveMenu = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = normalizeMenu(await apiRequest<unknown>(editing ? `/api/v1/system/menus/${editing.id}` : "/api/v1/system/menus", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          parentId: Number(form.parentId) || 0,
          name: form.name.trim(),
          type: form.type,
          path: form.path.trim(),
          component: form.component.trim(),
          permission: form.permission.trim(),
          icon: form.icon.trim(),
          sort: Number(form.sort) || 0,
          visible: Number(form.visible),
          status: Number(form.status),
          remark: form.remark.trim(),
        }),
      }));
      setMenus((prev) => editing ? prev.map((item) => item.id === saved.id ? saved : item) : [...prev, saved]);
      console.info(`${editing ? "更新" : "创建"}菜单成功：菜单ID${saved.id}`);
      closeModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存菜单失败";
      console.warn(`保存菜单失败：${msg}`);
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteMenu = async (menu: MenuRow) => {
    if (!window.confirm(`确认删除菜单“${menu.name}”？`)) return;
    setError("");
    try {
      await apiRequest<void>(`/api/v1/system/menus/${menu.id}`, { method: "DELETE" });
      setMenus((prev) => prev.filter((item) => item.id !== menu.id));
      console.info(`删除菜单成功：菜单ID${menu.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除菜单失败";
      console.warn(`删除菜单失败：${msg}`);
      setError(msg);
    }
  };

  const columns: DataTableColumn<MenuRow>[] = [
    { key: "name", title: "节点名称", render: (r) => <span style={{ paddingLeft: r.parentId === 0 ? 0 : 20 }}>{r.icon && <span style={{ marginRight: 8, color: "var(--d-primary)" }}><DIcon name={r.icon} size={14} /></span>}<span className="col-strong">{r.name}</span></span> },
    { key: "type", title: "类型", width: "100px", render: (r) => <StatusBadge text={r.type} tone={r.typeCode === "M" ? "info" : r.typeCode === "C" ? "success" : "warning"} /> },
    { key: "permission", title: "权限标识", width: "220px", render: (r) => r.permission ? <span className="d-tag">{r.permission}</span> : <span className="col-muted">-</span> },
    { key: "path", title: "路由", width: "220px", render: (r) => <span className="col-muted">{r.path || "-"}</span> },
    { key: "sort", title: "排序", width: "70px", align: "right", render: (r) => r.sort },
    { key: "status", title: "状态", width: "90px", render: (r) => <StatusBadge text={r.visible} tone={r.visibleValue === 1 ? "success" : "muted"} /> },
    { key: "action", title: "操作", width: "150px", align: "center", render: (r) => <div className="d-row-actions"><button className="d-icon-btn" title="新增子项" aria-label="新增子项" onClick={() => openCreate(String(r.id))}><DIcon name="add" size={14} /></button><button className="d-icon-btn" title="编辑" aria-label="编辑" onClick={() => openEdit(r)}><DIcon name="edit" size={14} /></button><button className="d-icon-btn is-danger" title="删除" aria-label="删除" onClick={() => void deleteMenu(r)}><DIcon name="delete" size={14} /></button></div> },
  ];

  return (
    <>
      <PageHeader title="菜单配置" subtitle="管理目录 / 菜单 / 按钮三级权限节点（对应 sys_menu 表）" actions={<><button className="d-btn d-btn--secondary" onClick={() => void loadMenus()} disabled={loading}><DIcon name="refresh" size={14} className={loading ? "d-spin" : undefined} /> 刷新</button><button className="d-btn d-btn--primary" onClick={() => openCreate()}><DIcon name="add" size={14} /> 新增节点</button></>} />
      {error && !modalOpen && <div className="d-admin-alert">{error}</div>}
      <DataTable<MenuRow> columns={columns} rows={filteredMenus} rowKey={(row) => String(row.id)} emptyText={loading ? "正在加载菜单数据" : "暂无菜单节点"} toolbar={<><div className="d-table-toolbar__filters"><input className="d-table-toolbar__input" placeholder="搜索节点 / 权限 / 路由" value={keyword} onChange={(event) => setKeyword(event.target.value)} /><select className="d-table-toolbar__select" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">全部类型</option><option value="M">目录</option><option value="C">菜单</option><option value="F">按钮</option></select><select className="d-table-toolbar__select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">全部状态</option><option value="1">显示</option><option value="0">隐藏</option></select></div><div className="d-table-toolbar__actions" /></>} footer={<><span className="d-table-foot__stats">共 <b>{filteredMenus.length}</b> 条</span><div className="d-pagination" aria-label="分页"><button className="d-pagination__btn" disabled aria-label="上一页"><DIcon name="chevron_left" size={14} /></button><span className="d-pagination__page is-current" aria-current="page">1</span><button className="d-pagination__btn" disabled aria-label="下一页"><DIcon name="chevron_right" size={14} /></button></div></>} />
      {modalOpen && <CrudModal title={editing ? "编辑菜单" : "新增菜单"} saving={saving} error={error} canSave={canSave} onClose={closeModal} onSave={saveMenu}><label className="d-form-field"><span>上级节点</span><select value={form.parentId} onChange={(event) => setForm((prev) => ({ ...prev, parentId: event.target.value }))}><option value="0">顶级节点</option>{menus.filter((menu) => menu.id !== editing?.id).map((menu) => <option key={menu.id} value={menu.id}>{menu.name}</option>)}</select></label><FormField label="节点名称" required value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} /><label className="d-form-field"><span>节点类型 <i>*</i></span><select value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}><option value="M">目录</option><option value="C">菜单</option><option value="F">按钮</option></select></label><FormField label="路由" value={form.path} onChange={(value) => setForm((prev) => ({ ...prev, path: value }))} /><FormField label="组件路径" value={form.component} onChange={(value) => setForm((prev) => ({ ...prev, component: value }))} /><FormField label="权限标识" value={form.permission} onChange={(value) => setForm((prev) => ({ ...prev, permission: value }))} /><FormField label="图标" value={form.icon} onChange={(value) => setForm((prev) => ({ ...prev, icon: value }))} /><FormField label="排序" type="number" value={form.sort} onChange={(value) => setForm((prev) => ({ ...prev, sort: value }))} /><label className="d-form-field"><span>显示状态</span><select value={form.visible} onChange={(event) => setForm((prev) => ({ ...prev, visible: event.target.value as "1" | "0" }))}><option value="1">显示</option><option value="0">隐藏</option></select></label><label className="d-form-field"><span>启用状态</span><select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as "1" | "0" }))}><option value="1">正常</option><option value="0">停用</option></select></label><FormField label="备注" value={form.remark} onChange={(value) => setForm((prev) => ({ ...prev, remark: value }))} /></CrudModal>}
    </>
  );
}

function CrudModal({ title, children, saving, error, canSave, onClose, onSave }: { title: string; children: ReactNode; saving: boolean; error: string; canSave: boolean; onClose: () => void; onSave: () => void }) {
  return <div className="d-modal-mask" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && onClose()}><div className="d-modal" onClick={(event) => event.stopPropagation()}><div className="d-modal__head"><div className="d-modal__head-main"><h3>{title}</h3><small>维护菜单权限节点和路由信息</small></div><button className="d-icon-btn" onClick={onClose} aria-label="关闭"><DIcon name="close" size={16} /></button></div><div className="d-modal__body">{error && <div className="d-admin-alert" style={{ gridColumn: "1 / -1", margin: 0 }}>{error}</div>}{children}</div><div className="d-modal__foot"><span className="d-modal__foot-hint">{canSave ? "信息完整，可以保存" : "请先填写必填项"}</span><button className="d-btn d-btn--secondary" onClick={onClose} disabled={saving}>取消</button><button className="d-btn d-btn--primary" disabled={!canSave || saving} onClick={() => void onSave()}>{saving ? <><DIcon name="refresh" size={14} className="d-spin" /> 保存中</> : <><DIcon name="check" size={14} /> 保存</>}</button></div></div></div>;
}

function FormField({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="d-form-field"><span>{label} {required && <i>*</i>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
