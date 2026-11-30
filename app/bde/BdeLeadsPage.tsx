"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { formatDate, statusStyle } from "../admin/admin-data";
import type { Lead } from "../admin/admin-data";
import { useBde } from "./BdeProvider";
import { currentBde, statuses } from "./bde-data";
import styles from "./bde.module.css";

const PAGE_SIZE = 8;
type LeadDraft = Omit<Lead, "id" | "submittedAt">;

const blankLead = (): LeadDraft => ({
  name: "", company: "", email: "", phone: "", country: "India", service: "", source: "",
  generatedBy: "", status: "New Lead", priority: "Warm", ownerId: currentBde.id,
  nextFollowUp: "", response: "", requirement: "",
});

export default function BdeLeadsPage({
  initialSearch = "",
  initialStatus = "all",
}: {
  initialSearch?: string;
  initialStatus?: string;
}) {
  const { leads, updateLeadStatus, convertLead, saveLead, ownerName, bdes } = useBde();
  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [draft, setDraft] = useState<LeadDraft>(blankLead());
  const [query, setQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [serviceFilter, setServiceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const visibleLeads = leads;
  const services = [...new Set(visibleLeads.map((lead) => lead.service).filter(Boolean))].sort();
  const filteredLeads = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return visibleLeads.filter((lead) => {
      const matchesQuery = !normalized || [
        lead.id, lead.name, lead.company, lead.email, lead.phone, lead.service, lead.source,
      ].some((value) => value.toLowerCase().includes(normalized));
      return matchesQuery
        && (statusFilter === "all" || lead.status === statusFilter)
        && (serviceFilter === "all" || lead.service === serviceFilter);
    });
  }, [visibleLeads, query, statusFilter, serviceFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const pageLeads = filteredLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function changeFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  function openForm(lead?: Lead) {
    setEditingLead(lead ?? null);
    setDraft(lead ? {
      name: lead.name, company: lead.company, email: lead.email, phone: lead.phone,
      country: lead.country || "India", service: lead.service, source: lead.source,
      generatedBy: lead.generatedBy, status: lead.status, priority: lead.priority,
      ownerId: lead.ownerId || currentBde.id, nextFollowUp: lead.nextFollowUp,
      response: lead.response, requirement: lead.requirement,
    } : blankLead());
    setFormOpen(true);
  }

  function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveLead({
      ...draft,
      company: draft.company.trim(),
      name: draft.name.trim(),
      country: draft.country?.trim() ?? "",
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      generatedBy: draft.generatedBy.trim(),
    }, editingLead?.id)) setFormOpen(false);
  }

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p>Search and work on shared leads. Any active BDE can cover and update a lead.</p>
        <button type="button" className={styles.primaryButton} onClick={() => openForm()}><b>＋</b> Add lead</button>
      </div>
      <section className={`${styles.panel} ${styles.listPanel}`}>
        <div className={styles.listToolbar}>
          <div className={styles.panelHeading}>
          <div><h2>Shared leads <span className={styles.count}>{filteredLeads.length}</span></h2><p>Search and filter the current lead pipeline.</p></div>
          </div>
          <div className={styles.filters}>
            <label className={styles.search}>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={query}
                onChange={(event) => changeFilter(setQuery, event.target.value)}
                placeholder="Search leads…"
                aria-label="Search leads"
              />
            </label>
            <select value={statusFilter} onChange={(event) => changeFilter(setStatusFilter, event.target.value)} aria-label="Filter by status">
              <option value="all">All statuses</option>
              {statuses.filter((status) => visibleLeads.some((lead) => lead.status === status)).map((status) => <option key={status}>{status}</option>)}
            </select>
            <select value={serviceFilter} onChange={(event) => changeFilter(setServiceFilter, event.target.value)} aria-label="Filter by service">
              <option value="all">All services</option>
              {services.map((service) => <option key={service}>{service}</option>)}
            </select>
          </div>
        </div>
        {!pageLeads.length ? (
          <div className={styles.empty}>
            <span aria-hidden="true">⌕</span><strong>No active leads match these filters</strong>
            <p>Try changing your search or filters.</p>
            <button type="button" className={styles.textButton} onClick={() => {
              setQuery(""); setStatusFilter("all"); setServiceFilter("all"); setPage(1);
            }}>Clear filters</button>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Lead / Company</th><th>Contact</th><th>Service</th><th>Priority</th><th>Status</th><th>Assigned BDE</th><th>Actions</th></tr></thead>
              <tbody>{pageLeads.map((lead) => {
                const canUpdate = lead.status !== "Converted/Won";
                return (
                  <tr key={lead.id}>
                    <td><strong>{lead.company}</strong><small>{lead.name} · {lead.id}</small></td>
                    <td><a href={`mailto:${lead.email}`}>{lead.email}</a><small>{lead.phone}</small></td>
                    <td>{lead.service}</td>
                    <td><span className={`${styles.priorityPill} ${styles[`priority_${lead.priority.toLowerCase()}`] || ""}`}>{lead.priority}</span></td>
                    <td><span className={styles.statusPill} data-status={statusStyle(lead.status)}>{lead.status}</span></td>
                    <td>{ownerName(lead.ownerId) || "Unassigned"}</td>
                    <td>
                      <div className={styles.rowActions}>
                        <Link className={styles.rowLink} href={`/bde/leads/${lead.id}`}>Details</Link>
                        {canUpdate ? (
                          <label className={styles.statusEditor}>
                            <span className={styles.srOnly}>Update status for {lead.company}</span>
                            <select
                              value={lead.status}
                              onChange={(event) => updateLeadStatus(lead.id, event.target.value)}
                              aria-label={`Update status for ${lead.company}`}
                            >
                              {statuses.filter((status) => status !== "Converted/Won").map((status) => <option key={status}>{status}</option>)}
                            </select>
                          </label>
                        ) : <span className={styles.readOnly}>Converted</span>}
                        <button type="button" onClick={() => openForm(lead)}>Edit</button>
                        {canUpdate && <button type="button" onClick={() => convertLead(lead.id)}>Convert</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        )}
        <div className={styles.pagination}>
          <span>Showing {filteredLeads.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, filteredLeads.length)} of {filteredLeads.length}</span>
          <div>
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount}>Next</button>
          </div>
        </div>
      </section>
      <p className={styles.dataNote}>All BDEs can view and update the shared lead pool. Changes are saved to this browser’s demo workspace.</p>
      {formOpen && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className={`${styles.modal} ${styles.leadFormModal}`} role="dialog" aria-modal="true" aria-labelledby="bde-lead-form-title">
            <div className={styles.modalHeading}><div><span>BDE LEAD MANAGEMENT</span><h2 id="bde-lead-form-title">{editingLead ? "Edit lead" : "Create lead"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button></div>
            <form className={styles.form} onSubmit={submitLead}>
              <div className={styles.formColumns}>
                <label>Contact name<input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
                <label>Company<input required value={draft.company} onChange={(event) => setDraft({ ...draft, company: event.target.value })} /></label>
                <label>Country<input required value={draft.country ?? ""} onChange={(event) => setDraft({ ...draft, country: event.target.value })} /></label>
                <label>Email<input type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label>
                <label>Phone<input type="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></label>
                <label>Service<select required value={draft.service} onChange={(event) => setDraft({ ...draft, service: event.target.value })}><option value="">Select a service</option>{[...new Set(["Web Development", "Mobile App Development", "UI/UX Design", "Cloud & DevOps", "Medical Coding", "Medical Billing", "KYC Operations", ...leads.map((item) => item.service)])].filter(Boolean).map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Lead source<select required value={draft.source} onChange={(event) => setDraft({ ...draft, source: event.target.value })}><option value="">Select a source</option>{[...new Set(["Website", "Referral", "LinkedIn", "Industry event", "Direct outreach", ...leads.map((item) => item.source)])].filter(Boolean).map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Lead Generated By<input value={draft.generatedBy} onChange={(event) => setDraft({ ...draft, generatedBy: event.target.value })} /></label>
                <label>Priority<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value })}><option>Hot</option><option>Warm</option><option>Cold</option></select></label>
                <label>Assigned BDE<select value={draft.ownerId} onChange={(event) => setDraft({ ...draft, ownerId: event.target.value })}>{bdes.filter((bde) => bde.status === "Active" && bde.approval === "Approved").map((bde) => <option key={bde.id} value={bde.id}>{bde.name}</option>)}</select></label>
                <label>Next follow-up<input type="date" value={draft.nextFollowUp} onChange={(event) => setDraft({ ...draft, nextFollowUp: event.target.value })} /></label>
              </div>
              <label>Requirement summary<textarea rows={2} maxLength={1000} value={draft.requirement} onChange={(event) => setDraft({ ...draft, requirement: event.target.value })} /></label>
              <label>Latest response<textarea rows={2} maxLength={1000} value={draft.response} onChange={(event) => setDraft({ ...draft, response: event.target.value })} /></label>
              <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className={styles.primaryButton}>{editingLead ? "Save lead" : "Create lead"}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}