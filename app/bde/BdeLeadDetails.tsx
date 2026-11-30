"use client";

import Link from "next/link";
import { formatDate, statusStyle } from "../admin/admin-data";
import { useBde } from "./BdeProvider";
import type { FollowUp } from "./bde-data";
import { formatShortDate, isOpenFollowUp, statuses } from "./bde-data";
import styles from "./bde.module.css";

export default function BdeLeadDetails({ id }: { id: string }) {
  const { leads, followUps, quotations, ownerName, updateLeadStatus, convertLead } = useBde();
  const lead = leads.find((item) => item.id === id);

  if (!lead) {
    return <div className={styles.content}><div className={`${styles.panel} ${styles.notFound}`}><strong>Lead not found</strong><p>This lead is not available in the demo workspace.</p><Link href="/bde/leads" className={styles.primaryButton}>Back to leads</Link></div></div>;
  }

  const owner = ownerName(lead.ownerId) || "Unassigned";
  const canUpdate = lead.status !== "Converted/Won";
  const history: FollowUp[] = followUps
    .filter((item) => item.leadId === lead.id)
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate) || b.scheduledTime.localeCompare(a.scheduledTime));
  const relatedQuotations = quotations.filter((quotation) => quotation.leadId === lead.id);

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p><Link href="/bde/leads" className={styles.textButton}>← Back to leads</Link><span className={styles.breadcrumbDivider}>/</span>{lead.id}</p>
        <span className={canUpdate ? styles.scopeTag : styles.readOnlyTag}>{canUpdate ? "Assigned to you" : "View only"}</span>
      </div>
      <section className={styles.detailHero}>
        <div className={styles.detailTitle}>
          <span className={styles.companyMark}>{lead.company.slice(0, 1)}</span>
          <div><span className={styles.eyebrow}>LEAD DETAILS · {lead.id}</span><h2>{lead.company}</h2><p>{lead.name} · {lead.service}</p></div>
        </div>
        <div className={styles.detailStatus}>
          <span className={styles.statusPill} data-status={statusStyle(lead.status)}>{lead.status}</span>
          {canUpdate ? (
            <label className={styles.statusEditor}>
              <span className={styles.srOnly}>Update lead status</span>
              <select aria-label="Update lead status" value={lead.status} onChange={(event) => updateLeadStatus(lead.id, event.target.value)}>{statuses.filter((status) => status !== "Converted/Won").map((status) => <option key={status}>{status}</option>)}</select>
            </label>
          ) : <span className={styles.readOnly}>Status changes are restricted</span>}
          {canUpdate && <button type="button" className={styles.primaryButton} onClick={() => convertLead(lead.id)}>Convert to client</button>}
        </div>
      </section>

      <div className={styles.detailGrid}>
        <div className={styles.detailMain}>
          <section className={styles.panel}>
            <div className={styles.panelHeading}><div><h2>Company & contact</h2><p>Lead profile information</p></div></div>
            <div className={styles.details}>
              <div><span>Company</span><strong>{lead.company || "—"}</strong></div>
              <div><span>Contact person</span><strong>{lead.name || "—"}</strong></div>
              <div><span>Email</span><a href={`mailto:${lead.email}`}>{lead.email || "—"}</a></div>
              <div><span>Phone</span><a href={`tel:${lead.phone}`}>{lead.phone || "—"}</a></div>
              <div><span>Lead source</span><strong>{lead.source || "—"}</strong></div>
              <div><span>Submitted</span><strong>{formatDate(lead.submittedAt, true)}</strong></div>
              <div><span>Assigned BDE</span><strong>{owner}</strong></div>
              <div><span>Priority</span><span className={`${styles.priorityPill} ${styles[`priority_${lead.priority.toLowerCase()}`] || ""}`}>{lead.priority}</span></div>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeading}><div><h2>Service requirements</h2><p>{lead.service}</p></div></div>
            <div className={styles.noteBox}><p>{lead.requirement || "No requirement details available."}</p></div>
            <div className={styles.responseBox}><span>Latest response</span><p>{lead.response || "No response recorded."}</p></div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeading}><div><h2>Follow-up history</h2><p>Scheduled touchpoints and recorded outcomes</p></div><Link href="/bde/follow-ups" className={styles.textButton}>Manage follow-ups →</Link></div>
            {!history.length ? <p className={styles.emptyInline}>No follow-up history for this lead.</p> : (
              <div className={styles.timeline}>
                {history.map((item) => (
                  <div className={styles.timelineItem} key={item.id}>
                    <i data-status={statusStyle(item.status)} />
                    <div className={styles.timelineContent}>
                      <div><strong>{item.channel} · {item.status}</strong><span>{formatShortDate(item.scheduledDate)} · {item.scheduledTime}</span></div>
                      <p>{item.notes}</p>
                      {item.outcome && <small>Outcome: {item.outcome}</small>}
                      {isOpenFollowUp(item) && <span className={styles.timelineState}>Planned</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className={styles.detailAside}>
          <section className={styles.panel}>
            <div className={styles.panelHeading}><div><h2>Lead summary</h2><p>At a glance</p></div></div>
            <div className={styles.summaryList}>
              <div><span>Lead status</span><strong>{lead.status}</strong></div>
              <div><span>Assigned BDE</span><strong>{owner}</strong></div>
              <div><span>Next follow-up</span><strong>{lead.nextFollowUp ? formatDate(lead.nextFollowUp) : "Not scheduled"}</strong></div>
              <div><span>Service</span><strong>{lead.service}</strong></div>
            </div>
          </section>
          <section className={styles.panel}>
            <div className={styles.panelHeading}><div><h2>Related quotations</h2><p>Quotation references linked to this lead</p></div></div>
            {!relatedQuotations.length ? <p className={styles.emptyInline}>No quotations linked to this lead.</p> : (
              <div className={styles.quoteList}>
                {relatedQuotations.map((quotation) => (
                  <div className={styles.quoteItem} key={quotation.id}>
                    <span className={styles.quoteIcon}>QT</span>
                    <div><strong>{quotation.title}</strong><small>{quotation.id} · Updated {formatShortDate(quotation.updatedAt)}</small></div>
                    <span className={styles.followUpStatus} data-status={statusStyle(quotation.status)}>{quotation.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}