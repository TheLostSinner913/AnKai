import { useEffect, useMemo, useState } from "react";
import { DIcon } from "../shared/DesktopIcon";
import { PageHeader } from "../shared/PageHeader";
import { DataTable, type DataTableColumn } from "../shared/DataTable";
import { apiRequest } from "../../shared/api";

interface AdminUser {
  id: number;
  username: string;
  nickname: string;
  deptId: number | null;
  deptName: string;
  roles: string[];
  roleIds: number[];
  postIds: number[];
  phone: string;
  email: string;
  status: 0 | 1;
  lastLogin: string;
  remark: string;
}

interface OptionRow {
  id: number;
  name: string;
}

interface UserForm {
  username: string;
  nickname: string;
  password: string;
  deptId: string;
  roleIds: string[];
  postIds: string[];
  phone: string;
  email: string;
  status: "1" | "0";
  remark: string;
}

const emptyForm: UserForm = {
  username: "",
  nickname: "",
  password: "",
  deptId: "",
  roleIds: [],
  postIds: [],
  phone: "",
  email: "",
  status: "1",
  remark: "",
};

const AVATAR_PALETTE = [
  "linear-gradient(135deg, #1d6cf6 0%, #0052cc 100%)",
  "linear-gradient(135deg, #fbbf24 0%, #d97706 100%)",
  "linear-gradient(135deg, #c084fc 0%, #7c3aed 100%)",
  "linear-gradient(135deg, #34d399 0%, #059669 100%)",
  "linear-gradient(135deg, #fb7185 0%, #e11d48 100%)",
  "linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)",
  "linear-gradient(135deg, #f472b6 0%, #be185d 100%)",
  "linear-gradient(135deg, #fb923c 0%, #ea580c 100%)",
];

function text(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function extractRows<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ["records", "rows", "list", "items", "data"]) {
    if (Array.isArray(obj[key])) return obj[key] as T[];
  }
  return [];
}

function numberOrNull(value: unknown): number | null {
  const next = Number(value);
  return Number.isFinite(next) && value !== "" && value !== null ? next : null;
}

function numberArray(value: unknown): number[] {
  if (Array.isArray(value)) return value.map(Number).filter(Number.isFinite);
  return text(value).split(",").map(Number).filter(Number.isFinite);
}

function stringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => text(item).trim()).filter(Boolean);
  return text(value).split(",").map((item) => item.trim()).filter(Boolean);
}

function normalizeUser(row: unknown): AdminUser {
  const obj = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
  const id = Number(obj.id);
  const username = text(obj.username).trim();
  const nickname = text(obj.nickname).trim() || username || "未命名用户";
  const status = Number(obj.status) === 0 || Number(obj.statusValue) === 0 ? 0 : 1;
  return {
    id: Number.isFinite(id) ? id : 0,
    username,
    nickname,
    deptId: numberOrNull(obj.deptId),
    deptName: text(obj.deptName).trim(),
    roles: stringArray(obj.roles),
    roleIds: numberArray(obj.roleIds),
    postIds: numberArray(obj.postIds),
    phone: text(obj.phone).trim(),
    email: text(obj.email).trim(),
    status,
    lastLogin: text(obj.lastLogin).trim(),
    remark: text(obj.remark).trim(),
  };
}

function isAdminUser(user: AdminUser): boolean {
  return user.username.trim().toLowerCase() === "admin";
}

function normalizeOption(row: unknown): OptionRow | null {
  const obj = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
  const id = Number(obj.id);
  const name = text(obj.name).trim();
  if (!Number.isFinite(id) || !name) return null;
  return { id, name };
}

function pickAvatarBg(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) & 0xfffffff;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

function avatarInitials(name: string, username: string): string {
  const value = (name || username).trim();
  if (!value) return "?";
  if (/[\u4e00-\u9fa5]/.test(value)) return value.slice(-1);
  return value.slice(0, 2).toUpperCase();
}

export function UserManage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<OptionRow[]>([]);
  const [depts, setDepts] = useState<OptionRow[]>([]);
  const [posts, setPosts] = useState<OptionRow[]>([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);

  const loadUsers = async () => {
    setError("");
    setLoading(true);
    try {
      const [userPayload, rolePayload, deptPayload, postPayload] = await Promise.all([
        apiRequest<unknown>("/api/v1/system/users"),
        apiRequest<unknown>("/api/v1/system/roles"),
        apiRequest<unknown>("/api/v1/system/depts"),
        apiRequest<unknown>("/api/v1/system/posts"),
      ]);
      const userRows = extractRows<unknown>(userPayload).map(normalizeUser);
      const roleRows = extractRows<unknown>(rolePayload).map(normalizeOption).filter((item): item is OptionRow => Boolean(item));
      const deptRows = extractRows<unknown>(deptPayload).map(normalizeOption).filter((item): item is OptionRow => Boolean(item));
      const postRows = extractRows<unknown>(postPayload).map(normalizeOption).filter((item): item is OptionRow => Boolean(item));
      setUsers(userRows);
      setRoles(roleRows);
      setDepts(deptRows);
      setPosts(postRows);
      console.info(`用户管理加载成功：用户${userRows.length}条，角色${roleRows.length}条，部门${deptRows.length}条，岗位${postRows.length}条`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "用户数据加载失败";
      console.warn(`用户管理加载失败：${msg}`);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return users.filter((user) => {
      const searchable = [user.username, user.nickname, user.phone, user.email, user.deptName].join(" ").toLowerCase();
      const matchKeyword = !kw || searchable.includes(kw);
      const matchStatus = !statusFilter || String(user.status) === statusFilter;
      return matchKeyword && matchStatus;
    });
  }, [keyword, statusFilter, users]);

  const canSave =
    form.username.trim().length > 0 &&
    form.nickname.trim().length > 0 &&
    (editingUser ? form.password.trim().length === 0 || form.password.trim().length >= 6 : form.password.trim().length >= 6) &&
    form.roleIds.length > 0;

  const openCreate = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (user: AdminUser) => {
    setEditingUser(user);
    setForm({
      username: user.username,
      nickname: user.nickname,
      password: "",
      deptId: user.deptId ? String(user.deptId) : "",
      roleIds: user.roleIds.map(String),
      postIds: user.postIds.map(String),
      phone: user.phone,
      email: user.email,
      status: String(user.status) as "1" | "0",
      remark: user.remark,
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingUser(null);
    setForm(emptyForm);
    setError("");
  };

  const submitSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    const body: Record<string, unknown> = {
      username: form.username.trim(),
      nickname: form.nickname.trim(),
      deptId: form.deptId ? Number(form.deptId) : null,
      roleIds: form.roleIds.map(Number),
      postIds: form.postIds.map(Number),
      phone: form.phone.trim(),
      email: form.email.trim(),
      status: Number(form.status),
      remark: form.remark.trim(),
    };
    if (!editingUser || form.password.trim()) {
      body.password = form.password.trim();
    }

    try {
      const savedPayload = await apiRequest<unknown>(
        editingUser ? `/api/v1/system/users/${editingUser.id}` : "/api/v1/system/users",
        {
          method: editingUser ? "PUT" : "POST",
          body: JSON.stringify(body),
        },
      );
      const saved = normalizeUser(savedPayload);
      setUsers((prev) => editingUser ? prev.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...prev]);
      console.info(`${editingUser ? "更新" : "创建"}用户成功：账号${saved.username}，用户ID${saved.id}`);
      closeModal();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存用户失败";
      console.warn(`保存用户失败：${msg}`);
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (user: AdminUser) => {
    if (isAdminUser(user)) {
      setError("系统管理员账号受保护，不能删除");
      return;
    }
    if (!window.confirm(`确认删除用户“${user.nickname}”？`)) return;
    setError("");
    try {
      await apiRequest<void>(`/api/v1/system/users/${user.id}`, { method: "DELETE" });
      setUsers((prev) => prev.filter((item) => item.id !== user.id));
      console.info(`删除用户成功：用户ID${user.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除用户失败";
      console.warn(`删除用户失败：${msg}`);
      setError(msg);
    }
  };

  const toggleListValue = (key: "roleIds" | "postIds", value: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter((item) => item !== value) : [...prev[key], value],
    }));
  };

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: "user",
      title: "用户",
      width: "200px",
      render: (r) => (
        <div className="d-avatar">
          <span
            className="d-avatar__circle"
            style={{ ["--d-avatar-bg" as string]: pickAvatarBg(r.username || r.nickname) }}
            aria-hidden="true"
          >
            {avatarInitials(r.nickname, r.username)}
          </span>
          <div className="d-avatar__main">
            <strong title={r.nickname}>{r.nickname}</strong>
            <small>@{r.username || "未设置账号"}</small>
          </div>
        </div>
      ),
    },
    {
      key: "dept",
      title: "部门",
      width: "200px",
      render: (r) => <span className="d-truncate" title={r.deptName || "未分配"}>{r.deptName || <span className="col-muted">未分配</span>}</span>,
    },
    {
      key: "roles",
      title: "角色",
      width: "150px",
      render: (r) => (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", maxWidth: 150 }}>
          {r.roles.length === 0 ? <span className="col-muted" style={{ fontSize: 12 }}>未分配</span> : r.roles.map((role) => <span key={role} className="d-tag tone-primary">{role}</span>)}
        </div>
      ),
    },
    {
      key: "phone",
      title: "联系方式",
      width: "180px",
      render: (r) => (
        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.3 }}>
          <span>{r.phone || <span className="col-muted">未填写电话</span>}</span>
          <span className="col-muted" style={{ fontSize: 11 }} title={r.email || undefined}>{r.email || "-"}</span>
        </div>
      ),
    },
    {
      key: "status",
      title: "状态",
      width: "56px",
      align: "center",
      render: (r) => <StatusDot active={r.status === 1} label={r.status === 1 ? "正常" : "停用"} />,
    },
    {
      key: "lastLogin",
      title: "最后登录",
      width: "150px",
      render: (r) => <span className="col-muted">{r.lastLogin || "未登录"}</span>,
    },
    {
      key: "action",
      title: "操作",
      width: "120px",
      align: "center",
      render: (r) => {
        const protectedAdmin = isAdminUser(r);
        const title = protectedAdmin ? "系统管理员账号受保护" : undefined;
        return (
          <div className="d-row-actions">
            <button className="d-icon-btn" title={title || "编辑"} aria-label="编辑" disabled={protectedAdmin} onClick={() => openEdit(r)}>
              <DIcon name="edit" size={14} />
            </button>
            <button className="d-icon-btn is-danger" title={title || "删除"} aria-label="删除" disabled={protectedAdmin} onClick={() => void deleteUser(r)}>
              <DIcon name="delete" size={14} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="用户管理"
        subtitle="维护系统用户、角色绑定、状态与登录信息（对应 sys_user 表）"
        actions={
          <>
            <button className="d-btn d-btn--secondary" onClick={() => void loadUsers()} disabled={loading}>
              <DIcon name="refresh" size={14} className={loading ? "d-spin" : undefined} /> 刷新
            </button>
            <button className="d-btn d-btn--primary" onClick={openCreate}>
              <DIcon name="add" size={14} /> 新增用户
            </button>
          </>
        }
      />

      {error && !modalOpen && <div className="d-admin-alert">{error}</div>}

      <DataTable<AdminUser>
        columns={columns}
        rows={filteredUsers}
        rowKey={(row, index) => `${row.id || row.username || "user"}-${index}`}
        emptyText={loading ? "正在加载用户数据" : "暂无用户"}
        toolbar={
          <>
            <div className="d-table-toolbar__filters">
              <input className="d-table-toolbar__input" placeholder="搜索账号 / 姓名 / 手机号" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
              <select className="d-table-toolbar__select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="">全部状态</option>
                <option value="1">正常</option>
                <option value="0">停用</option>
              </select>
            </div>
            <div className="d-table-toolbar__actions" />
          </>
        }
        footer={
          <>
            <span className="d-table-foot__stats">共 <b>{filteredUsers.length}</b> 条</span>
            <div className="d-pagination" aria-label="分页">
              <button className="d-pagination__btn" disabled aria-label="上一页"><DIcon name="chevron_left" size={14} /></button>
              <span className="d-pagination__page is-current" aria-current="page">1</span>
              <button className="d-pagination__btn" disabled aria-label="下一页"><DIcon name="chevron_right" size={14} /></button>
            </div>
          </>
        }
      />

      {modalOpen && (
        <div className="d-modal-mask" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && closeModal()}>
          <div className="d-modal" onClick={(event) => event.stopPropagation()}>
            <div className="d-modal__head">
              <div className="d-modal__head-main">
                <h3>{editingUser ? "编辑用户" : "新增用户"}</h3>
                <small>{editingUser ? "调整用户资料、状态、角色与岗位" : "创建账号并分配角色，至少需要选择 1 个角色"}</small>
              </div>
              <button className="d-icon-btn" onClick={closeModal} aria-label="关闭"><DIcon name="close" size={16} /></button>
            </div>

            <div className="d-modal__body">
              {error && <div className="d-admin-alert" style={{ gridColumn: "1 / -1", margin: 0 }}>{error}</div>}
              <FormField label="账号" required value={form.username} onChange={(value) => setForm((prev) => ({ ...prev, username: value }))} placeholder="登录账号，仅字母数字" disabled={Boolean(editingUser)} />
              <FormField label="姓名" required value={form.nickname} onChange={(value) => setForm((prev) => ({ ...prev, nickname: value }))} placeholder="真实姓名" />
              <FormField label={editingUser ? "重置密码" : "初始密码"} required={!editingUser} type="password" value={form.password} onChange={(value) => setForm((prev) => ({ ...prev, password: value }))} placeholder={editingUser ? "不填写则保持原密码" : "至少 6 位"} hint={editingUser ? "仅在需要重置密码时填写" : "用户登录后可自行修改"} />

              <label className="d-form-field">
                <span>部门</span>
                <select value={form.deptId} onChange={(event) => setForm((prev) => ({ ...prev, deptId: event.target.value }))}>
                  <option value="">不分配部门</option>
                  {depts.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
                </select>
              </label>

              <FormField label="手机号" value={form.phone} onChange={(value) => setForm((prev) => ({ ...prev, phone: value }))} placeholder="11 位手机号" />
              <FormField label="邮箱" value={form.email} onChange={(value) => setForm((prev) => ({ ...prev, email: value }))} placeholder="user@example.com" />

              <label className="d-form-field">
                <span>账号状态</span>
                <select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as "1" | "0" }))}>
                  <option value="1">正常（可登录）</option>
                  <option value="0">停用（禁止登录）</option>
                </select>
              </label>

              <FormField label="备注" value={form.remark} onChange={(value) => setForm((prev) => ({ ...prev, remark: value }))} placeholder="选填" />

              <ChipSelect title="分配角色" required options={roles} selected={form.roleIds} emptyText="暂无可选角色" hint={form.roleIds.length > 0 ? `已选 ${form.roleIds.length} 个角色` : "至少选择 1 个角色"} onToggle={(value) => toggleListValue("roleIds", value)} />
              <ChipSelect title="分配岗位" options={posts} selected={form.postIds} emptyText="暂无可选岗位" hint={form.postIds.length > 0 ? `已选 ${form.postIds.length} 个岗位` : "可选"} onToggle={(value) => toggleListValue("postIds", value)} />
            </div>

            <div className="d-modal__foot">
              <span className="d-modal__foot-hint">{canSave ? "信息完整，可以保存" : "请先填写必填项"}</span>
              <button className="d-btn d-btn--secondary" onClick={closeModal} disabled={saving}>取消</button>
              <button className="d-btn d-btn--primary" disabled={!canSave || saving} onClick={() => void submitSave()}>
                {saving ? <><DIcon name="refresh" size={14} className="d-spin" /> 保存中</> : <><DIcon name="check" size={14} /> 保存用户</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ChipSelect({ title, options, selected, onToggle, emptyText, hint, required = false }: {
  title: string;
  options: OptionRow[];
  selected: string[];
  onToggle: (value: string) => void;
  emptyText: string;
  hint: string;
  required?: boolean;
}) {
  return (
    <div className="d-form-field d-form-field--full">
      <span>{title} {required && <i>*</i>}</span>
      <div className="d-chip-group">
        {options.length === 0 ? <span className="d-chip-group__empty">{emptyText}</span> : options.map((option) => {
          const value = String(option.id);
          const checked = selected.includes(value);
          return (
            <button key={option.id} type="button" className={`d-chip ${checked ? "is-selected" : ""}`} onClick={() => onToggle(value)}>
              {checked && <span className="d-chip__check" aria-hidden="true">已选</span>}
              {option.name}
            </button>
          );
        })}
      </div>
      <small>{hint}</small>
    </div>
  );
}

function StatusDot({ active, label }: { active: boolean; label: string }) {
  return (
    <span
      className={`d-status-dot ${active ? "is-active" : "is-muted"}`}
      title={label}
      aria-label={label}
    />
  );
}

function FormField({ label, value, onChange, type = "text", required = false, hint, placeholder, disabled = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <label className="d-form-field">
      <span>{label} {required && <i>*</i>}</span>
      <input type={type} value={value} placeholder={placeholder} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  );
}
