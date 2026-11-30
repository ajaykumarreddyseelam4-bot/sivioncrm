"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useAdmin } from "../admin/AdminProvider";
import type { Client, Quotation } from "../admin/admin-data";
import { formatDate, statusStyle } from "../admin/admin-data";
import type { FollowUp, FollowUpChannel, FollowUpDraft, FollowUpStatus } from "../bde/bde-data";
import { currentBdeId, getToday, isOpenFollowUp } from "../bde/bde-data";
import styles from "../admin/admin.module.css";
import LeadActivityFeed from "./LeadActivityFeed";
import ReminderCenter from "./ReminderCenter";

type WorkspaceKind = "clients" | "follow-ups" | "quotations" | "reports";
type ClientDraft = Omit<Client, "id" | "createdAt">;
type QuotationDraft = Omit<Quotation, "id" | "updatedAt">;

const emptyClient: ClientDraft = {
  company: "",
  country: "India",
  website: "",
  category: "",
  status: "Active",
  contact: "",
  email: "",
  phone: "",
  ownerId: currentBdeId,
};

const emptyFollowUp = (leadId = ""): FollowUpDraft => ({
  leadId,
  scheduledDate: getToday(),
  scheduledTime: "10:00",
  channel: "Phone Call",
  status: "Planned",
  notes: "",
  outcome: "",
});

const emptyQuotation = (leadId = ""): QuotationDraft => ({
  leadId,
  title: "",
  status: "Draft",
  currency: "INR",
  total: 0,
  revision: 1,
  validUntil: `${new Date().getFullYear()}-12-31`,
});

function ownerLabel(id: string, ownerName: (id: string) => string) {
  return ownerName(id) || "Unassigned";
}

function exportCsv(filename: string, rows: string[][]) {
  const cell = (value: string) => {
    const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function WorkspacePage({
  kind,
  readOnly = false,
  role = "Admin",
}: {
  kind: WorkspaceKind;
  readOnly?: boolean;
  role?: "Admin" | "CEO/MD" | "BDE";
}) {
  const {
    leads, clients, followUps, quotations, bdes, activity, ownerName, saveClient, saveFollowUp, saveQuotation, softDeleteClient,
  } = useAdmin();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reportBdeFilter, setReportBdeFilter] = useState("all");
  const [reportFromDate, setReportFromDate] = useState("");
  const [reportToDate, setReportToDate] = useState("");
  const [reportRange, setReportRange] = useState<"monthly" | "weekly">("monthly");
  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientDraft, setClientDraft] = useState<ClientDraft>(emptyClient);
  const [editingFollowUp, setEditingFollowUp] = useState<FollowUp | null>(null);
  const [followUpDraft, setFollowUpDraft] = useState<FollowUpDraft>(emptyFollowUp());
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);
  const [quotationDraft, setQuotationDraft] = useState<QuotationDraft>(emptyQuotation());
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [printQuotation, setPrintQuotation] = useState<Quotation | null>(null);
  const today = getToday();

  const filteredClients = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return clients.filter((client) =>
      (!needle || `${client.id} ${client.company} ${client.contact} ${client.email} ${client.phone}`.toLowerCase().includes(needle))
      && (statusFilter === "all" || client.status === statusFilter),
    );
  }, [clients, query, statusFilter]);

  const filteredFollowUps = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return followUps.filter((item) => {
      const lead = leads.find((candidate) => candidate.id === item.leadId);
      const dateMatches = statusFilter === "all"
        || (statusFilter === "today" && isOpenFollowUp(item) && item.scheduledDate === today)
        || (statusFilter === "overdue" && isOpenFollowUp(item) && item.scheduledDate < today)
        || (statusFilter === "upcoming" && isOpenFollowUp(item) && item.scheduledDate > today)
        || item.status === statusFilter;
      return dateMatches && (!needle || `${item.id} ${item.notes} ${item.outcome} ${lead?.company ?? ""} ${lead?.name ?? ""}`.toLowerCase().includes(needle));
    }).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.scheduledTime.localeCompare(b.scheduledTime));
  }, [followUps, leads, query, statusFilter, today]);

  const filteredQuotations = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return quotations.filter((item) => {
      const lead = leads.find((candidate) => candidate.id === item.leadId);
      return (statusFilter === "all" || item.status === statusFilter)
        && (!needle || `${item.id} ${item.title} ${lead?.company ?? ""} ${item.status}`.toLowerCase().includes(needle));
    });
  }, [leads, query, quotations, statusFilter]);

  const reportLeads = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return leads.filter((lead) =>
      (statusFilter === "all" || lead.status === statusFilter)
      && (role === "BDE" ? lead.ownerId === currentBdeId : reportBdeFilter === "all" || lead.ownerId === reportBdeFilter)
      && (!reportFromDate || lead.submittedAt.slice(0, 10) >= reportFromDate)
      && (!reportToDate || lead.submittedAt.slice(0, 10) <= reportToDate)
      && (!needle || `${lead.id} ${lead.company} ${lead.name} ${lead.source} ${lead.service} ${ownerName(lead.ownerId)}`.toLowerCase().includes(needle)),
    );
  }, [leads, ownerName, query, reportBdeFilter, reportFromDate, reportToDate, role, statusFilter]);

  function openClient(client?: Client) {
    setEditingClient(client ?? null);
    setClientDraft(client ? {
      company: client.company, country: client.country, website: client.website, category: client.category,
      status: client.status, contact: client.contact, email: client.email, phone: client.phone, ownerId: client.ownerId,
      sourceLeadId: client.sourceLeadId,
    } : { ...emptyClient });
    setFormOpen(true);
  }

  function saveClientForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveClient(clientDraft, editingClient?.id)) setFormOpen(false);
  }

  function openFollowUp(item?: FollowUp) {
    setEditingFollowUp(item ?? null);
    setFollowUpDraft(item ? {
      leadId: item.leadId, scheduledDate: item.scheduledDate, scheduledTime: item.scheduledTime,
      channel: item.channel, status: item.status, notes: item.notes, outcome: item.outcome,
    } : emptyFollowUp(leads[0]?.id ?? ""));
    setFormOpen(true);
  }

  function saveFollowUpForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveFollowUp(followUpDraft, editingFollowUp?.id)) setFormOpen(false);
  }

  function openQuotation(quote?: Quotation) {
    setEditingQuotation(quote ?? null);
    setQuotationDraft(quote ? {
      leadId: quote.leadId, title: quote.title, status: quote.status, currency: quote.currency,
      total: quote.total, revision: quote.revision, validUntil: quote.validUntil,
    } : emptyQuotation(leads[0]?.id ?? ""));
    setFormOpen(true);
  }

  function saveQuotationForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveQuotation(quotationDraft, editingQuotation?.id)) setFormOpen(false);
  }

  function createRevision(quote: Quotation) {
    setEditingQuotation(null);
    setQuotationDraft({
      leadId: quote.leadId,
      title: quote.title,
      status: "Draft",
      currency: quote.currency,
      total: quote.total,
      revision: quote.revision + 1,
      validUntil: quote.validUntil,
    });
    setFormOpen(true);
  }

  function downloadReport() {
    exportCsv(`sivion-${kind}-${today}.csv`, [
      ["Lead ID", "Company", "Contact", "Service", "Source", "Status", "Priority", "Assigned BDE", "Next follow-up"],
      ...reportLeads.map((lead) => [
        lead.id, lead.company, lead.name, lead.service, lead.source, lead.status, lead.priority,
        ownerLabel(lead.ownerId, ownerName), lead.nextFollowUp,
      ]),
    ]);
  }

  if (kind === "clients") {
    return (
      <div className={styles.content}>
        <div className={styles.pageIntro}>
          <p>Shared company and contact records, linked to converted leads where available.</p>
          {!readOnly && <button type="button" className={styles.primaryButton} onClick={() => openClient()}>＋ Add client</button>}
        </div>
        <section className={`${styles.panel} ${styles.listPanel}`}>
          <div className={styles.listToolbar}>
            <div className={styles.panelHeading}><div><h2>Clients <span className={styles.count}>{filteredClients.length}</span></h2><p>Search company, contact, phone, or email.</p></div></div>
            <div className={styles.filters}>
              <label className={styles.search}><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search clients…" aria-label="Search clients" /></label>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter clients"><option value="all">All relationship statuses</option><option>Active</option><option>Inactive</option></select>
            </div>
          </div>
          {!filteredClients.length ? <div className={styles.empty}><strong>No client records found</strong><p>Add a client or convert a lead to create one.</p></div> : (
            <div className={styles.tableWrap}><table className={styles.table}>
              <thead><tr><th>Client / Company</th><th>Primary contact</th><th>Country</th><th>Service category</th><th>Relationship BDE</th><th>Status</th>{!readOnly && <th>Action</th>}</tr></thead>
              <tbody>{filteredClients.map((client) => (
                <tr key={client.id}>
                  <td><strong>{client.company}</strong><small>{client.id}{client.website ? ` · ${client.website}` : ""}</small></td>
                  <td><strong>{client.contact}</strong><small>{client.email || client.phone}</small></td>
                  <td>{client.country}</td><td>{client.category}</td><td>{ownerLabel(client.ownerId, ownerName)}</td>
                  <td><span className={`${styles.pill} ${styles[`pill_${client.status}`]}`}>{client.status}</span></td>
                  {!readOnly && <td><div className={styles.rowActions}><button type="button" onClick={() => openClient(client)}>Edit</button>{role === "Admin" && <button type="button" className={styles.dangerAction} onClick={() => { setDeletingClient(client); setDeleteReason(""); }}>Delete</button>}</div></td>}
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
        <p className={styles.dataNote}>{role} view · Data is shared across the browser demo.</p>
        {formOpen && (
          <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="client-form-title">
              <div className={styles.modalHeading}><div><span>CLIENT MANAGEMENT</span><h2 id="client-form-title">{editingClient ? "Edit client" : "Add client"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button></div>
              <form className={styles.adminForm} onSubmit={saveClientForm}>
                <div className={styles.formColumns}>
                  <label>Company name<input required value={clientDraft.company} onChange={(event) => setClientDraft({ ...clientDraft, company: event.target.value })} /></label>
                  <label>Country<input required value={clientDraft.country} onChange={(event) => setClientDraft({ ...clientDraft, country: event.target.value })} /></label>
                  <label>Primary contact<input required value={clientDraft.contact} onChange={(event) => setClientDraft({ ...clientDraft, contact: event.target.value })} /></label>
                  <label>Service / business category<input value={clientDraft.category} onChange={(event) => setClientDraft({ ...clientDraft, category: event.target.value })} /></label>
                  <label>Email<input type="email" value={clientDraft.email} onChange={(event) => setClientDraft({ ...clientDraft, email: event.target.value })} /></label>
                  <label>Phone<input value={clientDraft.phone} onChange={(event) => setClientDraft({ ...clientDraft, phone: event.target.value })} /></label>
                  <label>Website<input value={clientDraft.website} onChange={(event) => setClientDraft({ ...clientDraft, website: event.target.value })} /></label>
                  <label>Relationship BDE<select value={clientDraft.ownerId} onChange={(event) => setClientDraft({ ...clientDraft, ownerId: event.target.value })}><option value="">Unassigned</option>{bdes.map((bde) => <option key={bde.id} value={bde.id}>{bde.name}</option>)}</select></label>
                </div>
                <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className={styles.primaryButton}>Save client</button></div>
              </form>
            </section>
          </div>
        )}
        {deletingClient && (
          <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setDeletingClient(null); }}>
            <section className={styles.modal} role="alertdialog" aria-modal="true" aria-labelledby="delete-client-title">
              <div className={styles.modalHeading}><div><span>SOFT DELETE · ADMIN</span><h2 id="delete-client-title">Move client to recycle bin?</h2></div><button type="button" aria-label="Close dialog" onClick={() => setDeletingClient(null)}>×</button></div>
              <p>{deletingClient.company} will be hidden from active client lists. Active related leads must be resolved first.</p>
              <form className={styles.adminForm} onSubmit={(event) => {
                event.preventDefault();
                if (softDeleteClient(deletingClient.id, deleteReason)) setDeletingClient(null);
              }}>
                <label>Reason for deletion<textarea required maxLength={500} value={deleteReason} onChange={(event) => setDeleteReason(event.target.value)} /></label>
                <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setDeletingClient(null)}>Cancel</button><button type="submit" className={styles.dangerButton}>Move to recycle bin</button></div>
              </form>
            </section>
          </div>
        )}
      </div>
    );
  }

  if (kind === "follow-ups") {
    return (
      <div className={styles.content}>
        <div className={styles.pageIntro}>
          <p>Track due, overdue, upcoming, completed, and cancelled business touchpoints.</p>
          {!readOnly && <button type="button" className={styles.primaryButton} onClick={() => openFollowUp()} disabled={!leads.length}>＋ Add follow-up</button>}
        </div>
        <section className={`${styles.panel} ${styles.listPanel}`}>
          <div className={styles.listToolbar}>
            <div className={styles.panelHeading}><div><h2>Follow-ups <span className={styles.count}>{filteredFollowUps.length}</span></h2><p>Times are shown in the configured Asia/Kolkata timezone.</p></div></div>
            <div className={styles.filters}>
              <label className={styles.search}><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search follow-ups…" aria-label="Search follow-ups" /></label>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter follow-ups"><option value="all">All follow-ups</option><option value="today">Due today</option><option value="overdue">Overdue</option><option value="upcoming">Upcoming</option><option>Planned</option><option>Completed</option><option>Rescheduled</option><option>Cancelled</option></select>
            </div>
          </div>
          {!filteredFollowUps.length ? <div className={styles.empty}><strong>No follow-ups found</strong><p>Schedule a touchpoint against a lead.</p></div> : (
            <div className={styles.tableWrap}><table className={styles.table}>
              <thead><tr><th>Date / time</th><th>Lead / Company</th><th>Channel</th><th>Details / outcome</th><th>Status</th>{!readOnly && <th>Action</th>}</tr></thead>
              <tbody>{filteredFollowUps.map((item) => {
                const lead = leads.find((candidate) => candidate.id === item.leadId);
                const overdue = isOpenFollowUp(item) && item.scheduledDate < today;
                return <tr key={item.id}>
                  <td><strong>{formatDate(item.scheduledDate)}</strong><small>{item.scheduledTime}{overdue ? " · Overdue" : ""}</small></td>
                  <td><strong>{lead?.company ?? "Deleted lead"}</strong><small>{lead?.name ?? item.leadId}</small></td>
                  <td>{item.channel}</td><td><span>{item.notes}</span>{item.outcome && <small>Outcome: {item.outcome}</small>}</td>
                  <td><span className={styles.followUpStatus} data-status={statusStyle(item.status)}>{item.status}</span></td>
                  {!readOnly && <td><button type="button" className={styles.rowActionButton} onClick={() => openFollowUp(item)}>Update</button></td>}
                </tr>;
              })}</tbody>
            </table></div>
          )}
        </section>
        {formOpen && (
          <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="follow-up-form-title">
              <div className={styles.modalHeading}><div><span>FOLLOW-UP MANAGEMENT</span><h2 id="follow-up-form-title">{editingFollowUp ? "Update follow-up" : "Add follow-up"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button></div>
              <form className={styles.adminForm} onSubmit={saveFollowUpForm}>
                <label>Related lead<select required value={followUpDraft.leadId} onChange={(event) => setFollowUpDraft({ ...followUpDraft, leadId: event.target.value })}><option value="">Select a lead</option>{leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.company} · {lead.name}</option>)}</select></label>
                <div className={styles.formColumns}>
                  <label>Date<input required type="date" value={followUpDraft.scheduledDate} onChange={(event) => setFollowUpDraft({ ...followUpDraft, scheduledDate: event.target.value })} /></label>
                  <label>Time<input required type="time" value={followUpDraft.scheduledTime} onChange={(event) => setFollowUpDraft({ ...followUpDraft, scheduledTime: event.target.value })} /></label>
                  <label>Channel<select value={followUpDraft.channel} onChange={(event) => setFollowUpDraft({ ...followUpDraft, channel: event.target.value as FollowUpChannel })}>{["Phone Call", "WhatsApp", "Email", "Meeting", "LinkedIn", "Other"].map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label>Status<select value={followUpDraft.status} onChange={(event) => setFollowUpDraft({ ...followUpDraft, status: event.target.value as FollowUpStatus })}>{["Planned", "Completed", "Rescheduled", "Cancelled"].map((item) => <option key={item}>{item}</option>)}</select></label>
                </div>
                <label>Follow-up details<textarea required maxLength={1000} rows={3} value={followUpDraft.notes} onChange={(event) => setFollowUpDraft({ ...followUpDraft, notes: event.target.value })} /></label>
                <label>Outcome<textarea maxLength={1000} rows={2} value={followUpDraft.outcome} onChange={(event) => setFollowUpDraft({ ...followUpDraft, outcome: event.target.value })} /></label>
                <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className={styles.primaryButton}>Save follow-up</button></div>
              </form>
            </section>
          </div>
        )}
      </div>
    );
  }

  if (kind === "quotations") {
    return (
      <div className={styles.content}>
        <div className={styles.pageIntro}>
          <p>Manage quotation status and value. Quoted pipeline is not revenue.</p>
          {!readOnly && <button type="button" className={styles.primaryButton} onClick={() => openQuotation()} disabled={!leads.length}>＋ Create quotation</button>}
        </div>
        <section className={`${styles.panel} ${styles.listPanel}`}>
          <div className={styles.listToolbar}>
            <div className={styles.panelHeading}><div><h2>Quotations <span className={styles.count}>{filteredQuotations.length}</span></h2><p>Updates to sent quotations require a separate revision.</p></div></div>
            <div className={styles.filters}>
              <label className={styles.search}><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search quotations…" aria-label="Search quotations" /></label>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter quotations"><option value="all">All statuses</option>{["Draft", "Ready", "Sent", "Revision Requested", "Accepted", "Rejected", "Expired"].map((item) => <option key={item}>{item}</option>)}</select>
            </div>
          </div>
          {!filteredQuotations.length ? <div className={styles.empty}><strong>No quotations found</strong><p>Create a quotation linked to a lead.</p></div> : (
            <div className={styles.tableWrap}><table className={styles.table}>
              <thead><tr><th>Quotation</th><th>Customer / lead</th><th>Quoted pipeline</th><th>Validity</th><th>Status</th><th>Updated</th>{!readOnly && <th>Actions</th>}</tr></thead>
              <tbody>{filteredQuotations.map((quote) => {
                const lead = leads.find((candidate) => candidate.id === quote.leadId);
                return <tr key={quote.id}>
                  <td><strong>{quote.id} · Rev {quote.revision}</strong><small>{quote.title}</small></td>
                  <td><strong>{lead?.company ?? "Deleted lead"}</strong><small>{lead?.name ?? quote.leadId}</small></td>
                  <td>{new Intl.NumberFormat("en-IN", { style: "currency", currency: quote.currency, maximumFractionDigits: 2 }).format(quote.total)}</td>
                  <td>{formatDate(quote.validUntil)}</td>
                  <td><span className={styles.followUpStatus} data-status={statusStyle(quote.status)}>{quote.status}</span></td>
                  <td>{formatDate(quote.updatedAt)}</td>
                  {!readOnly && <td><div className={styles.rowActions}>
                    {quote.status !== "Sent" && quote.status !== "Accepted" && <button type="button" onClick={() => openQuotation(quote)}>Edit</button>}
                    <button type="button" onClick={() => setPrintQuotation(quote)}>Print</button>
                    <button type="button" onClick={() => createRevision(quote)}>New revision</button>
                  </div></td>}
                </tr>;
              })}</tbody>
            </table></div>
          )}
        </section>
        {formOpen && (
          <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="quotation-form-title">
              <div className={styles.modalHeading}><div><span>QUOTATION MANAGEMENT</span><h2 id="quotation-form-title">{editingQuotation ? "Edit quotation draft" : "Create quotation"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button></div>
              <form className={styles.adminForm} onSubmit={saveQuotationForm}>
                <label>Related lead<select required value={quotationDraft.leadId} onChange={(event) => setQuotationDraft({ ...quotationDraft, leadId: event.target.value })}><option value="">Select a lead</option>{leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.company} · {lead.name}</option>)}</select></label>
                <label>Quotation title<input required maxLength={120} value={quotationDraft.title} onChange={(event) => setQuotationDraft({ ...quotationDraft, title: event.target.value })} /></label>
                <div className={styles.formColumns}>
                  <label>Quoted total<input required min="0" step="0.01" type="number" value={quotationDraft.total} onChange={(event) => setQuotationDraft({ ...quotationDraft, total: Number(event.target.value) })} /></label>
                  <label>Currency<select value={quotationDraft.currency} onChange={(event) => setQuotationDraft({ ...quotationDraft, currency: event.target.value })}>{["INR", "USD", "EUR", "GBP"].map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label>Valid until<input required type="date" value={quotationDraft.validUntil} onChange={(event) => setQuotationDraft({ ...quotationDraft, validUntil: event.target.value })} /></label>
                  <label>Status<select value={quotationDraft.status} onChange={(event) => setQuotationDraft({ ...quotationDraft, status: event.target.value as QuotationDraft["status"] })}>{["Draft", "Ready", "Sent", "Revision Requested", "Accepted", "Rejected", "Expired"].map((item) => <option key={item}>{item}</option>)}</select></label>
                </div>
                <p className={styles.formHint}>This lightweight prototype records the quotation summary only; configure line items, tax, terms, and approved company details before production.</p>
                <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className={styles.primaryButton}>Save quotation</button></div>
              </form>
            </section>
          </div>
        )}
        {printQuotation && (
          <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setPrintQuotation(null); }}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="print-quote-title">
              <div className={styles.modalHeading}><div><span>QUOTATION PREVIEW · {printQuotation.id}</span><h2 id="print-quote-title">{printQuotation.title}</h2></div><button type="button" aria-label="Close preview" onClick={() => setPrintQuotation(null)}>×</button></div>
              <div className={styles.details}>
                <div><span>Customer</span><strong>{leads.find((lead) => lead.id === printQuotation.leadId)?.company ?? "Customer"}</strong></div>
                <div><span>Revision</span><strong>{printQuotation.revision}</strong></div>
                <div><span>Quoted pipeline</span><strong>{new Intl.NumberFormat("en-IN", { style: "currency", currency: printQuotation.currency }).format(printQuotation.total)}</strong></div>
                <div><span>Validity</span><strong>{formatDate(printQuotation.validUntil)}</strong></div>
              </div>
              <p className={styles.formHint}>Use your browser’s Print dialog and choose “Save as PDF”. This preview is a summary, not a final approved quotation template.</p>
              <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setPrintQuotation(null)}>Close</button><button type="button" className={styles.primaryButton} onClick={() => window.print()}>Print / Save PDF</button></div>
            </section>
          </div>
        )}
      </div>
    );
  }

  const statusTotals = new Map<string, number>();
  const sourceTotals = new Map<string, number>();
  const serviceTotals = new Map<string, number>();
  for (const lead of reportLeads) {
    statusTotals.set(lead.status, (statusTotals.get(lead.status) ?? 0) + 1);
    sourceTotals.set(lead.source || "Unspecified", (sourceTotals.get(lead.source || "Unspecified") ?? 0) + 1);
    serviceTotals.set(lead.service || "Unspecified", (serviceTotals.get(lead.service || "Unspecified") ?? 0) + 1);
  }
  const newLeadCount = reportLeads.filter((lead) => lead.status === "New Lead").length;
  const wonCount = reportLeads.filter((lead) => lead.status === "Converted/Won").length;
  const lostCount = reportLeads.filter((lead) => lead.status === "Lost").length;
  const existingCount = reportLeads.length - newLeadCount;
  const pendingCount = reportLeads.length - wonCount - lostCount;
  const conversionRate = reportLeads.length ? (wonCount / reportLeads.length) * 100 : 0;
  const reportLeadIds = new Set(reportLeads.map((lead) => lead.id));
  const cohortFollowUps = followUps.filter((item) => reportLeadIds.has(item.leadId));
  const dueTodayCount = cohortFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate === today).length;
  const overdueCount = cohortFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate < today).length;
  const upcomingCount = cohortFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate > today).length;
  const completedCount = cohortFollowUps.filter((item) => item.status === "Completed").length;
  const activeQuotes = quotations.filter((item) => reportLeadIds.has(item.leadId) && ["Draft", "Ready", "Sent", "Revision Requested"].includes(item.status));
  const quotedPipeline = activeQuotes.reduce((sum, item) => sum + item.total, 0);
  const followUpRows = [...cohortFollowUps]
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.scheduledTime.localeCompare(b.scheduledTime))
    .filter((item) => isOpenFollowUp(item))
    .slice(0, 4);
  const performanceRows = bdes.map((bde) => {
    const bdeLeads = reportLeads.filter((lead) => lead.ownerId === bde.id);
    const converted = bdeLeads.filter((lead) => lead.status === "Converted/Won").length;
    return {
      id: bde.id,
      name: bde.name,
      total: bdeLeads.length,
      converted,
      rate: bdeLeads.length ? (converted / bdeLeads.length) * 100 : 0,
    };
  });
  const unassignedLeads = reportLeads.filter((lead) => !lead.ownerId);
  if (unassignedLeads.length) {
    const converted = unassignedLeads.filter((lead) => lead.status === "Converted/Won").length;
    performanceRows.push({
      id: "unassigned",
      name: "Unassigned",
      total: unassignedLeads.length,
      converted,
      rate: (converted / unassignedLeads.length) * 100,
    });
  }
  const monthlyEnd = new Date(`${today}T12:00:00`);
  const monthlyLeadCounts = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(monthlyEnd.getFullYear(), monthlyEnd.getMonth() - 11 + index, 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date),
      count: 0,
    };
  });
  for (const lead of reportLeads) {
    const key = lead.submittedAt.slice(0, 7);
    const month = monthlyLeadCounts.find((item) => item.key === key);
    if (month) month.count += 1;
  }
  const currentWeekStart = new Date(`${today}T12:00:00`);
  currentWeekStart.setDate(currentWeekStart.getDate() - ((currentWeekStart.getDay() + 6) % 7));
  const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const weeklyLeadCounts = Array.from({ length: 8 }, (_, index) => {
    const start = new Date(currentWeekStart);
    start.setDate(start.getDate() - (7 - index) * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return {
      key: dateKey(start),
      label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(start),
      rangeLabel: `${dateKey(start)} to ${dateKey(end)}`,
      count: 0,
    };
  });
  for (const lead of reportLeads) {
    const submitted = new Date(`${lead.submittedAt.slice(0, 10)}T12:00:00`);
    if (Number.isNaN(submitted.getTime())) continue;
    submitted.setDate(submitted.getDate() - ((submitted.getDay() + 6) % 7));
    const week = weeklyLeadCounts.find((item) => item.key === dateKey(submitted));
    if (week) week.count += 1;
  }
  const chartData = reportRange === "monthly"
    ? monthlyLeadCounts.map((item) => ({ ...item, title: `${item.label}: ${item.count} leads` }))
    : weeklyLeadCounts.map((item) => ({ ...item, title: `${item.rangeLabel}: ${item.count} leads` }));
  const maxChartLeads = Math.max(1, ...chartData.map((item) => item.count));

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}><p>{role === "CEO/MD" ? "Organisation pipeline reporting; quoted values are not revenue." : "Operational pipeline reporting for the currently filtered leads."}</p><button type="button" className={styles.secondaryButton} onClick={downloadReport} disabled={!reportLeads.length}>↓ Export CSV</button></div>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><h2>Pipeline filters</h2><p>All summaries and CSV rows use this filtered lead cohort. Dates use lead creation date.</p></div></div>
        <div className={styles.filters}>
          <label className={styles.search}><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company, source, service…" aria-label="Search report leads" /></label>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter report by status"><option value="all">All statuses</option>{[...new Set(leads.map((lead) => lead.status))].map((item) => <option key={item}>{item}</option>)}</select>
          {!readOnly && <select value={reportBdeFilter} onChange={(event) => setReportBdeFilter(event.target.value)} aria-label="Filter report by BDE"><option value="all">All BDEs</option>{bdes.map((bde) => <option key={bde.id} value={bde.id}>{bde.name}</option>)}</select>}
          <label className={styles.dateFilter}>From<input type="date" value={reportFromDate} onChange={(event) => setReportFromDate(event.target.value)} /></label>
          <label className={styles.dateFilter}>To<input type="date" value={reportToDate} onChange={(event) => setReportToDate(event.target.value)} /></label>
          {(reportFromDate || reportToDate || statusFilter !== "all" || reportBdeFilter !== "all" || query) && <button type="button" className={styles.secondaryButton} onClick={() => {
            setQuery(""); setStatusFilter("all"); setReportBdeFilter("all"); setReportFromDate(""); setReportToDate("");
          }}>Clear filters</button>}
        </div>
      </section>
      <ReminderCenter role={role} />
      <section className={styles.analyticsMetrics} aria-label="Lead analytics metrics">
        <div className={`${styles.analyticsMetric} ${styles.metricTotal}`}><span className={styles.reportMetricIcon}>▤</span><span className={styles.reportMetricLabel}>Total leads</span><strong>{reportLeads.length}</strong><small>In the selected cohort</small></div>
        <div className={`${styles.analyticsMetric} ${styles.metricNew}`}><span className={styles.reportMetricIcon}>✦</span><span className={styles.reportMetricLabel}>New leads</span><strong>{newLeadCount}</strong><small>Awaiting first contact</small></div>
        <div className={`${styles.analyticsMetric} ${styles.metricExisting}`}><span className={styles.reportMetricIcon}>↗</span><span className={styles.reportMetricLabel}>Existing leads</span><strong>{existingCount}</strong><small>Beyond the new-lead stage</small></div>
        <div className={`${styles.analyticsMetric} ${styles.metricConverted}`}><span className={styles.reportMetricIcon}>✓</span><span className={styles.reportMetricLabel}>Converted leads</span><strong>{wonCount}</strong><small>Successfully won</small></div>
        <div className={`${styles.analyticsMetric} ${styles.metricPending}`}><span className={styles.reportMetricIcon}>◷</span><span className={styles.reportMetricLabel}>Pending leads</span><strong>{pendingCount}</strong><small>Still in progress</small></div>
        <div className={`${styles.analyticsMetric} ${styles.metricLost}`}><span className={styles.reportMetricIcon}>↘</span><span className={styles.reportMetricLabel}>Lost leads</span><strong>{lostCount}</strong><small>Closed without conversion</small></div>
      </section>
      <section className={styles.analyticsTopGrid}>
        <div className={`${styles.panel} ${styles.analyticsChartPanel}`}>
          <div className={styles.analyticsPanelHeading}>
            <div className={styles.panelHeading}><div><h2>Lead reports</h2><p>Lead volume across the last {reportRange === "monthly" ? "12 months" : "8 weeks"}</p></div></div>
            <div className={styles.chartToggle} role="group" aria-label="Lead report period">
              <button type="button" className={reportRange === "weekly" ? styles.chartToggleActive : ""} aria-pressed={reportRange === "weekly"} onClick={() => setReportRange("weekly")}>Weekly</button>
              <button type="button" className={reportRange === "monthly" ? styles.chartToggleActive : ""} aria-pressed={reportRange === "monthly"} onClick={() => setReportRange("monthly")}>Monthly</button>
            </div>
          </div>
          <div className={`${styles.analyticsBarChart} ${reportRange === "weekly" ? styles.weeklyBarChart : ""}`} role="img" aria-label={`${reportRange} lead report showing ${chartData.reduce((sum, item) => sum + item.count, 0)} leads`}>
            <div className={styles.analyticsChartAxis}><span>{maxChartLeads}</span><span>{Math.ceil(maxChartLeads / 2)}</span><span>0</span></div>
            {chartData.map((item) => (
              <div className={styles.analyticsBarGroup} key={item.key} title={item.title}>
                <strong>{item.count || ""}</strong>
                <i className={styles.analyticsBar} style={{ height: `${item.count ? Math.max((item.count / maxChartLeads) * 100, 5) : 0}%` }} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className={styles.chartFooter}><span><i /> Leads captured</span><strong>{reportLeads.length} total</strong></div>
        </div>
        <div className={`${styles.panel} ${styles.followUpAnalytics}`}>
          <div className={styles.panelHeading}><div><h2>Follow-ups overview</h2><p>Touchpoints linked to this lead cohort</p></div></div>
          <div className={styles.followUpStats}>
            <div className={styles.followUpStat}><span>Due today</span><strong>{dueTodayCount}</strong></div>
            <div className={styles.followUpStat}><span>Overdue</span><strong>{overdueCount}</strong></div>
            <div className={styles.followUpStat}><span>Upcoming</span><strong>{upcomingCount}</strong></div>
            <div className={styles.followUpStat}><span>Completed</span><strong>{completedCount}</strong></div>
          </div>
          <div className={styles.followUpListHeading}><span>Next open touchpoints</span><strong>{followUpRows.length}</strong></div>
          {followUpRows.length ? <div className={styles.analyticsFollowUpList}>
            {followUpRows.map((item) => {
              const lead = leads.find((candidate) => candidate.id === item.leadId);
              const overdue = item.scheduledDate < today;
              return <div className={styles.analyticsFollowUpRow} key={item.id}>
                <span className={overdue ? styles.followUpAlertDot : styles.followUpPlannedDot} />
                <span className={styles.analyticsFollowUpName}><strong>{lead?.company ?? "Deleted lead"}</strong><small>{item.channel} · {item.scheduledTime}</small></span>
                <span className={overdue ? styles.followUpOverdue : styles.followUpDate}>{formatDate(item.scheduledDate)}</span>
              </div>;
            })}
          </div> : <p className={styles.emptyInline}>No open follow-ups for this cohort.</p>}
        </div>
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><h2>BDE performance analytics</h2><p>Lead ownership, wins, and conversion rate by business development executive</p></div></div>
        {performanceRows.some((item) => item.total) ? (
          <div className={styles.performanceGrid}>
            {performanceRows.filter((item) => item.total).map((item, index) => (
              <article className={styles.performanceCard} key={item.id}>
                <div className={styles.performanceHeader}><span className={`${styles.performanceAvatar} ${styles[`performanceColor${index % 4}`]}`}>{item.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span><span className={styles.performanceName}>{item.name}</span><strong>{item.rate.toFixed(1)}%</strong></div>
                <div className={styles.performanceTrack} role="img" aria-label={`${item.name}: ${item.converted} converted from ${item.total} leads`}>
                  <i className={`${styles.performanceFill} ${styles[`performanceFill${index % 4}`]}`} style={{ width: `${item.rate}%` }} />
                </div>
                <div className={styles.performanceMeta}><span>{item.total} leads</span><span>{item.converted} converted</span></div>
              </article>
            ))}
          </div>
        ) : <p className={styles.emptyInline}>No BDE performance data matches the current filters.</p>}
      </section>
      <section className={styles.analyticsBottomGrid}>
        <div className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Lead conversion rate</h2><p>Converted leads as a share of the selected cohort</p></div></div>
          <div className={styles.conversionContent}>
            <div className={styles.conversionRing} role="img" aria-label={`${conversionRate.toFixed(1)} percent lead conversion rate`} style={{ background: `conic-gradient(#39aa86 ${conversionRate}%, #e8edf4 0)` }}>
              <div><strong>{conversionRate.toFixed(1)}%</strong><span>conversion</span></div>
            </div>
            <div className={styles.conversionDetails}>
              <div><span className={styles.conversionLegendWon} /><span>Converted / Won</span><strong>{wonCount}</strong></div>
              <div><span className={styles.conversionLegendPending} /><span>Pending</span><strong>{pendingCount}</strong></div>
              <div><span className={styles.conversionLegendLost} /><span>Lost</span><strong>{lostCount}</strong></div>
              <small>Rate = converted leads ÷ total leads</small>
            </div>
          </div>
        </div>
        <div className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Lead pipeline</h2><p>Current filtered lead distribution by status</p></div></div>
          <div className={styles.pipelineAnalyticsList}>
            {[...statusTotals].sort((a, b) => b[1] - a[1]).map(([name, count], index) => (
              <div className={styles.pipelineAnalyticsRow} key={name}>
                <span className={`${styles.pipelineAnalyticsDot} ${styles[`pipelineAnalyticsColor${index % 5}`]}`} />
                <span>{name}</span>
                <span className={styles.pipelineAnalyticsTrack}><i className={styles[`pipelineAnalyticsFill${index % 5}`]} style={{ width: `${Math.max((count / Math.max(reportLeads.length, 1)) * 100, 2)}%` }} /></span>
                <strong>{count}</strong>
              </div>
            ))}
            {!statusTotals.size && <p className={styles.emptyInline}>No report data matches.</p>}
          </div>
        </div>
      </section>
      <section className={styles.analyticsBreakdownGrid}>
        {[["By source", sourceTotals], ["By service", serviceTotals]].map(([label, counts]) => (
          <div className={`${styles.panel} ${styles.dashboardPanel}`} key={label as string}>
            <div className={styles.panelHeading}><div><h2>{label as string}</h2><p>{reportLeads.length} matching leads</p></div></div>
            <div className={styles.statusList}>{[...(counts as Map<string, number>)].sort((a, b) => b[1] - a[1]).map(([name, count]) => (
              <div className={styles.statusRow} key={name}><i className={styles.statusDot} /><span>{name}</span><span className={styles.progress}><i style={{ width: `${Math.max((count / Math.max(reportLeads.length, 1)) * 100, 4)}%` }} /></span><strong>{count}</strong></div>
            ))}{!(counts as Map<string, number>).size && <p className={styles.emptyInline}>No report data matches.</p>}</div>
          </div>
        ))}
        <div className={`${styles.panel} ${styles.quotedPipelinePanel}`}>
          <div className={styles.panelHeading}><div><h2>Quoted pipeline</h2><p>Open quotations · not revenue</p></div></div>
          <strong>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 }).format(quotedPipeline)}</strong>
          <small>{activeQuotes.length} active quotations across the workspace</small>
        </div>
      </section>
      <LeadActivityFeed events={activity} leadsHref={role === "BDE" ? "/bde/leads" : role === "CEO/MD" ? "/ceo/leads" : "/admin/leads"} role={role} />
    </div>
  );
}
