"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { statusStyle } from "../admin/admin-data";
import { useBde } from "./BdeProvider";
import type { FollowUp, FollowUpChannel, FollowUpDraft, FollowUpStatus } from "./bde-data";
import { formatShortDate, getToday, isOpenFollowUp } from "./bde-data";
import styles from "./bde.module.css";

const PAGE_SIZE = 8;
const blankDraft = (leadId = ""): FollowUpDraft => ({
  leadId,
  scheduledDate: getToday(),
  scheduledTime: "10:00",
  channel: "Phone Call",
  status: "Planned",
  notes: "",
  outcome: "",
});

export default function BdeFollowUpsPage({ initialView = "all" }: { initialView?: string }) {
  const { leads, followUps, saveFollowUp } = useBde();
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState(initialView);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FollowUp | null>(null);
  const [draft, setDraft] = useState<FollowUpDraft>(blankDraft());
  const today = getToday();
  const myLeads = leads;
  const myLeadIds = new Set(myLeads.map((lead) => lead.id));
  const myFollowUps = followUps.filter((item) => myLeadIds.has(item.leadId));
  const matching = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return myFollowUps.filter((item) => {
      const lead = leads.find((candidate) => candidate.id === item.leadId);
      const matchesSearch = !normalized || [
        item.id, item.notes, item.outcome, item.channel, lead?.company ?? "", lead?.name ?? "",
      ].some((value) => value.toLowerCase().includes(normalized));
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesDate = dateFilter === "all"
        || (dateFilter === "today" && isOpenFollowUp(item) && item.scheduledDate === today)
        || (dateFilter === "overdue" && isOpenFollowUp(item) && item.scheduledDate < today)
        || (dateFilter === "upcoming" && isOpenFollowUp(item) && item.scheduledDate > today);
      return matchesSearch && matchesStatus && matchesDate;
    }).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.scheduledTime.localeCompare(b.scheduledTime));
  }, [myFollowUps, leads, query, statusFilter, dateFilter, today]);
  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const pageItems = matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const followUpStatuses: FollowUpStatus[] = ["Planned", "Completed", "Rescheduled", "Cancelled"];
  const metricData = [
    { key: "today", label: "Due today", value: myFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate === today).length, color: styles.metricPurple, icon: "TD" },
    { key: "overdue", label: "Overdue", value: myFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate < today).length, color: styles.metricRed, icon: "OD" },
    { key: "upcoming", label: "Upcoming", value: myFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate > today).length, color: styles.metricGreen, icon: "UP" },
  ];

  function openCreate() {
    setEditing(null);
    setDraft(blankDraft(myLeads[0]?.id ?? ""));
    setFormOpen(true);
  }

  function openEdit(item: FollowUp) {
    setEditing(item);
    setDraft({
      leadId: item.leadId,
      scheduledDate: item.scheduledDate,
      scheduledTime: item.scheduledTime,
      channel: item.channel,
      status: item.status,
      notes: item.notes,
      outcome: item.outcome,
    });
    setFormOpen(true);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveFollowUp(draft, editing?.id)) setFormOpen(false);
  }

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p>Plan and record outcomes across shared leads, including cover for another BDE.</p>
        <button type="button" className={styles.primaryButton} onClick={openCreate} disabled={!myLeads.length}><b>＋</b> Add follow-up</button>
      </div>
      <section className={styles.followUpMetrics}>
        {metricData.map((metric) => (
          <button
            type="button"
            key={metric.key}
            className={`${styles.followUpMetric} ${dateFilter === metric.key ? styles.followUpMetricActive : ""}`}
            onClick={() => updateFilter(setDateFilter, dateFilter === metric.key ? "all" : metric.key)}
          >
            <span className={`${styles.metricIcon} ${metric.color}`}>{metric.icon}</span>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </button>
        ))}
      </section>

      <section className={`${styles.panel} ${styles.listPanel}`}>
        <div className={styles.listToolbar}>
          <div className={styles.panelHeading}><div><h2>Follow-up activity <span className={styles.count}>{matching.length}</span></h2><p>Planned, completed, rescheduled, and cancelled reminders</p></div></div>
          <div className={styles.filters}>
            <label className={styles.search}><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => updateFilter(setQuery, event.target.value)} placeholder="Search follow-ups…" aria-label="Search follow-ups" /></label>
            <select value={statusFilter} onChange={(event) => updateFilter(setStatusFilter, event.target.value)} aria-label="Filter by follow-up status">
              <option value="all">All statuses</option>{followUpStatuses.map((status) => <option key={status}>{status}</option>)}
            </select>
            <select value={dateFilter} onChange={(event) => updateFilter(setDateFilter, event.target.value)} aria-label="Filter by due date">
              <option value="all">All dates</option><option value="today">Due today</option><option value="overdue">Overdue</option><option value="upcoming">Upcoming</option>
            </select>
          </div>
        </div>
        {!pageItems.length ? (
          <div className={styles.empty}><span aria-hidden="true">◷</span><strong>No follow-ups found</strong><p>Adjust your filters or add a follow-up to an assigned lead.</p></div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Date & time</th><th>Lead / Company</th><th>Channel</th><th>Details / Outcome</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{pageItems.map((item) => {
                const lead = leads.find((candidate) => candidate.id === item.leadId);
                const late = isOpenFollowUp(item) && item.scheduledDate < today;
                return (
                  <tr key={item.id}>
                    <td><strong className={late ? styles.lateDate : ""}>{formatShortDate(item.scheduledDate)}</strong><small>{item.scheduledTime}{late ? " · Overdue" : ""}</small></td>
                    <td><strong>{lead?.company ?? "Lead"}</strong><small>{lead?.name ?? "Contact"} · {item.leadId}</small></td>
                    <td>{item.channel}</td>
                    <td><span>{item.notes}</span>{item.outcome && <small>Outcome: {item.outcome}</small>}</td>
                    <td><span className={styles.followUpStatus} data-status={statusStyle(item.status)}>{item.status}</span></td>
                    <td><div className={styles.rowActions}><button type="button" onClick={() => openEdit(item)}>Update</button></div></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        )}
        <div className={styles.pagination}>
          <span>Showing {matching.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, matching.length)} of {matching.length}</span>
          <div><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>Previous</button><span>Page {page} of {pageCount}</span><button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount}>Next</button></div>
        </div>
      </section>
      <p className={styles.dataNote}>Follow-up changes are local demo interactions and are not sent to a CRM API.</p>

      {formOpen && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="follow-up-form-title">
            <div className={styles.modalHeading}>
              <div><span>FOLLOW-UP MANAGEMENT</span><h2 id="follow-up-form-title">{editing ? "Update follow-up" : "Add follow-up"}</h2></div>
              <button type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button>
            </div>
            <form className={styles.form} onSubmit={submit}>
              <label>Assigned lead<select required value={draft.leadId} onChange={(event) => setDraft({ ...draft, leadId: event.target.value })}><option value="">Select a lead</option>{myLeads.map((lead) => <option key={lead.id} value={lead.id}>{lead.company} · {lead.name}</option>)}</select></label>
              <div className={styles.formColumns}>
                <label>Date<input type="date" required value={draft.scheduledDate} onChange={(event) => setDraft({ ...draft, scheduledDate: event.target.value })} /></label>
                <label>Time<input type="time" required value={draft.scheduledTime} onChange={(event) => setDraft({ ...draft, scheduledTime: event.target.value })} /></label>
                <label>Channel<select value={draft.channel} onChange={(event) => setDraft({ ...draft, channel: event.target.value as FollowUpChannel })}><option>Phone Call</option><option>WhatsApp</option><option>Email</option><option>Meeting</option><option>LinkedIn</option><option>Other</option></select></label>
                <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as FollowUpStatus })}>{followUpStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
              </div>
              <label>Follow-up details<textarea rows={3} required maxLength={1000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
              <label>Outcome<textarea rows={3} maxLength={1000} value={draft.outcome} onChange={(event) => setDraft({ ...draft, outcome: event.target.value })} placeholder="Record the result when completed" /></label>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.secondaryButton} onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className={styles.primaryButton}>{editing ? "Save changes" : "Add follow-up"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}