"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Lead } from "../admin/admin-data";
import { formatDate, statusStyle } from "../admin/admin-data";
import { useBde } from "./BdeProvider";
import { activeLeads, currentBde, formatShortDate, getToday, isOpenFollowUp } from "./bde-data";
import styles from "./bde.module.css";
import ReminderCenter from "../shared/ReminderCenter";
import LeadActivityFeed from "../shared/LeadActivityFeed";
import { useAdmin } from "../admin/AdminProvider";

function leadFor(followUpLeadId: string, leads: Lead[]) {
  return leads.find((lead) => lead.id === followUpLeadId);
}

export default function BdeDashboard() {
  const { leads, followUps } = useBde();
  const { activity } = useAdmin();
  const today = getToday();
  const myActiveLeads = activeLeads(leads).filter((lead) => lead.ownerId === currentBde.id);
  const myFollowUps = followUps.filter((followUp) => leadFor(followUp.leadId, leads)?.ownerId === currentBde.id);
  const due = myFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate === today);
  const overdue = myFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate < today);
  const upcoming = myFollowUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate > today)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    .slice(0, 4);
  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lead of myActiveLeads) counts.set(lead.status, (counts.get(lead.status) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [myActiveLeads]);
  const maxStatusCount = Math.max(1, ...statusCounts.map(([, count]) => count));

  const metrics = [
    { href: "/bde/leads", label: "Assigned active leads", value: myActiveLeads.length, hint: "Currently in your pipeline", icon: "AL", color: styles.metricBlue },
    { href: "/bde/follow-ups?view=today", label: "Today's follow-ups", value: due.length, hint: "Scheduled for today", icon: "TD", color: styles.metricPurple },
    { href: "/bde/follow-ups?view=overdue", label: "Overdue follow-ups", value: overdue.length, hint: "Needs your attention", icon: "OD", color: styles.metricRed },
    { href: "/bde/follow-ups?view=upcoming", label: "Upcoming follow-ups", value: upcoming.length, hint: "Next planned reminders", icon: "UP", color: styles.metricGreen },
  ];

  return (
    <div className={styles.content}>
      <section className={styles.welcome}>
        <div>
          <span className={styles.eyebrow}>SIVION CRM · BDE OVERVIEW</span>
          <h2>Good day, {currentBde.name.split(" ")[0]}</h2>
          <p>Here is your lead pipeline and follow-up schedule.</p>
        </div>
        <Link href="/bde/leads" className={styles.primaryButton}>Open lead pipeline <span>→</span></Link>
      </section>

      <section className={styles.metrics} aria-label="BDE dashboard metrics">
        {metrics.map((metric) => (
          <Link href={metric.href} className={styles.metric} key={metric.label}>
            <span className={`${styles.metricIcon} ${metric.color}`}>{metric.icon}</span>
            <span className={styles.metricLabel}>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.hint}<span>→</span></small>
          </Link>
        ))}
      </section>
      <ReminderCenter role="BDE" />

      <section className={styles.dashboardGrid}>
        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>My leads by status</h2><p>{myActiveLeads.length} active assigned leads</p></div>
            <Link href="/bde/leads" className={styles.textButton}>View leads <span>→</span></Link>
          </div>
          <div className={styles.statusList}>
            {statusCounts.map(([status, count]) => (
              <Link href={`/bde/leads?status=${encodeURIComponent(status)}`} className={styles.statusRow} key={status}>
                <i className={`${styles.statusDot} ${styles[`dot_${statusStyle(status)}`] || ""}`} />
                <span>{status}</span>
                <span className={styles.progress}><i style={{ width: `${Math.max((count / maxStatusCount) * 100, 5)}%` }} /></span>
                <strong>{count}</strong>
              </Link>
            ))}
            {!statusCounts.length && <p className={styles.emptyInline}>No active leads are assigned to you yet.</p>}
          </div>
        </div>

        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Follow-up snapshot</h2><p>Open reminders for your assigned leads</p></div>
            <Link href="/bde/follow-ups" className={styles.textButton}>Manage <span>→</span></Link>
          </div>
          <div className={styles.snapshotStats}>
            <div><span className={styles.todayMark}>TD</span><span><strong>{due.length}</strong><small>Due today</small></span></div>
            <div><span className={styles.overdueMark}>!</span><span><strong>{overdue.length}</strong><small>Overdue</small></span></div>
          </div>
          <div className={styles.followUpList}>
            {[...overdue, ...due].slice(0, 4).map((item) => {
              const lead = leadFor(item.leadId, leads);
              return (
                <Link href={`/bde/leads/${item.leadId}`} className={styles.followUpRow} key={item.id}>
                  <span className={styles.followUpDate}>{formatShortDate(item.scheduledDate)}</span>
                  <span><strong>{lead?.company ?? "Lead"}</strong><small>{lead?.name ?? "Contact"} · {item.scheduledTime}</small></span>
                  <i className={item.scheduledDate < today ? styles.overdueDot : ""} />
                </Link>
              );
            })}
            {!due.length && !overdue.length && <p className={styles.emptyInline}>No follow-ups due today.</p>}
          </div>
        </div>
      </section>

      <section className={`${styles.panel} ${styles.upcomingPanel}`}>
        <div className={styles.panelHeading}>
          <div><h2>Upcoming follow-ups</h2><p>Your next planned customer touchpoints</p></div>
          <Link href="/bde/follow-ups" className={styles.textButton}>View all <span>→</span></Link>
        </div>
        {upcoming.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Date & time</th><th>Lead / Company</th><th>Channel</th><th>Follow-up</th><th>Action</th></tr></thead>
              <tbody>{upcoming.map((item) => {
                const lead = leadFor(item.leadId, leads);
                return (
                  <tr key={item.id}>
                    <td><strong>{formatDate(item.scheduledDate)}</strong><small>{item.scheduledTime}</small></td>
                    <td><strong>{lead?.company ?? "Lead"}</strong><small>{lead?.name ?? "Contact"}</small></td>
                    <td>{item.channel}</td><td>{item.notes}</td>
                    <td><Link className={styles.rowLink} href={`/bde/leads/${item.leadId}`}>View lead</Link></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <p className={styles.emptyInline}>No upcoming follow-ups are scheduled.</p>}
      </section>
      <LeadActivityFeed events={activity} leadsHref="/bde/leads" role="BDE" />
    </div>
  );
}