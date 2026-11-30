"use client";

import Link from "next/link";
import { useMemo } from "react";
import styles from "./admin.module.css";
import { useAdmin } from "./AdminProvider";
import { formatDate, statusStyle } from "./admin-data";
import { getToday, isOpenFollowUp } from "../bde/bde-data";
import LeadActivityFeed from "../shared/LeadActivityFeed";
import ReminderCenter from "../shared/ReminderCenter";

const samplePerformance: Record<string, { score: number; review: string }> = {
  "bde-rahul": { score: 92, review: "Consistent follow-up and clear lead notes." },
  "bde-priya": { score: 88, review: "Strong customer communication; keep pipeline updates current." },
  "bde-ajay": { score: 85, review: "Good ownership of active opportunities." },
  "bde-sumanth": { score: 80, review: "Sample review: maintain regular outreach and CRM updates." },
};

const sampleRevenue = [
  { month: "May", collected: 320000, target: 350000 },
  { month: "Jun", collected: 410000, target: 380000 },
  { month: "Jul", collected: 380000, target: 400000 },
  { month: "Aug", collected: 520000, target: 450000 },
  { month: "Sep", collected: 470000, target: 460000 },
  { month: "Oct", collected: 610000, target: 500000 },
  { month: "Nov", collected: 570000, target: 540000 },
];

const sampleAttendance: Record<string, { status: "Present" | "Late" | "On leave" | "Not scheduled"; checkIn: string }> = {
  "bde-rahul": { status: "Present", checkIn: "09:02 AM" },
  "bde-priya": { status: "Present", checkIn: "09:11 AM" },
  "bde-ajay": { status: "Late", checkIn: "09:38 AM" },
  "bde-sumanth": { status: "Not scheduled", checkIn: "—" },
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const compactCurrency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

function displayDate() {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
  }).format(new Date());
}

export default function OverviewPage() {
  const { leads, clients, followUps, users, bdes, activity, ownerName } = useAdmin();
  const today = getToday();
  const openLeads = leads.filter((lead) => !["Converted/Won", "Lost"].includes(lead.status));
  const activeBdes = bdes.filter((bde) => bde.status === "Active");
  const dueFollowUps = followUps.filter((item) => isOpenFollowUp(item) && item.scheduledDate <= today);
  const totalCollected = sampleRevenue.reduce((total, month) => total + month.collected, 0);
  const paidInvoiceCount = 36;
  const maxRevenue = Math.max(...sampleRevenue.flatMap((month) => [month.collected, month.target]));
  const attendanceRows = bdes.map((bde) => ({
    bde,
    ...sampleAttendance[bde.id] ?? { status: "Not scheduled" as const, checkIn: "—" },
  }));
  const presentCount = attendanceRows.filter(({ status }) => status === "Present").length;
  const lateCount = attendanceRows.filter(({ status }) => status === "Late").length;
  const leaveCount = attendanceRows.filter(({ status }) => status === "On leave").length;

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lead of leads) counts.set(lead.status, (counts.get(lead.status) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [leads]);
  const recentLeads = useMemo(
    () => [...leads].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 5),
    [leads],
  );
  const recentFollowUps = useMemo(
    () => [...followUps]
      .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate) || b.scheduledTime.localeCompare(a.scheduledTime))
      .slice(0, 5),
    [followUps],
  );
  const proposalMeetings = useMemo(
    () => [...followUps]
      .filter((item) => item.channel === "Meeting" || /proposal|quotation|estimate/i.test(`${item.notes} ${item.outcome}`))
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.scheduledTime.localeCompare(b.scheduledTime)),
    [followUps],
  );
  const pipelineColors = ["#2879dc", "#edae4d", "#40a5bd", "#9b7be1", "#42b889", "#e07878", "#2879dc", "#42b889", "#e07878", "#9aa5b4"];
  const maxStatusCount = Math.max(1, ...statusCounts.map(([, count]) => count));
  const metrics = [
    { href: "/admin/quotations", label: "Collected revenue", value: compactCurrency.format(totalCollected), hint: "Illustrative sample · 36 paid invoices", style: styles.blue, icon: "$" },
    { href: "/admin/leads", label: "Total leads", value: leads.length, hint: "All lead records", style: styles.green, icon: "LD" },
    { href: "/admin/leads", label: "Open leads", value: openLeads.length, hint: "Not won or lost", style: styles.amber, icon: "OP" },
    { href: "/admin/clients", label: "Clients", value: clients.length, hint: "Current client records", style: styles.purple, icon: "CL" },
  ];

  return (
    <div className={styles.content}>
      <section className={styles.dashboardWelcome}>
        <div>
          <h2>Workspace overview <span aria-hidden="true">👋</span></h2>
          <p>Leads, clients, team performance and follow-up activity.</p>
        </div>
        <span className={styles.dashboardDate}>{displayDate()}</span>
      </section>

      <section className={styles.metrics} aria-label="CRM dashboard metrics">
        {metrics.map((metric) => (
          <Link href={metric.href} className={styles.metric} key={metric.label}>
            <span className={`${styles.metricIcon} ${metric.style}`}>{metric.icon}</span>
            <span className={styles.metricLabel}>{metric.label}</span>
            <strong className={metric.value === "Not recorded" ? styles.metricUnavailable : ""}>{metric.value}</strong>
            <small>{metric.hint}</small>
          </Link>
        ))}
      </section>
      <ReminderCenter role="Admin" />

      <section className={styles.revenueGrid}>
        <div className={`${styles.panel} ${styles.revenuePanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Revenue Overview</h2><p>Monthly collections · illustrative sample data</p></div>
            <div className={styles.chartLegend}><span className={styles.collectedLegend}><i />Collected</span><span className={styles.targetLegend}><i />Target</span></div>
          </div>
          <div className={styles.revenueSummary}>
            <strong>{currency.format(totalCollected)}</strong>
            <span>{paidInvoiceCount} sample paid invoices · May–Nov 2026</span>
          </div>
          <div className={styles.barChart} role="img" aria-label="Sample monthly revenue collected compared with target from May through November 2026">
            <div className={styles.chartAxis}><span>{compactCurrency.format(maxRevenue)}</span><span>{compactCurrency.format(maxRevenue / 2)}</span><span>₹0</span></div>
            {sampleRevenue.map((month) => (
              <div className={styles.barGroup} key={month.month}>
                <i className={styles.barValue} style={{ height: `${(month.collected / maxRevenue) * 100}%` }} title={`${month.month} collected ${currency.format(month.collected)}`} />
                <i className={styles.barTarget} style={{ height: `${(month.target / maxRevenue) * 100}%` }} title={`${month.month} target ${currency.format(month.target)}`} />
                <span>{month.month}</span>
              </div>
            ))}
          </div>
          <p className={styles.demoDisclosure}>Illustrative figures only; not sourced from invoices or accounting records. Quotation values are not counted as collected revenue.</p>
        </div>
        <div className={`${styles.panel} ${styles.leadsPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Team attendance</h2><p>Sample snapshot · today</p></div>
          </div>
          <div className={styles.attendanceSummary}>
            <div className={styles.attendanceCounts}>
              <div><strong>{presentCount}</strong><span>Present</span></div>
              <div><strong>{lateCount}</strong><span>Late</span></div>
              <div><strong>{leaveCount}</strong><span>On leave</span></div>
            </div>
            <div className={styles.attendanceList}>
              {attendanceRows.map(({ bde, status, checkIn }) => (
                <div className={styles.attendanceRow} key={bde.id}>
                  <span className={styles.attendanceName}>{bde.name}</span>
                  <span className={`${styles.attendanceStatus} ${styles[`attendanceStatus_${status.replace(/\s+/g, "")}`] || ""}`}>{status}</span>
                  <small>{checkIn}</small>
                </div>
              ))}
            </div>
            <Link href="/admin/team" className={styles.textButton}>View team <span>→</span></Link>
            <p className={styles.attendanceFootnote}>Fictional demo entries; no attendance is recorded or verified by this CRM.</p>
          </div>
        </div>
      </section>

      <section className={styles.lowerGrid}>
        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Lead pipeline</h2><p>{leads.length} total leads by current status</p></div>
            <Link href="/admin/leads" className={styles.textButton}>View all <span>→</span></Link>
          </div>
          <div className={styles.statusList}>
            {statusCounts.slice(0, 7).map(([status, count], index) => (
              <Link href={`/admin/leads?status=${encodeURIComponent(status)}`} className={styles.pipelineStage} key={status}>
                <span className={styles.pipelineStageName}>
                  <i style={{ background: pipelineColors[index % pipelineColors.length] }} />
                  {status}
                </span>
                <span className={styles.pipelineStageTrack}>
                  <i style={{ width: `${Math.max((count / maxStatusCount) * 100, 8)}%`, background: pipelineColors[index % pipelineColors.length] }} />
                </span>
                <strong>{count}</strong>
              </Link>
            ))}
            {!leads.length && <p className={styles.emptyInline}>No leads recorded.</p>}
          </div>
        </div>

        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Employee scores & reviews</h2><p>Illustrative sample data — not actual assessments</p></div>
            <Link href="/admin/team" className={styles.textButton}>Team <span>→</span></Link>
          </div>
          <div className={styles.employeeList}>
            {bdes.map((bde) => {
              const sample = samplePerformance[bde.id];
              const assignedLeads = leads.filter((lead) => lead.ownerId === bde.id).length;
              const employeeFollowUps = followUps.filter((item) => {
                const lead = leads.find((candidate) => candidate.id === item.leadId);
                return lead?.ownerId === bde.id;
              }).sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate) || b.scheduledTime.localeCompare(a.scheduledTime));
              const latestActivity = employeeFollowUps[0];
              return (
                <article className={styles.employeeRow} key={bde.id}>
                  <div className={styles.employeeHeading}>
                    <span className={styles.employeeAvatar}>{bde.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>
                    <span className={styles.employeeIdentity}>
                      <strong>{bde.name}</strong>
                      <small>{assignedLeads} assigned leads · {employeeFollowUps.length} activities</small>
                    </span>
                    <span className={styles.employeeScore}>{sample ? `${sample.score}/100` : "No sample"}</span>
                  </div>
                  {latestActivity ? (
                    <p className={styles.employeeActivity}>
                      <strong>{latestActivity.status}</strong>
                      <span>{latestActivity.notes}</span>
                      <small>{formatDate(latestActivity.scheduledDate)} · {latestActivity.scheduledTime}</small>
                    </p>
                  ) : <p>No recorded employee activity.</p>}
                </article>
              );
            })}
            {!bdes.length && <p className={styles.emptyInline}>No employees recorded.</p>}
          </div>
          <p className={styles.demoDisclosure}>Scores and review text are examples only. Attendance and verified performance reviews are not stored.</p>
        </div>

        <div className={`${styles.panel} ${styles.dashboardPanel} ${styles.followUpPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Follow-up updates</h2><p>{dueFollowUps.length} overdue or due today</p></div>
            <Link href="/admin/follow-ups" className={styles.textButton}>Manage <span>→</span></Link>
          </div>
          <div className={styles.followUpUpdates}>
            {recentFollowUps.map((item) => {
              const lead = leads.find((candidate) => candidate.id === item.leadId);
              const owner = ownerName(lead?.ownerId ?? item.ownerId ?? "") || "Unassigned";
              return (
                <Link href={`/admin/follow-ups?search=${encodeURIComponent(item.id)}`} className={styles.followUpUpdate} key={item.id}>
                  <span className={styles.followUpUpdateDate}>{formatDate(item.scheduledDate)}<small>{item.scheduledTime}</small></span>
                  <span className={styles.followUpUpdateBody}>
                    <strong>{lead?.company ?? "Deleted lead"} <small>· {owner}</small></strong>
                    <span>{item.outcome || item.notes || "No details added"}</span>
                  </span>
                  <span className={`${styles.followUpBadge} ${styles[`followUpBadge_${statusStyle(item.status)}`] || ""}`}>{item.status}</span>
                </Link>
              );
            })}
            {!recentFollowUps.length && <p className={styles.emptyInline}>No follow-up records found.</p>}
          </div>
        </div>

        <div className={`${styles.panel} ${styles.dashboardPanel} ${styles.proposalPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Proposal meetings</h2><p>Discovery, quotation, and proposal discussions</p></div>
            <Link href="/admin/follow-ups" className={styles.textButton}>Schedule <span>→</span></Link>
          </div>
          <div className={styles.proposalList}>
            {proposalMeetings.slice(0, 6).map((item) => {
              const lead = leads.find((candidate) => candidate.id === item.leadId);
              const proposed = /proposal/i.test(`${item.notes} ${item.outcome}`);
              const state = item.status === "Cancelled" ? "Cancelled" : item.status === "Completed" || item.scheduledDate < today ? "Held" : "Upcoming";
              return (
                <div className={styles.proposalRow} key={item.id}>
                  <span className={styles.proposalDate}>{formatDate(item.scheduledDate)}<small>{item.scheduledTime}</small></span>
                  <span className={styles.proposalBody}>
                    <strong>{lead?.company ?? "Deleted lead"} · {proposed ? "Proposal meeting" : "Client meeting"}</strong>
                    <small>{lead?.name ?? item.leadId} · {item.notes}</small>
                  </span>
                  <span className={`${styles.proposalState} ${styles[`proposalState_${statusStyle(state)}`]}`}>{state}</span>
                </div>
              );
            })}
            {!proposalMeetings.length && <p className={styles.emptyInline}>No proposal meetings scheduled.</p>}
          </div>
        </div>
      </section>

      <section className={styles.lowerGrid}>
        <LeadActivityFeed events={activity} leadsHref="/admin/leads" role="Admin" />
        <div className={`${styles.panel} ${styles.dashboardPanel}`}>
          <div className={styles.panelHeading}>
            <div><h2>Team snapshot</h2><p>Account status, not attendance</p></div>
            <Link href="/admin/users" className={styles.textButton}>Users <span>→</span></Link>
          </div>
          <div className={styles.teamSnapshot}>
            <div><strong>{activeBdes.length}</strong><span>Active BDE accounts</span></div>
            <div><strong>{users.filter((user) => user.status === "Active").length}</strong><span>Active user accounts</span></div>
          </div>
          <p className={styles.attendanceFootnote}>These counts describe account status only; they do not represent who is present at work.</p>
        </div>
      </section>

      <section className={`${styles.panel} ${styles.recentPanel}`}>
        <div className={styles.panelHeading}>
          <div><h2>Recent leads</h2><p>Latest captured lead records</p></div>
          <Link href="/admin/leads" className={styles.textButton}>View all <span>→</span></Link>
        </div>
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th>Lead / Company</th><th>Service</th><th>Submitted</th><th>Status</th><th>Assigned BDE</th></tr></thead>
          <tbody>{recentLeads.map((lead) => (
            <tr key={lead.id}>
              <td><strong>{lead.name}</strong><small>{lead.company}</small></td>
              <td>{lead.service}</td>
              <td>{formatDate(lead.submittedAt, true)}</td>
              <td><span className={`${styles.pill} ${styles[`pill_${statusStyle(lead.status)}`] || ""}`}>{lead.status}</span></td>
              <td>{ownerName(lead.ownerId) || <span className={styles.unassigned}>Unassigned</span>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
    </div>
  );
}
