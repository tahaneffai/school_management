import { useState, useEffect, useCallback, useRef } from "react";
import { useLang } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/ui/Toast";
import { getUsers, createUser, updateUser, deactivateUser, activateUser, resetPassword } from "../api/users";
import { getClasses } from "../api/students";
import Modal from "../components/ui/Modal";
import Button from "../components/ui/Button";

export default function Users() {
  const { t } = useLang();
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [filterActive, setFilterActive] = useState("");
  const debounceRef = useRef(null);

  const [allClasses, setAllClasses] = useState([]);

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [pwTarget, setPwTarget] = useState(null);
  const [deactTarget, setDeactTarget] = useState(null);
  const [actTarget, setActTarget] = useState(null);

  useEffect(() => { getClasses().then(setAllClasses).catch(() => {}); }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterRole) params.role = filterRole;
      if (filterActive !== "") params.active = filterActive;
      setUsers(await getUsers(params));
    } catch { toast(t.loadError, "error"); }
    finally { setLoading(false); }
  }, [search, filterRole, filterActive, toast, t.loadError]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(fetchUsers, 400);
    return () => clearTimeout(debounceRef.current);
  }, [fetchUsers]);

  const roleBadge = (role) => {
    const map = {
      admin: { label: t.roleAdmin, cls: "bg-green-700 text-white" },
      teacher: { label: t.roleTeacher, cls: "bg-blue-500 text-white" },
      secretary: { label: t.roleSecretary, cls: "bg-amber-500 text-white" },
    };
    const b = map[role] || { label: role, cls: "bg-gray-200 text-gray-700" };
    return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${b.cls}`}>{b.label}</span>;
  };

  const fmtDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("ar-MA", { year: "numeric", month: "short", day: "numeric" });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-800">{t.usersManagement}</h2>
          <span className="rounded-full bg-[#1B8F5A]/10 px-3 py-1 text-xs font-medium text-[#1B8F5A]">
            {users.length} {t.userUnit}
          </span>
        </div>
        <Button onClick={() => setAddOpen(true)}>{t.addUser}</Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="min-w-[220px] flex-1">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchUsers} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#1B8F5A] focus:outline-none focus:ring-2 focus:ring-[#1B8F5A]/20" />
        </div>
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#1B8F5A] focus:outline-none focus:ring-2 focus:ring-[#1B8F5A]/20">
          <option value="">{t.allRoles}</option>
          <option value="admin">{t.roleAdmin}</option>
          <option value="teacher">{t.roleTeacher}</option>
          <option value="secretary">{t.roleSecretary}</option>
        </select>
        <div className="flex overflow-hidden rounded-lg border border-gray-300">
          {[{ val: "", label: t.all }, { val: "true", label: t.active }, { val: "false", label: t.inactive }].map((o) => (
            <button key={o.val} onClick={() => setFilterActive(o.val)} className={`px-3 py-2 text-sm transition ${filterActive === o.val ? "bg-[#1B8F5A] text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>{o.label}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs font-medium text-gray-500" style={{ textAlign: "start" }}>
                <th className="px-4 py-3">{t.userCol}</th>
                <th className="px-4 py-3">{t.roleCol}</th>
                <th className="px-4 py-3">{t.assignedClass}</th>
                <th className="px-4 py-3">{t.thPhone}</th>
                <th className="px-4 py-3">{t.joinDate}</th>
                <th className="px-4 py-3">{t.thStatus}</th>
                <th className="px-4 py-3">{t.thActions}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map((i) => (
                  <tr key={i} className="border-b border-gray-50">
                    {[1, 2, 3, 4, 5, 6, 7].map((j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 animate-pulse rounded bg-gray-200" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="h-12 w-12 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="17" y1="11" x2="23" y2="11" /></svg>
                      <span>{search ? t.noUsersMatch : t.noUsersYet}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className={`border-b border-gray-50 transition hover:bg-gray-50 ${!u.is_active ? "opacity-60" : ""} ${isSelf ? "bg-green-50/40" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1B8F5A]/10 text-xs font-bold text-[#1B8F5A]">
                            {u.first_name?.charAt(0) || u.username?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">
                              {u.full_name || u.username}
                              {isSelf && <span className="ms-1 text-xs text-[#1B8F5A]">{t.youLabel}</span>}
                            </p>
                            <p className="text-xs text-gray-400">{u.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">{roleBadge(u.role)}</td>
                      <td className="px-4 py-3 text-gray-500">{u.assigned_class?.name ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-500" dir="ltr">{u.phone || "—"}</td>
                      <td className="px-4 py-3 text-gray-500">{fmtDate(u.date_joined)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${u.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                          {u.is_active ? t.active : t.userDisabled}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => setEditTarget(u)} className="rounded p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600" title={t.edit}>
                            <PenIcon />
                          </button>
                          <button onClick={() => setPwTarget(u)} className="rounded p-1.5 text-gray-400 transition hover:bg-amber-50 hover:text-amber-600" title={t.resetPasswordTitle}>
                            <KeyIcon />
                          </button>
                          {u.is_active ? (
                            <button onClick={() => !isSelf && setDeactTarget(u)} disabled={isSelf} className="rounded p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed" title={t.deactivateUser}>
                              <BanIcon />
                            </button>
                          ) : (
                            <button onClick={() => setActTarget(u)} className="rounded p-1.5 text-gray-400 transition hover:bg-green-50 hover:text-green-600" title={t.activateUser}>
                              <CheckCircleIcon />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      <AddUserModal open={addOpen} onClose={() => setAddOpen(false)} onDone={fetchUsers} classes={allClasses} t={t} toast={toast} />

      {/* Edit Modal */}
      {editTarget && (
        <EditUserModal user={editTarget} currentUserId={currentUser?.id} onClose={() => setEditTarget(null)} onDone={fetchUsers} classes={allClasses} t={t} toast={toast} />
      )}

      {/* Password Modal */}
      {pwTarget && (
        <PasswordModal user={pwTarget} onClose={() => setPwTarget(null)} t={t} toast={toast} />
      )}

      {/* Deactivate */}
      {deactTarget && (
        <ConfirmModal
          title={t.deactivateUser}
          message={t.deactivateMsg.replace("{u}", deactTarget.username)}
          warning={t.deactivateWarning}
          confirmLabel={t.yesDeactivate}
          cancelLabel={t.cancel}
          variant="danger"
          onConfirm={async () => { await deactivateUser(deactTarget.id); toast(t.userDeactivated); setDeactTarget(null); fetchUsers(); }}
          onClose={() => setDeactTarget(null)}
        />
      )}

      {/* Activate */}
      {actTarget && (
        <ConfirmModal
          title={t.activateUser}
          message={t.activateMsg.replace("{u}", actTarget.username)}
          confirmLabel={t.yesActivate}
          cancelLabel={t.cancel}
          variant="primary"
          onConfirm={async () => { await activateUser(actTarget.id); toast(t.userActivated); setActTarget(null); fetchUsers(); }}
          onClose={() => setActTarget(null)}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   Add User Modal
   ═══════════════════════════════════════ */
function AddUserModal({ open, onClose, onDone, classes, t, toast }) {
  const [f, setF] = useState({ first_name: "", last_name: "", username: "", phone: "", role: "teacher", password: "" });
  const [classId, setClassId] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const e = {};
    if (!f.first_name.trim()) e.first_name = t.required;
    if (!f.last_name.trim()) e.last_name = t.required;
    if (!f.username.trim()) e.username = t.required;
    else if (!/^[a-zA-Z0-9_]+$/.test(f.username)) e.username = t.usernameInvalid;
    if (!f.password || f.password.length < 8) e.password = t.passwordMin;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...f };
      if (f.role === "teacher" && classId) payload.assigned_class_id = Number(classId);
      await createUser(payload);
      toast(t.userCreated);
      onClose();
      onDone();
      setF({ first_name: "", last_name: "", username: "", phone: "", role: "teacher", password: "" });
      setClassId("");
    } catch (err) {
      const detail = err.response?.data;
      if (detail?.username) setErrors((p) => ({ ...p, username: detail.username[0] }));
      else toast(t.saveError, "error");
    } finally { setSaving(false); }
  };

  if (!open) return null;

  return (
    <Modal isOpen onClose={onClose} title={t.addUserTitle} size="lg">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.firstName} error={errors.first_name}>
            <input value={f.first_name} onChange={(e) => set("first_name", e.target.value)} className="input-base w-full" />
          </Field>
          <Field label={t.lastName} error={errors.last_name}>
            <input value={f.last_name} onChange={(e) => set("last_name", e.target.value)} className="input-base w-full" />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.loginUsername} hint={t.usernameHint} error={errors.username}>
            <input value={f.username} onChange={(e) => set("username", e.target.value)} className="input-base w-full" dir="ltr" />
          </Field>
          <Field label={t.phone}>
            <input value={f.phone} onChange={(e) => set("phone", e.target.value)} className="input-base w-full" dir="ltr" />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.roleCol}>
            <select value={f.role} onChange={(e) => set("role", e.target.value)} className="input-base w-full">
              <option value="admin">{t.roleAdmin}</option>
              <option value="teacher">{t.roleTeacher}</option>
              <option value="secretary">{t.roleSecretary}</option>
            </select>
          </Field>
          <Field label={t.password} hint={t.passwordHint} error={errors.password}>
            <div className="relative">
              <input type={showPw ? "text" : "password"} value={f.password} onChange={(e) => set("password", e.target.value)} className="input-base w-full" dir="ltr" />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute top-1/2 -translate-y-1/2 end-2 text-gray-400 hover:text-gray-600" tabIndex={-1}>
                {showPw ? "🙈" : "👁"}
              </button>
            </div>
          </Field>
        </div>
        {f.role === "teacher" && (
          <Field label={t.assignedClassLabel}>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="input-base w-full">
              <option value="">—</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.level_name ? `${c.level_name} - ${c.name}` : c.name}</option>)}
            </select>
          </Field>
        )}
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
          <Button variant="secondary" onClick={onClose}>{t.cancel}</Button>
          <Button type="submit" loading={saving}>{t.save}</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ═══════════════════════════════════════
   Edit User Modal
   ═══════════════════════════════════════ */
function EditUserModal({ user: u, currentUserId, onClose, onDone, classes, t, toast }) {
  const [f, setF] = useState({
    first_name: u.first_name || "",
    last_name: u.last_name || "",
    role: u.role || "teacher",
    phone: u.phone || "",
    is_active: u.is_active ?? true,
  });
  const [classId, setClassId] = useState(u.assigned_class?.id ?? "");
  const [saving, setSaving] = useState(false);
  const isSelf = u.id === currentUserId;
  const roleChanged = f.role !== u.role;

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...f };
      if (f.role === "teacher") payload.assigned_class_id = classId ? Number(classId) : null;
      else payload.assigned_class_id = null;
      await updateUser(u.id, payload);
      toast(t.userUpdated);
      onClose();
      onDone();
    } catch { toast(t.saveError, "error"); }
    finally { setSaving(false); }
  };

  return (
    <Modal isOpen onClose={onClose} title={t.editUserTitle} size="lg">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.firstName}>
            <input value={f.first_name} onChange={(e) => set("first_name", e.target.value)} className="input-base w-full" />
          </Field>
          <Field label={t.lastName}>
            <input value={f.last_name} onChange={(e) => set("last_name", e.target.value)} className="input-base w-full" />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.roleCol}>
            <select value={f.role} onChange={(e) => set("role", e.target.value)} className="input-base w-full" disabled={isSelf}>
              <option value="admin">{t.roleAdmin}</option>
              <option value="teacher">{t.roleTeacher}</option>
              <option value="secretary">{t.roleSecretary}</option>
            </select>
          </Field>
          <Field label={t.phone}>
            <input value={f.phone} onChange={(e) => set("phone", e.target.value)} className="input-base w-full" dir="ltr" />
          </Field>
        </div>

        {roleChanged && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            {t.roleChangeWarning}
          </div>
        )}

        {f.role === "teacher" && (
          <Field label={t.assignedClassLabel}>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="input-base w-full">
              <option value="">—</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.level_name ? `${c.level_name} - ${c.name}` : c.name}</option>)}
            </select>
          </Field>
        )}

        <div className="flex items-center gap-3 rounded-lg border border-gray-200 px-4 py-3">
          <span className="text-sm text-gray-600">{t.accountStatus}:</span>
          <button type="button" onClick={() => !isSelf && set("is_active", !f.is_active)} disabled={isSelf}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${f.is_active ? "bg-[#1B8F5A]" : "bg-gray-300"} ${isSelf ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}>
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${f.is_active ? "translate-x-6" : "translate-x-1"}`} />
          </button>
          <span className={`text-sm font-medium ${f.is_active ? "text-green-600" : "text-red-500"}`}>{f.is_active ? t.active : t.userDisabled}</span>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
          <Button variant="secondary" onClick={onClose}>{t.cancel}</Button>
          <Button type="submit" loading={saving}>{t.save}</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ═══════════════════════════════════════
   Password Reset Modal
   ═══════════════════════════════════════ */
function PasswordModal({ user: u, onClose, t, toast }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    if (pw.length < 8) { setError(t.passwordMin); return; }
    if (pw !== pw2) { setError(t.passwordMismatch); return; }
    setSaving(true);
    try {
      await resetPassword(u.id, { new_password: pw, confirm_password: pw2 });
      toast(t.passwordChanged);
      onClose();
    } catch { toast(t.saveError, "error"); }
    finally { setSaving(false); }
  };

  return (
    <Modal isOpen onClose={onClose} title={t.resetPasswordTitle} size="md">
      <form onSubmit={handleSave} className="space-y-4">
        <p className="text-sm text-gray-500">{t.resetPasswordFor}: <strong>{u.username}</strong></p>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <Field label={t.newPassword} hint={t.passwordHint}>
          <div className="relative">
            <input type={showPw ? "text" : "password"} value={pw} onChange={(e) => { setPw(e.target.value); setError(""); }} className="input-base w-full" dir="ltr" />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute top-1/2 -translate-y-1/2 end-2 text-gray-400" tabIndex={-1}>{showPw ? "🙈" : "👁"}</button>
          </div>
        </Field>
        <Field label={t.confirmPassword}>
          <input type={showPw ? "text" : "password"} value={pw2} onChange={(e) => { setPw2(e.target.value); setError(""); }} className="input-base w-full" dir="ltr" />
        </Field>
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
          <Button variant="secondary" onClick={onClose}>{t.cancel}</Button>
          <Button type="submit" loading={saving}>{t.resetPasswordBtn}</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ═══════════════════════════════════════
   Confirm Modal
   ═══════════════════════════════════════ */
function ConfirmModal({ title, message, warning, confirmLabel, cancelLabel, variant, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const handle = async () => {
    setBusy(true);
    try { await onConfirm(); } catch {} finally { setBusy(false); }
  };
  return (
    <Modal isOpen onClose={onClose} title={title} size="md">
      <div className="text-center">
        <p className="mb-2 font-medium text-gray-800">{message}</p>
        {warning && <p className="mb-6 text-sm text-gray-400">{warning}</p>}
        <div className="flex justify-center gap-3">
          <Button variant="secondary" onClick={onClose}>{cancelLabel}</Button>
          <Button variant={variant === "danger" ? "danger" : "primary"} loading={busy} onClick={handle}>{confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ═══════════════════════════════════════
   Shared
   ═══════════════════════════════════════ */
function Field({ label, hint, error, children }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

function PenIcon() { return <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>; }
function KeyIcon() { return <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></svg>; }
function BanIcon() { return <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>; }
function CheckCircleIcon() { return <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>; }
