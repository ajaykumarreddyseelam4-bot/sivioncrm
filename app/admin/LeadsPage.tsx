"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import styles from "./admin.module.css";
import { useAdmin } from "./AdminProvider";
import { exportLeadsCsv, formatDate, statusStyle } from "./admin-data";
import type { Lead } from "./admin-data";

type LeadFormData = Omit<Lead, "id" | "submittedAt">;
const blankLead: LeadFormData = {
  name: "", company: "", email: "", phone: "", service: "", source: "",
  generatedBy: "Sivion Admin", status: "New Lead", priority: "Warm",
  ownerId: "", country: "India", nextFollowUp: "", response: "", requirement: "",
};

export default function LeadsPage({
  initialStatus = "all",
  initialOwner = "all",
  initialQuery = "",
}: {
  initialStatus?: string;
  initialOwner?: string;
  initialQuery?: string;
}) {
  const { leads, bdes, ownerName, assignLead, configuration, saveLead, softDeleteLead } = useAdmin();
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [ownerFilter, setOwnerFilter] = useState(initialOwner);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [assigningLead, setAssigningLead] = useState<Lead | null>(null);
  const [assignment, setAssignment] = useState("");
  const [leadFormOpen, setLeadFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [leadForm, setLeadForm] = useState<LeadFormData>(blankLead);
  const [duplicateLead, setDuplicateLead] = useState<Lead | null>(null);
  const [deleteLead, setDeleteLead] = useState<Lead | null>(null);

  const approvedBdes = bdes.filter((bde) => bde.approval === "Approved" && bde.status === "Active");
  const statusOptions = [...new Set([
    ...configuration.statuses.filter((item) => item.status === "Active").map((item) => item.name),
    ...leads.map((lead) => lead.status),
  ])];
  const filteredLeads = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesQuery = !normalizedQuery || [
        lead.id,
        lead.name,
        lead.company,
        lead.email,
        lead.phone,
        lead.service,
        lead.source,
        lead.generatedBy,
        ownerName(lead.ownerId),
      ].some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
      const matchesOwner = ownerFilter === "all"
        || (ownerFilter === "unassigned" ? !lead.ownerId : lead.ownerId === ownerFilter);
      return matchesQuery && matchesStatus && matchesOwner;
    });
  }, [leads, ownerFilter, ownerName, query, statusFilter]);

  function saveAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assigningLead || !assignment) return;
    if (assignLead(assigningLead.id, assignment)) {
      setAssigningLead(null);
      setAssignment("");
    }
  }

  function openLeadForm(lead?: Lead) {
    setEditingLead(lead ?? null);
    setLeadForm(lead ? {
      name: lead.name, company: lead.company, email: lead.email, phone: lead.phone,
      service: lead.service, source: lead.source, generatedBy: lead.generatedBy,
      status: lead.status, priority: lead.priority, ownerId: lead.ownerId,
      country: lead.country || "India",
      nextFollowUp: lead.nextFollowUp, response: lead.response, requirement: lead.requirement,
    } : {
      ...blankLead,
      service: configuration.services.find((item) => item.status === "Active")?.name ?? "",
      source: configuration.sources.find((item) => item.status === "Active")?.name ?? "",
      ownerId: approvedBdes[0]?.id ?? "",
    });
    setDuplicateLead(null);
    setLeadFormOpen(true);
  }

  function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = {
      ...leadForm,
      name: leadForm.name.trim(),
      company: leadForm.company.trim(),
      country: leadForm.country?.trim() ?? "",
      email: leadForm.email.trim(),
      phone: leadForm.phone.trim(),
    };
    const duplicate = leads.find((lead) =>
      lead.id !== editingLead?.id
      && ((cleaned.email && lead.email.trim().toLowerCase() === cleaned.email.toLowerCase())
        || (cleaned.phone && lead.phone.replace(/\D/g, "") === cleaned.phone.replace(/\D/g, ""))),
    );
    if (duplicate) {
      setDuplicateLead(duplicate);
      return;
    }
    if (saveLead(cleaned, editingLead?.id)) setLeadFormOpen(false);
  }

  function continueDuplicate() {
    if (!duplicateLead) return;
    if (saveLead(leadForm, editingLead?.id, true)) {
      setLeadFormOpen(false);
      setDuplicateLead(null);
    }
  }

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p>Search, filter, inspect, and assign business enquiries.</p>
        <div className={styles.introActions}>
          <button type="button" className={styles.secondaryButton} onClick={() => exportLeadsCsv(filteredLeads, ownerName)} disabled={!filteredLeads.length}><span>↓</span> Export CSV</button>
          <button type="button" className={styles.primaryButton} onClick={() => openLeadForm()}><b>＋</b> Add lead</button>
        </div>
      </div>

      <section className={`${styles.panel} ${styles.listPanel}`}>
        <div className={styles.listToolbar}>
          <div className={styles.panelHeading}>
            <div>
              <h2>All leads <span className={styles.count}>{filteredLeads.length}</span></h2>
              <p>Export and assignment changes are local demo interactions.</p>
            </div>
          </div>
          <div className={styles.filters}>
            <label className={styles.search}>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search leads…"
                aria-label="Search leads"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
            <select
              value={ownerFilter}
              onChange={(event) => setOwnerFilter(event.target.value)}
              aria-label="Filter by BDE"
            >
              <option value="all">All owners</option>
              <option value="unassigned">Unassigned</option>
              {bdes.map((bde) => <option key={bde.id} value={bde.id}>{bde.name}</option>)}
            </select>
          </div>
        </div>

        {!filteredLeads.length ? (
          <div className={styles.empty}>
            <span aria-hidden="true">⌕</span>
            <strong>{leads.length ? "No leads match these filters" : "No leads yet"}</strong>
            <p>{leads.length ? "Try changing the search or filters." : "Enquiries will appear when the CRM API is connected."}</p>
            {leads.length > 0 && (
              <button
                type="button"
                className={styles.textButton}
                onClick={() => { setQuery(""); setStatusFilter("all"); setOwnerFilter("all"); }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Lead / Company</th><th>Contact</th><th>Service</th>
                  <th>Source</th><th>Priority</th><th>Status</th><th>Assigned BDE</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td><strong>{lead.name}</strong><small>{lead.company} · {lead.id}</small></td>
                    <td><span>{lead.email}</span><small>{lead.phone}</small></td>
                    <td>{lead.service}</td>
                    <td>{lead.source}</td>
                    <td><span className={`${styles.pill} ${styles[`pill_${lead.priority}`] || ""}`}>{lead.priority}</span></td>
                    <td>
                      <span className={`${styles.pill} ${styles[`pill_${statusStyle(lead.status)}`] || ""}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td>{ownerName(lead.ownerId) || <span className={styles.unassigned}>Unassigned</span>}</td>
                    <td>
                      <div className={styles.rowActions}>
                        <button type="button" onClick={() => setSelectedLead(lead)}>View</button>
                        <button type="button" onClick={() => { setAssigningLead(lead); setAssignment(lead.ownerId); }}>
                          Assign
                        </button>
                        <button type="button" onClick={() => openLeadForm(lead)}>Edit</button>
                        <button type="button" className={styles.dangerAction} onClick={() => setDeleteLead(lead)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className={styles.dataNote}>
        Showing {filteredLeads.length} of {leads.length} demo leads · Exports use the current filters.
      </p>

      {selectedLead && (
        <div className={styles.backdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedLead(null);
        }}>
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="lead-dialog-title">
            <div className={styles.modalHeading}>
              <div><span>LEAD DETAILS · {selectedLead.id}</span><h2 id="lead-dialog-title">{selectedLead.name}</h2></div>
              <button type="button" aria-label="Close lead details" onClick={() => setSelectedLead(null)}>×</button>
            </div>
            <div className={styles.details}>
              <div><span>Company</span><strong>{selectedLead.company || "—"}</strong></div>
              <div><span>Service</span><strong>{selectedLead.service}</strong></div>
              <div><span>Email</span><strong>{selectedLead.email}</strong></div>
              <div><span>Phone</span><strong>{selectedLead.phone}</strong></div>
              <div><span>Lead source</span><strong>{selectedLead.source}</strong></div>
              <div><span>Lead generated by</span><strong>{selectedLead.generatedBy}</strong></div>
              <div><span>Assigned BDE</span><strong>{ownerName(selectedLead.ownerId) || "Unassigned"}</strong></div>
              <div><span>Submitted</span><strong>{formatDate(selectedLead.submittedAt, true)}</strong></div>
              <div><span>Priority</span><strong>{selectedLead.priority}</strong></div>
              <div><span>Next follow-up</span><strong>{formatDate(selectedLead.nextFollowUp)}</strong></div>
            </div>
            <div className={styles.noteBox}><span>Latest response</span><p>{selectedLead.response}</p></div>
            <div className={styles.noteBox}><span>Requirement summary</span><p>{selectedLead.requirement}</p></div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.secondaryButton} onClick={() => setSelectedLead(null)}>Close</button>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => {
                  setAssigningLead(selectedLead);
                  setAssignment(selectedLead.ownerId);
                  setSelectedLead(null);
                }}
              >
                Assign lead
              </button>
            </div>
          </section>
        </div>
      )}

      {assigningLead && (
        <div className={styles.backdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAssigningLead(null);
        }}>
          <section className={`${styles.modal} ${styles.assignModal}`} role="dialog" aria-modal="true" aria-labelledby="assign-dialog-title">
            <div className={styles.modalHeading}>
              <div><span>LEAD OWNERSHIP</span><h2 id="assign-dialog-title">Assign lead</h2></div>
              <button type="button" aria-label="Close assignment dialog" onClick={() => setAssigningLead(null)}>×</button>
            </div>
            <p className={styles.assignContext}><strong>{assigningLead.name}</strong> · {assigningLead.company}</p>
            <form onSubmit={saveAssignment}>
              <label className={styles.formLabel} htmlFor="bde-select">Choose an active, approved BDE</label>
              <select
                id="bde-select"
                className={styles.formSelect}
                required
                value={assignment}
                onChange={(event) => setAssignment(event.target.value)}
              >
                <option value="" disabled>Select a team member</option>
                {approvedBdes.map((bde) => (
                  <option key={bde.id} value={bde.id}>
                    {bde.name} · {leads.filter(
                      (lead) => lead.ownerId === bde.id && !["Converted/Won", "Lost"].includes(lead.status),
                    ).length} active leads
                  </option>
                ))}
              </select>
              {approvedBdes.length === 0 && (
                <p className={styles.formHint}>Approve a BDE account before assigning this lead.</p>
              )}
              <div className={styles.modalFooter}>
                <button type="button" className={styles.secondaryButton} onClick={() => setAssigningLead(null)}>Cancel</button>
                <button type="submit" className={styles.primaryButton} disabled={!assignment}>Save assignment</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {leadFormOpen && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setLeadFormOpen(false); }}>
          <section className={`${styles.modal} ${styles.leadFormModal}`} role="dialog" aria-modal="true" aria-labelledby="lead-form-title">
            <div className={styles.modalHeading}><div><span>ADMIN LEAD MANAGEMENT</span><h2 id="lead-form-title">{editingLead ? "Edit lead" : "Create lead"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setLeadFormOpen(false)}>×</button></div>
            <form className={styles.adminForm} onSubmit={submitLead}>
              <div className={styles.formColumns}>
                <label>Contact name<input required minLength={2} maxLength={100} value={leadForm.name} onChange={(event) => setLeadForm({ ...leadForm, name: event.target.value })} /></label>
                <label>Company<input required minLength={2} maxLength={120} value={leadForm.company} onChange={(event) => setLeadForm({ ...leadForm, company: event.target.value })} /></label>
                <label>Country<input required maxLength={80} value={leadForm.country ?? ""} onChange={(event) => setLeadForm({ ...leadForm, country: event.target.value })} /></label>
                <label>Email<input type="email" maxLength={254} value={leadForm.email} onChange={(event) => setLeadForm({ ...leadForm, email: event.target.value })} /></label>
                <label>Phone<input type="tel" maxLength={30} value={leadForm.phone} onChange={(event) => setLeadForm({ ...leadForm, phone: event.target.value })} /></label>
                <label>Service category<select required value={leadForm.service} onChange={(event) => setLeadForm({ ...leadForm, service: event.target.value })}><option value="">Select a service</option>{configuration.services.filter((item) => item.status === "Active" || item.name === leadForm.service).map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
                <label>Lead source<select required value={leadForm.source} onChange={(event) => setLeadForm({ ...leadForm, source: event.target.value })}><option value="">Select a source</option>{configuration.sources.filter((item) => item.status === "Active" || item.name === leadForm.source).map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
                <label>Status<select value={leadForm.status} onChange={(event) => setLeadForm({ ...leadForm, status: event.target.value })}>{[...new Set([...configuration.statuses.filter((item) => item.status === "Active").map((item) => item.name), leadForm.status])].map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Priority<select value={leadForm.priority} onChange={(event) => setLeadForm({ ...leadForm, priority: event.target.value })}>{[...new Set([...configuration.priorities.filter((item) => item.status === "Active").map((item) => item.name), leadForm.priority])].map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Assigned BDE<select required value={leadForm.ownerId} onChange={(event) => setLeadForm({ ...leadForm, ownerId: event.target.value })}><option value="">Select a BDE</option>{approvedBdes.map((bde) => <option key={bde.id} value={bde.id}>{bde.name}</option>)}</select></label>
                <label>Next follow-up<input type="date" value={leadForm.nextFollowUp} onChange={(event) => setLeadForm({ ...leadForm, nextFollowUp: event.target.value })} /></label>
              </div>
              <label>Requirement summary<textarea rows={2} maxLength={1000} value={leadForm.requirement} onChange={(event) => setLeadForm({ ...leadForm, requirement: event.target.value })} /></label>
              <label>Latest response / note<textarea rows={2} maxLength={1000} value={leadForm.response} onChange={(event) => setLeadForm({ ...leadForm, response: event.target.value })} /></label>
              {duplicateLead && <div className={styles.duplicateWarning} role="alert"><strong>Possible duplicate detected</strong><span>{duplicateLead.company} · {duplicateLead.name} · {duplicateLead.id}</span><p>Confirm only if this is a separate enquiry. Email and phone matches are checked in this demo.</p><button type="button" className={styles.secondaryButton} onClick={continueDuplicate}>Continue and create anyway</button></div>}
              <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setLeadFormOpen(false)}>Cancel</button><button type="submit" className={styles.primaryButton}>{editingLead ? "Save lead" : "Create lead"}</button></div>
            </form>
          </section>
        </div>
      )}
      {deleteLead && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteLead(null); }}>
          <section className={`${styles.modal} ${styles.confirmModal}`} role="alertdialog" aria-modal="true" aria-labelledby="delete-lead-title">
            <div className={styles.modalHeading}><div><span>SOFT DELETE</span><h2 id="delete-lead-title">Move lead to recycle bin?</h2></div><button type="button" aria-label="Close dialog" onClick={() => setDeleteLead(null)}>×</button></div>
            <p><strong>{deleteLead.company}</strong> — {deleteLead.name} will be soft-deleted and can be restored from Recycle Bin.</p>
            <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setDeleteLead(null)}>Cancel</button><button type="button" className={styles.dangerButton} onClick={() => { softDeleteLead(deleteLead.id); setDeleteLead(null); }}>Move to recycle bin</button></div>
          </section>
        </div>
      )}
    </div>
  );
}
