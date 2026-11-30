import Link from "next/link";
import { useState } from "react";
import type { ActivityEvent } from "../admin/admin-data";
import { formatDate, leadStatuses } from "../admin/admin-data";
import { useAdmin } from "../admin/AdminProvider";
import { currentBdeId } from "../bde/bde-data";
import styles from "../admin/admin.module.css";

export default function LeadActivityFeed({
  events,
  leadsHref,
  role = "Admin",
}: {
  events: ActivityEvent[];
  leadsHref: string;
  role?: "Admin" | "CEO/MD" | "BDE";
}) {
  const { leads, bdes } = useAdmin();
  const [bdeFilter, setBdeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const scopeLeadIds = new Set(leads.filter((lead) => lead.ownerId === currentBdeId).map((lead) => lead.id));

  function activityType(event: ActivityEvent) {
    const text = `${event.title} ${event.detail}`.toLowerCase();
    if (/meeting/.test(text)) return "Meeting";
    if (/follow-up/.test(text)) return "Follow-up";
    if (/communication|phone call|whatsapp|email|linkedin/.test(text)) return "Communication";
    if (/new lead|enquiry received/.test(text)) return "New lead";
    if (/converted|closed|status changed|updated to/.test(text)) return "Status change";
    return "Other";
  }

  const visibleEvents = events.filter((event) => {
    if (role === "BDE" && event.bdeId !== currentBdeId && (!event.leadId || !scopeLeadIds.has(event.leadId))) return false;
    if (bdeFilter !== "all" && event.bdeId !== bdeFilter) return false;
    const eventLead = leads.find((lead) => lead.id === event.leadId);
    if (statusFilter !== "all" && eventLead?.status !== statusFilter) return false;
    if (typeFilter !== "all" && activityType(event) !== typeFilter) return false;
    const date = event.time.slice(0, 10);
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
  }).sort((a, b) => b.time.localeCompare(a.time));

  return (
    <section className={`${styles.panel} ${styles.dashboardPanel}`}>
      <div className={styles.activityHeading}>
        <div className={styles.panelHeading}>
          <div><h2>BDE lead activity</h2><p>{visibleEvents.length} matching activities · {role === "BDE" ? "assigned lead activity" : "shared with Admin and MD"}</p></div>
        </div>
        <div className={styles.activityFilters}>
          {role !== "BDE" && (
            <select value={bdeFilter} onChange={(event) => setBdeFilter(event.target.value)} aria-label="Filter activity by BDE">
              <option value="all">All BDEs</option>{bdes.map((bde) => <option key={bde.id} value={bde.id}>{bde.name}</option>)}
            </select>
          )}
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter activity by current lead status">
            <option value="all">All lead statuses</option>{leadStatuses.map((status) => <option key={status}>{status}</option>)}
          </select>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter activity by type">
            <option value="all">All activity types</option>
            {["New lead", "Status change", "Follow-up", "Communication", "Meeting", "Other"].map((type) => <option key={type}>{type}</option>)}
          </select>
          <label>From<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label>
          <label>To<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></label>
        </div>
      </div>
      <div className={styles.activityList}>
        {visibleEvents.map((event) => (
          <div className={styles.activityItem} key={event.id}>
            <i />
            <div>
              <strong>{event.title}<em>{activityType(event)}</em></strong>
              <span>{event.detail}</span>
              <small>{event.bdeName || "BDE not recorded"} · {formatDate(event.time, true) === "—" ? "Time not recorded" : formatDate(event.time, true)}</small>
            </div>
            {event.leadId && (
              <Link href={`${leadsHref}?search=${encodeURIComponent(event.leadId)}`}>{event.leadId}</Link>
            )}
          </div>
        ))}
        {!visibleEvents.length && <p className={styles.tableMuted}>No activity matches the selected filters.</p>}
      </div>
    </section>
  );
}
