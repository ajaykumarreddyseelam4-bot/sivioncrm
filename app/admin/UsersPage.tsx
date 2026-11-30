"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import styles from "./admin.module.css";
import { useAdmin } from "./AdminProvider";
import type { AdminUser, UserRole, UserStatus } from "./admin-data";

type UserForm = { name: string; email: string; role: UserRole; status: UserStatus };
const emptyUser: UserForm = { name: "", email: "", role: "BDE", status: "Active" };

export default function UsersPage() {
  const { users, saveUser, toggleUserStatus, approveUser, recordPasswordReset } = useAdmin();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<UserForm>(emptyUser);
  const [resetUser, setResetUser] = useState<AdminUser | null>(null);
  const [resetDone, setResetDone] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmStatus, setConfirmStatus] = useState<AdminUser | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((user) =>
      (!needle || `${user.name} ${user.email}`.toLowerCase().includes(needle))
      && (roleFilter === "all" || user.role === roleFilter)
      && (statusFilter === "all" || user.status === statusFilter),
    );
  }, [users, query, roleFilter, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyUser);
    setFormOpen(true);
  }

  function openEdit(user: AdminUser) {
    setEditing(user);
    setForm({ name: user.name, email: user.email, role: user.role, status: user.status });
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveUser({ ...form, name: form.name.trim(), email: form.email.trim() }, editing?.id)) {
      setFormOpen(false);
      setEditing(null);
    }
  }

  function submitReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetUser || password.length < 8 || password !== confirmPassword) return;
    recordPasswordReset(resetUser.id);
    setResetDone(true);
    setPassword("");
    setConfirmPassword("");
  }

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p>Manage account details, roles, access status, and BDE approvals.</p>
        <button type="button" className={styles.primaryButton} onClick={openCreate}><b>＋</b> Add user</button>
      </div>
      <section className={`${styles.panel} ${styles.listPanel}`}>
        <div className={styles.listToolbar}>
          <div className={styles.panelHeading}>
            <div><h2>All users <span className={styles.count}>{filtered.length}</span></h2><p>Role and account controls are demo interactions.</p></div>
          </div>
          <div className={styles.filters}>
            <label className={styles.search}><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users…" aria-label="Search users" /></label>
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Filter by role">
              <option value="all">All roles</option><option>Admin</option><option>CEO/MD</option><option>BDE</option>
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by account status">
              <option value="all">All status</option><option>Active</option><option>Inactive</option>
            </select>
          </div>
        </div>
        {!filtered.length ? <div className={styles.empty}><strong>No users found</strong><p>Try changing the search or filters.</p></div> : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>User</th><th>Role</th><th>Account status</th><th>BDE approval</th><th>Added</th><th>Actions</th></tr></thead>
              <tbody>{filtered.map((user) => (
                <tr key={user.id}>
                  <td><div className={styles.userCell}><span>{user.name.slice(0, 1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div></td>
                  <td>{user.role}</td>
                  <td><span className={`${styles.pill} ${styles[`pill_${user.status}`]}`}>{user.status}</span></td>
                  <td>{user.role === "BDE" ? <span className={`${styles.pill} ${styles[`pill_${user.approval ?? "Approved"}`]}`}>{user.approval ?? "Approved"}</span> : <span className={styles.tableMuted}>—</span>}</td>
                  <td>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(user.createdAt))}</td>
                  <td><div className={styles.rowActions}>
                    <button type="button" onClick={() => openEdit(user)}>Edit</button>
                    <button type="button" onClick={() => { setResetUser(user); setResetDone(false); }}>Reset password</button>
                    {user.role === "BDE" && user.approval === "Pending" ? <>
                      <button type="button" onClick={() => approveUser(user.id, true)}>Approve</button>
                      <button type="button" onClick={() => approveUser(user.id, false)}>Reject</button>
                    </> : <button type="button" onClick={() => setConfirmStatus(user)}>{user.status === "Active" ? "Deactivate" : "Activate"}</button>}
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
      <p className={styles.dataNote}>Showing {filtered.length} of {users.length} demo users · Account changes are not persisted to a server.</p>

      {formOpen && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className={`${styles.modal} ${styles.adminModal}`} role="dialog" aria-modal="true" aria-labelledby="user-form-title">
            <div className={styles.modalHeading}><div><span>USER MANAGEMENT</span><h2 id="user-form-title">{editing ? "Edit user" : "Create user"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button></div>
            <form className={styles.adminForm} onSubmit={save}>
              <label>Full name<input required minLength={2} maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
              <label>Email address<input required type="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <div className={styles.formColumns}>
                <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })}><option>Admin</option><option>CEO/MD</option><option>BDE</option></select></label>
                <label>Account status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as UserStatus })}><option>Active</option><option>Inactive</option></select></label>
              </div>
              <p className={styles.formHint}>This demo does not create login credentials or enforce server-side roles.</p>
              <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className={styles.primaryButton}>{editing ? "Save changes" : "Create user"}</button></div>
            </form>
          </section>
        </div>
      )}

      {resetUser && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setResetUser(null); }}>
          <section className={`${styles.modal} ${styles.adminModal}`} role="dialog" aria-modal="true" aria-labelledby="reset-title">
            <div className={styles.modalHeading}><div><span>ADMIN ACCOUNT CONTROL</span><h2 id="reset-title">Password reset</h2></div><button type="button" aria-label="Close dialog" onClick={() => setResetUser(null)}>×</button></div>
            {resetDone ? <div className={styles.successState}><strong>Demo action recorded</strong><p>No password was stored or sent. Connect this UI to an approved backend reset workflow before production.</p><button type="button" className={styles.primaryButton} onClick={() => setResetUser(null)}>Done</button></div> : (
              <>
                <p className={styles.assignContext}>Set a temporary password for <strong>{resetUser.name}</strong>. This frontend demo records the action only and never saves the entered password.</p>
                <form className={styles.adminForm} onSubmit={submitReset}>
                  <label>Temporary password<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
                  <label>Confirm password<input required type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
                  {confirmPassword && password !== confirmPassword && <p className={styles.fieldError}>Passwords do not match.</p>}
                  <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setResetUser(null)}>Cancel</button><button type="submit" className={styles.primaryButton} disabled={password.length < 8 || password !== confirmPassword}>Record reset action</button></div>
                </form>
              </>
            )}
          </section>
        </div>
      )}
      {confirmStatus && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmStatus(null); }}>
          <section className={`${styles.modal} ${styles.confirmModal}`} role="alertdialog" aria-modal="true" aria-labelledby="status-confirm-title">
            <div className={styles.modalHeading}><div><span>ACCOUNT ACCESS</span><h2 id="status-confirm-title">{confirmStatus.status === "Active" ? "Deactivate account?" : "Activate account?"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setConfirmStatus(null)}>×</button></div>
            <p>{confirmStatus.status === "Active" ? "The user will no longer be able to access the CRM." : "The user will regain access to the CRM."} <strong>{confirmStatus.name}</strong></p>
            <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setConfirmStatus(null)}>Cancel</button><button type="button" className={styles.primaryButton} onClick={() => { toggleUserStatus(confirmStatus.id); setConfirmStatus(null); }}>Confirm</button></div>
          </section>
        </div>
      )}
    </div>
  );
}
