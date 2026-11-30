import { initialBdes, initialLeads, initialQuotations, leadStatuses } from "../admin/admin-data";
import type { Lead } from "../admin/admin-data";

export const currentBdeId = "bde-rahul";
export const currentBde = initialBdes.find((bde) => bde.id === currentBdeId)!;

export type FollowUpStatus = "Planned" | "Completed" | "Rescheduled" | "Cancelled";
export type FollowUpChannel = "Phone Call" | "WhatsApp" | "Email" | "Meeting" | "LinkedIn" | "Other";

export type FollowUp = {
  id: string;
  leadId: string;
  scheduledDate: string;
  scheduledTime: string;
  channel: FollowUpChannel;
  status: FollowUpStatus;
  notes: string;
  outcome: string;
  ownerId?: string;
};

export type FollowUpDraft = Omit<FollowUp, "id">;

function localDate(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const initialFollowUps: FollowUp[] = [
  {
    id: "FU-1048",
    leadId: "SIV-L-000124",
    scheduledDate: localDate(-1),
    scheduledTime: "11:00",
    channel: "Phone Call",
    status: "Planned",
    notes: "Follow up on initial commerce website enquiry.",
    outcome: "",
  },
  {
    id: "FU-1049",
    leadId: "SIV-L-000124",
    scheduledDate: localDate(0),
    scheduledTime: "15:30",
    channel: "Phone Call",
    status: "Planned",
    notes: "Confirm project scope and expected timeline.",
    outcome: "",
  },
  {
    id: "FU-1050",
    leadId: "SIV-L-000121",
    scheduledDate: localDate(2),
    scheduledTime: "10:00",
    channel: "Meeting",
    status: "Planned",
    notes: "Discovery meeting with the business contact.",
    outcome: "",
  },
  {
    id: "FU-1051",
    leadId: "SIV-L-000121",
    scheduledDate: localDate(-2),
    scheduledTime: "16:00",
    channel: "Email",
    status: "Completed",
    notes: "Share introductory information before discovery.",
    outcome: "Introductory information sent; meeting confirmed.",
  },
  {
    id: "FU-1052",
    leadId: "SIV-L-000124",
    scheduledDate: localDate(4),
    scheduledTime: "12:00",
    channel: "Email",
    status: "Rescheduled",
    notes: "Customer requested a later follow-up.",
    outcome: "",
  },
  {
    id: "FU-1053",
    leadId: "SIV-L-000117",
    scheduledDate: localDate(-3),
    scheduledTime: "14:30",
    channel: "Phone Call",
    status: "Cancelled",
    notes: "Follow-up closed after the lead was marked lost.",
    outcome: "",
  },
];

export const quotations = initialQuotations;

export const statuses = leadStatuses;
export const activeLeads = (leads: Lead[]) =>
  leads.filter((lead) => !["Converted/Won", "Lost"].includes(lead.status));

export function getToday() {
  return localDate(0);
}

export function formatShortDate(value: string) {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function isOpenFollowUp(followUp: FollowUp) {
  return followUp.status === "Planned" || followUp.status === "Rescheduled";
}