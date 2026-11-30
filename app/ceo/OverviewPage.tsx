"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAdmin } from "../admin/AdminProvider";
import { formatDate, statusStyle } from "../admin/admin-data";
import { getToday, isOpenFollowUp } from "../bde/bde-data";
import LeadActivityFeed from "../shared/LeadActivityFeed";
import ReminderCenter from "../shared/ReminderCenter";
import styles from "../admin/admin.module.css";

function countBy(rows: string[]) {
  const counts = new Map<string, number>();
  for (const value of rows) counts.set(value || "Unspecified", (counts.get(value || "Unspecified") ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export default function CeoOverviewPage() {
  const { leads, clients, followUps, quotations, bdes, ownerName, activity } = useAdmin();
  const [service, setService] = useState("all");
  const [source, setSource] = useState("all");
  const [country, setCountry] = useState("all");
  const [owner, setOwner] = useState("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const today = getToday();

  const filtered = useMemo(() => leads.filter((lead) => {
    const date = lead.submittedAt.slice(0, 10);
    return (service === "all" || lead.service === service)
      && (source === "all" || lead.source === source)
      && (country === "all" || (lead.country || "India") === country)
      && (owner === "all" || lead.ownerId === owner)
      && (status === "all" || lead.status === status)
      && (priority === "all" || lead.priority === priority)
      && (!fromDate || date >= fromDate)
      && (!toDate || date <= toDate);
  }), [country, fromDate, leads, owner, priority, service, source, status, toDate]);

  const ids = new Set(filtered.map((lead) => lead.id));
  const filteredFollowUps = followUps.filter((item) => ids.has(item.leadId) && isOpenFollowUp(item));
  const dueToday = filteredFollowUps.filter((item) => item.scheduledDate === today).length;
  const overdue = filteredFollowUps.filter((item) => item.scheduledDate < today).length;
  const quotes = quotations.filter((item) => ids.has(item.leadId) && !["Rejected", "Expired"].includes(item.status));
  const quoteTotal = quotes.reduce((sum, quote) => sum + quote.total, 0);
  const newLeads = filtered.filter((lead) => {
    const date = lead.submittedAt.slice(0, 10);
    return date >= (fromDate || today) && date <= (toDate || today);
  }).length;
  const statusCounts = countBy(filtered.map((lead) => lead.status));
  const sourceCounts = countBy(filtered.map((lead) => lead.source));
  const serviceCounts = countBy(filtered.map((lead) => lead.service));
  const ownerCounts = countBy(filtered.map((lead) => ownerName(lead.ownerId) || "Unassigned"));
  const latest = [...filtered].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 6);
  const maxCount = Math.max(1, ...statusCounts.map(([, value]) => value));

  const filterOptions = [
    { label: "Service", value: service, set: setService, options: [...new Set(leads.map((lead) => lead.service).filter(Boolean))] },
    { label: "Source", value: source, set: setSource, options: [...new Set(leads.map((lead) => lead.source).filter(Boolean))] },
    { label: "Country", value: country, set: setCountry, options: [...new Set(leads.map((lead) => lead.country || "India"))] },
    { label: "Assigned BDE", value: owner, set: setOwner, options: bdes.map((bde) => bde.name), ids: bdes.map((bde) => bde.id) },
    { label: "Status", value: status, set: setStatus, options: [...new Set(leads.map((lead) => lead.status))] },
    { label: "Priority", value: priority, set: setPriority, options: [...new Set(leads.map((lead) => lead.priority))] },
  ];

  const metrics = [
    { label: "Active leads", value: filtered.filter((lead) => !["Converted/Won", "Lost"].includes(lead.status)).length, href: "/ceo/leads" },
    { label: "New in selected period", value: newLeads, href: "/ceo/leads" },
    { label: "Clients", value: clients.length, href: "/ceo/clients" },
    { label: "Converted / won", value: filtered.filter((lead) => lead.status === "Converted/Won").length, href: "/ceo/leads?status=Converted%2FWon" },
    { label: "Follow-ups due today", value: dueToday, href: "/ceo/follow-ups" },
    { label: "Overdue follow-ups", value: overdue, href: "/ceo/follow-ups" },
  ];

  return (
    <div className={styles.content}>
      <section className={styles.dashboardWelcome}>
        <div><span className={styles.heroEyebrow}>SIVION CRM · LEADERSHIP VIEW</span><h2>Executive pipeline overview</h2><p>Organisation-wide pipeline visibility. Quotation value is not revenue.</p></div>
        <Link href="/ceo/reports" className={styles.primaryButton}>Open reports <span>→</span></Link>
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><h2>Dashboard filters</h2><p>Date basis: lead creation date · times are interpreted in Asia/Kolkata.</p></div></div>
        <div className={styles.filters}>
          {filterOptions.map((filter) => (
            <select key={filter.label} aria-label={`Filter by ${filter.label.toLowerCase()}`} value={filter.value} onChange={(event) => {
              const next = event.target.value;
              if (filter.label === "Assigned BDE") filter.set(next === "all" ? "all" : bdes.find((bde) => bde.name === next)?.id ?? "all");
              else filter.set(next);
            }}>
              <option value="all">All {filter.label.toLowerCase()}</option>
              {filter.options.map((option, index) => <option key={option} value={filter.label === "Assigned BDE" ? filter.ids?.[index] : option}>{option}</option>)}
            </select>
          ))}
          <label className={styles.dateFilter}>From<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label>
          <label className={styles.dateFilter}>To<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></label>
          <button type="button" className={styles.secondaryButton} onClick={() => {
            setService("all"); setSource("all"); setCountry("all"); setOwner("all"); setStatus("all"); setPriority("all"); setFromDate(""); setToDate("");
          }}>Clear filters</button>
        </div>
      </section>
      <section className={styles.metrics} aria-label="Executive metrics">
        {metrics.map((metric, index) => (
          <Link className={styles.metric} href={metric.href} key={metric.label}>
            <span className={`${styles.metricIcon} ${[styles.blue, styles.purple, styles.green, styles.green, styles.amber, styles.red][index]}`}>{String(index + 1).padStart(2, "0")}</span>
            <span className={styles.metricLabel}>{metric.label}</span><strong>{metric.value}</strong><small>Filtered records <span>→</span></small>
          </Link>
        ))}
      </section>
      <ReminderCenter role="CEO/MD" />
      <section className={styles.dashboardGrid}>
        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}><div><h2>Leads by current status</h2><p>{filtered.length} in the selected cohort</p></div><Link href="/ceo/leads" className={styles.textButton}>View leads →</Link></div>
          <div className={styles.statusList}>
            {statusCounts.map(([label, total]) => <Link href={`/ceo/leads?status=${encodeURIComponent(label)}`} className={styles.statusRow} key={label}>
              <i className={`${styles.statusDot} ${styles[`dot_${statusStyle(label)}`] || ""}`} /><span>{label}</span>
              <span className={styles.progress}><i style={{ width: `${Math.max((total / maxCount) * 100, 4)}%` }} /></span><strong>{total}</strong>
            </Link>)}
            {!filtered.length && <p className={styles.emptyInline}>No leads match the selected filters.</p>}
          </div>
        </div>
        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}><div><h2>Quoted pipeline</h2><p>Current quotations linked to the filtered leads</p></div><Link href="/ceo/quotations" className={styles.textButton}>View quotes →</Link></div>
          <div className={styles.quotedValue}>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 }).format(quoteTotal)}</div>
          <p className={styles.quotedNote}>Not revenue · {quotes.length} current quotation records</p>
          <div className={styles.sourceList}>
            {sourceCounts.slice(0, 5).map(([label, total], index) => <div className={styles.sourceRow} key={label}>
              <div><span>{label}</span><strong>{total}</strong></div><span className={styles.progress}><i className={styles[`sourceColor${index}`]} style={{ width: `${Math.max((total / Math.max(filtered.length, 1)) * 100, 4)}%` }} /></span>
            </div>)}
          </div>
        </div>
      </section>
      <section className={styles.dashboardGrid}>
        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}><div><h2>Service demand</h2><p>Lead count by service interest</p></div></div>
          <div className={styles.sourceList}>{serviceCounts.map(([label, total], index) => <div className={styles.sourceRow} key={label}>
            <div><span>{label}</span><strong>{total}</strong></div><span className={styles.progress}><i className={styles[`sourceColor${index % 5}`]} style={{ width: `${Math.max((total / Math.max(filtered.length, 1)) * 100, 4)}%` }} /></span>
          </div>)}</div>
        </div>
        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}><div><h2>Pipeline by BDE</h2><p>Current assignment, not individual revenue</p></div></div>
          <div className={styles.sourceList}>{ownerCounts.map(([label, total], index) => <div className={styles.sourceRow} key={label}>
            <div><span>{label}</span><strong>{total}</strong></div><span className={styles.progress}><i className={styles[`sourceColor${index % 5}`]} style={{ width: `${Math.max((total / Math.max(filtered.length, 1)) * 100, 4)}%` }} /></span>
          </div>)}</div>
        </div>
      </section>
      <section className={`${styles.panel} ${styles.recentPanel}`}>
        <div className={styles.panelHeading}><div><h2>Recently captured leads</h2><p>Current filtered lead cohort</p></div><Link href="/ceo/leads" className={styles.textButton}>All leads →</Link></div>
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th>Lead / Company</th><th>Service</th><th>Source</th><th>Generated by</th><th>Assigned BDE</th><th>Status</th></tr></thead>
          <tbody>{latest.map((lead) => <tr key={lead.id}>
            <td><strong>{lead.company}</strong><small>{lead.name} · {lead.id}</small></td><td>{lead.service}</td><td>{lead.source}</td><td>{lead.generatedBy || "—"}</td><td>{ownerName(lead.ownerId) || "Unassigned"}</td>
            <td><span className={`${styles.pill} ${styles[`pill_${statusStyle(lead.status)}`] || ""}`}>{lead.status}</span><small>{formatDate(lead.submittedAt)}</small></td>
          </tr>)}</tbody>
        </table></div>
      </section>
      <LeadActivityFeed events={activity} leadsHref="/ceo/leads" role="CEO/MD" />
    </div>
  );
}
