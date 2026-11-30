"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAdmin } from "../admin/AdminProvider";
import { formatDate } from "../admin/admin-data";
import { currentBdeId, getToday, isOpenFollowUp } from "../bde/bde-data";
import styles from "../admin/admin.module.css";

type ReminderCenterProps = {
  role: "Admin" | "CEO/MD" | "BDE";
};

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function ReminderCenter({ role }: ReminderCenterProps) {
  const { leads, followUps, ownerName } = useAdmin();
  const today = getToday();
  const cutoffDate = new Date(`${today}T12:00:00`);
  cutoffDate.setDate(cutoffDate.getDate() + 7);
  const cutoff = dateKey(cutoffDate);

  const { reminders, overdueCount, dueTodayCount, upcomingCount, meetingCount } = useMemo(() => {
    const visibleLeads = role === "BDE"
      ? leads.filter((lead) => lead.ownerId === currentBdeId)
      : leads;
    const visibleLeadIds = new Set(visibleLeads.map((lead) => lead.id));
    const openFollowUps = followUps.filter((item) =>
      visibleLeadIds.has(item.leadId) && isOpenFollowUp(item),
    );
    const openLeadIds = new Set(openFollowUps.map((item) => item.leadId));
    const rows: {
      id: string;
      leadId: string;
      date: string;
      time: string;
      label: string;
      detail: string;
      category: "overdue" | "today" | "upcoming" | "pending";
      owner: string;
    }[] = [];

    for (const item of openFollowUps) {
      if (item.scheduledDate > cutoff) continue;
      const lead = visibleLeads.find((candidate) => candidate.id === item.leadId);
      if (!lead) continue;
      const category = item.scheduledDate < today
        ? "overdue"
        : item.scheduledDate === today
          ? "today"
          : "upcoming";
      const meeting = item.channel === "Meeting";
      rows.push({
        id: item.id,
        leadId: item.leadId,
        date: item.scheduledDate,
        time: item.scheduledTime,
        label: meeting
          ? item.status === "Rescheduled" ? "Rescheduled meeting" : "Scheduled meeting"
          : category === "overdue" ? "Overdue follow-up" : category === "today" ? "Follow-up due today" : "Upcoming follow-up",
        detail: `${lead.company} · ${item.notes}`,
        category,
        owner: ownerName(lead.ownerId) || "Unassigned",
      });
    }

    for (const lead of visibleLeads) {
      if (["Converted/Won", "Lost"].includes(lead.status) || openLeadIds.has(lead.id)) continue;
      const followUpDate = lead.nextFollowUp;
      const hasPendingFirstContact = lead.status === "New Lead"
        && lead.submittedAt.slice(0, 10) < today;
      if (followUpDate && followUpDate <= cutoff) {
        rows.push({
          id: `lead-${lead.id}`,
          leadId: lead.id,
          date: followUpDate,
          time: "",
          label: "Pending lead activity",
          detail: `${lead.company} · ${lead.status} · no open follow-up is scheduled`,
          category: followUpDate < today ? "overdue" : followUpDate === today ? "today" : "pending",
          owner: ownerName(lead.ownerId) || "Unassigned",
        });
      } else if (!followUpDate && hasPendingFirstContact) {
        rows.push({
          id: `lead-${lead.id}`,
          leadId: lead.id,
          date: lead.submittedAt.slice(0, 10),
          time: "",
          label: "Pending first contact",
          detail: `${lead.company} · New lead has no follow-up scheduled`,
          category: "pending",
          owner: ownerName(lead.ownerId) || "Unassigned",
        });
      }
    }

    rows.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return {
      reminders: rows.slice(0, 8),
      overdueCount: rows.filter((item) => item.category === "overdue").length,
      dueTodayCount: rows.filter((item) => item.category === "today").length,
      upcomingCount: rows.filter((item) => item.category === "upcoming" || item.category === "pending").length,
      meetingCount: rows.filter((item) => item.label.toLowerCase().includes("meeting")).length,
    };
  }, [cutoff, followUps, leads, ownerName, role, today]);

  const followUpsHref = role === "BDE" ? "/bde/follow-ups" : role === "CEO/MD" ? "/ceo/follow-ups" : "/admin/follow-ups";
  const leadHref = (leadId: string) => role === "BDE"
    ? `/bde/leads/${encodeURIComponent(leadId)}`
    : `${role === "CEO/MD" ? "/ceo/leads" : "/admin/leads"}?search=${encodeURIComponent(leadId)}`;

  return (
    <section className={`${styles.panel} ${styles.reminderCenter}`} aria-label="Follow-up and meeting reminders">
      <div className={styles.reminderHeading}>
        <div className={styles.panelHeading}>
          <div>
            <h2>{role === "BDE" ? "My reminders" : "Follow-up & meeting reminders"}</h2>
            <p>{role === "BDE" ? "Reminders for your assigned leads" : "Shared pipeline alerts · next 7 days"}</p>
          </div>
        </div>
        <Link href={followUpsHref} className={styles.textButton}>View schedule <span>→</span></Link>
      </div>
      <div className={styles.reminderStats}>
        <div><strong>{overdueCount}</strong><span>Overdue</span></div>
        <div><strong>{dueTodayCount}</strong><span>Due today</span></div>
        <div><strong>{upcomingCount}</strong><span>Upcoming / pending</span></div>
        <div><strong>{meetingCount}</strong><span>Meetings</span></div>
      </div>
      {reminders.length ? (
        <div className={styles.reminderList} aria-live="polite">
          {reminders.map((item) => (
            <Link href={leadHref(item.leadId)} className={styles.reminderItem} key={item.id}>
              <span className={`${styles.reminderMarker} ${styles[`reminder_${item.category}`]}`} />
              <span className={styles.reminderBody}>
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
                <small>{item.owner}</small>
              </span>
              <span className={styles.reminderDate}>
                {formatDate(item.date)}
                {item.time && <small>{item.time}</small>}
              </span>
            </Link>
          ))}
        </div>
      ) : <p className={styles.emptyInline}>No upcoming or overdue reminders.</p>}
    </section>
  );
}
