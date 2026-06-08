import { useEffect, useMemo, useState } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, StatusBadge, type DataTableColumn } from "../shared/DataTable";
import { apiRequest } from "../../shared/api";

interface RoleRow {
  id: number;
  name: string;
  key: string;
  sort: number;
  scope: string;
  dataScope: number;
  userCount: number;
  status: string;
  statusValue: number;
  remark: string;
  menuIds: number[];
}

interface MenuOption {
  id: number;
  name: string;
  type: string;
}

interface RoleForm {
  name: string;
  key: string;
  sort: string;
  dataScope: string;
  status: "1" | "0";
  remark: string;
  menuIds: string[];
}

const emptyForm: RoleForm = { name: "", key: "", sort: "0", dataScope: "5", status: "1", remark: "", menuIds: [] };

function rows<T>(payload: unknown): T[] {
  return Array.isArray(payload) ? payload as T[] : [];
}

function normalizeRole(row: unknown): RoleRow {
  const obj = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
  return {
    id: Number(obj.id) || 0,
    name: String(obj.name ?? ""),
    key: String(obj.key ?? ""),
    sort: Number(obj.sort) || 0,
    scope: String(obj.scope ?? "仅本人"),
    dataScope: Number(obj.dataScope) || 5,
    userCount: Number(obj.userCount) || 0,
    status: String(obj.status ?? "正常"),
    statusValue: Number(obj.statusValue ?? 1),
    remark: String(obj.remark ?? ""),
    menuIds: Array.isArray(obj.menuIds) ? obj.menuIds.map(Number).filter(Number.isFinite) : [],
  };
}

function isAdminRole(role: RoleRow): boolean {
  return role.key.trim().toLowerCase() === "admin";
}

function normalizeMenu(row: unknown): MenuOption {
  const obj = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
  return { id: Number(obj.id) || 0, name: String(obj.name ?? ""), type: String(obj.type ?? "") };
}

export function RoleManage() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [menus, setMenus] = useState<MenuOption[]>([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoleRow | null>(null);
  const [form, setForm] = useState<RoleForm>(emptyForm);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [rolePayload, menuPayload] = await Promise.all([
        apiRequest<unknown>("/api/v1/system/roles"),
        apiRequest<unknown>("/api/v1/system/menus"),
      ]);
      const roleRows = rows<unknown>(rolePayload).map(normalizeRole);
      const menuRows = rows<unknown>(menuPayload).map(normalizeMenu);
      setRoles(roleRows);
      setMenus(menuRows);
      console.info(`角色权限加载成功：角色${roleRows.length}条，菜单${menuRows.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "角色数据加载失败";
      console.warn(`角色权限加载失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredRoles = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return roles.filter((role) => {
      const searchable = [role.name, role.key, role.scope].join(" ").toLowerCase();
      return (!kw || searchable.includes(kw)) && (!statusFilter || String(role.statusValue) === statusFilter);
    });
  }, [keyword, roles, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (role: RoleRow) => {
    setEditing(role);
    setForm({
      name: role.name,
      key: role.key,
      sort: String(role.sort),
      dataScope: String(role.dataScope),
      status: String(role.statusValue) as "1" | "0",
      remark: role.remark,
      menuIds: role.menuIds.map(String),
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

  const canSave = form.name.trim() && form.key.trim();

  const saveRole = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = normalizeRole(await apiRequest<unknown>(editing ? `/api/v1/system/roles/${editing.id}` : "/api/v1/system/roles", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          key: form.key.trim(),
          sort: Number(form.sort) || 0,
          dataScope: Number(form.dataScope) || 5,
          status: Number(form.status),
          remark: form.remark.trim(),
          menuIds: form.menuIds.map(Number),
        }),
      }));
      setRoles((prev) => editing ? prev.map((item) => item.id === saved.id ? saved : item) : [...prev, saved]);
      console.info(`${editing ? "更新" : "创建"}角色成功：角色ID${saved.id}`);
      closeModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存角色失败";
      console.warn(`保存角色失败：${msg}`);
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteRole = async (role: RoleRow) => {
    if (isAdminRole(role)) {
      setError("系统管理员角色受保护，不能删除");
      return;
    }
    if (!window.confirm(`确认删除角色“${role.name}”？`)) return;
    setError("");
    try {
      await apiRequest<void>(`/api/v1/system/roles/${role.id}`, { method: "DELETE" });
      setRoles((prev) => prev.filter((item) => item.id !== role.id));
      console.info(`删除角色成功：角色ID${role.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除角色失败";
      console.warn(`删除角色失败：${msg}`);
      setError(msg);
    }
  };

  const columns: DataTableColumn<RoleRow>[] = [
    { key: "name", title: "角色名称", width: "180px", render: (r) => <span className="col-strong">{r.name}</span> },
    { key: "key", title: "角色编码", width: "180px", render: (r) => <span className="d-tag tone-primary">{r.key}</span> },
    { key: "scope", title: "数据范围", width: "170px", render: (r) => <StatusBadge text={r.scope} tone={r.dataScope === 1 ? "danger" : "info"} /> },
    { key: "userCount", title: "用户数", width: "100px", align: "right", render: (r) => <span className="col-strong">{r.userCount}</span> },
    { key: "status", title: "状态", width: "90px", render: (r) => <StatusBadge text={r.status} tone={r.statusValue === 1 ? "success" : "muted"} /> },
    {
      key: "action",
      title: "操作",
      width: "120px",
      align: "center",
      render: (r) => {
        const protectedAdmin = isAdminRole(r);
        const title = protectedAdmin ? "系统管理员角色受保护" : undefined;
        return (
          <div className="d-row-actions">
            <button className="d-icon-btn" title={title || "编辑"} aria-label="编辑" disabled={protectedAdmin} onClick={() => openEdit(r)}><DIcon name="edit" size={14} /></button>
            <button className="d-icon-btn is-danger" title={title || "删除"} aria-label="删除" disabled={protectedAdmin} onClick={() => void deleteRole(r)}><DIcon name="delete" size={14} /></button>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="角色权限"
        subtitle="维护角色、权限绑定与数据范围（对应 sys_role / sys_role_menu / sys_role_dept 表）"
        actions={<><button className="d-btn d-btn--secondary" onClick={() => void loadData()} disabled={loading}><DIcon name="refresh" size={14} className={loading ? "d-spin" : undefined} /> 刷新</button><button className="d-btn d-btn--primary" onClick={openCreate}><DIcon name="add" size={14} /> 新增角色</button></>}
      />
      {error && !modalOpen && <div className="d-admin-alert">{error}</div>}
      <DataTable<RoleRow>
        columns={columns}
        rows={filteredRoles}
        rowKey={(row) => String(row.id)}
        emptyText={loading ? "正在加载角色数据" : "暂无角色"}
        toolbar={<><div className="d-table-toolbar__filters"><input className="d-table-toolbar__input" placeholder="搜索角色名称 / 编码 / 范围" value={keyword} onChange={(event) => setKeyword(event.target.value)} /><select className="d-table-toolbar__select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">全部状态</option><option value="1">正常</option><option value="0">停用</option></select></div><div className="d-table-toolbar__actions" /></>}
        footer={<><span className="d-table-foot__stats">共 <b>{filteredRoles.length}</b> 条</span><div className="d-pagination" aria-label="分页"><button className="d-pagination__btn" disabled aria-label="上一页"><DIcon name="chevron_left" size={14} /></button><span className="d-pagination__page is-current" aria-current="page">1</span><button className="d-pagination__btn" disabled aria-label="下一页"><DIcon name="chevron_right" size={14} /></button></div></>}
      />

      {modalOpen && (
        <div className="d-modal-mask" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && closeModal()}>
          <div className="d-modal" onClick={(event) => event.stopPropagation()}>
            <div className="d-modal__head"><div className="d-modal__head-main"><h3>{editing ? "编辑角色" : "新增角色"}</h3><small>配置角色基础信息和菜单权限</small></div><button className="d-icon-btn" onClick={closeModal} aria-label="关闭"><DIcon name="close" size={16} /></button></div>
            <div className="d-modal__body">
              {error && <div className="d-admin-alert" style={{ gridColumn: "1 / -1", margin: 0 }}>{error}</div>}
              <FormField label="角色名称" required value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
              <FormField label="角色编码" required value={form.key} onChange={(value) => setForm((prev) => ({ ...prev, key: value }))} />
              <FormField label="排序" type="number" value={form.sort} onChange={(value) => setForm((prev) => ({ ...prev, sort: value }))} />
              <label className="d-form-field"><span>数据范围</span><select value={form.dataScope} onChange={(event) => setForm((prev) => ({ ...prev, dataScope: event.target.value }))}><option value="1">全部数据</option><option value="2">自定义</option><option value="3">本部门</option><option value="4">本部门及以下</option><option value="5">仅本人</option></select></label>
              <label className="d-form-field"><span>状态</span><select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as "1" | "0" }))}><option value="1">正常</option><option value="0">停用</option></select></label>
              <FormField label="备注" value={form.remark} onChange={(value) => setForm((prev) => ({ ...prev, remark: value }))} />
              <div className="d-form-field d-form-field--full"><span>菜单权限</span><div className="d-chip-group">{menus.map((menu) => { const value = String(menu.id); const selected = form.menuIds.includes(value); return <button key={menu.id} type="button" className={`d-chip ${selected ? "is-selected" : ""}`} onClick={() => setForm((prev) => ({ ...prev, menuIds: selected ? prev.menuIds.filter((item) => item !== value) : [...prev.menuIds, value] }))}>{selected && <span className="d-chip__check">已选</span>}{menu.name} · {menu.type}</button>; })}</div><small>可按角色分配目录、菜单、按钮权限</small></div>
            </div>
            <div className="d-modal__foot"><span className="d-modal__foot-hint">{canSave ? "信息完整，可以保存" : "请先填写必填项"}</span><button className="d-btn d-btn--secondary" onClick={closeModal} disabled={saving}>取消</button><button className="d-btn d-btn--primary" disabled={!canSave || saving} onClick={() => void saveRole()}>{saving ? <><DIcon name="refresh" size={14} className="d-spin" /> 保存中</> : <><DIcon name="check" size={14} /> 保存角色</>}</button></div>
          </div>
        </div>
      )}
    </>
  );
}

function FormField({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="d-form-field"><span>{label} {required && <i>*</i>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
