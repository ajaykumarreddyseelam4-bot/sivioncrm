export type LeadStatus =
  | "New Lead"
  | "Contacted"
  | "Interested"
  | "Meeting Scheduled"
  | "Requirement Received"
  | "Quotation Sent"
  | "Negotiation"
  | "Converted/Won"
  | "Lost"
  | "On Hold";

export type Lead = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  country?: string;
  service: string;
  source: string;
  generatedBy: string;
  status: string;
  priority: string;
  ownerId: string;
  submittedAt: string;
  nextFollowUp: string;
  response: string;
  requirement: string;
};

export type Client = {
  id: string;
  company: string;
  country: string;
  website: string;
  category: string;
  status: "Active" | "Inactive";
  contact: string;
  email: string;
  phone: string;
  ownerId: string;
  sourceLeadId?: string;
  createdAt: string;
};

export type Quotation = {
  id: string;
  leadId: string;
  clientId?: string;
  title: string;
  status: "Draft" | "Ready" | "Sent" | "Revision Requested" | "Accepted" | "Rejected" | "Expired";
  currency: string;
  total: number;
  revision: number;
  validUntil: string;
  updatedAt: string;
};

export type Bde = {
  id: string;
  name: string;
  email: string;
  status: "Active" | "Inactive";
  approval: "Approved" | "Pending" | "Rejected";
};

export type UserRole = "Admin" | "CEO/MD" | "BDE";
export type UserStatus = "Active" | "Inactive";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  approval?: "Approved" | "Pending" | "Rejected";
};

export type ConfigurationType = "services" | "sources" | "statuses" | "priorities";

export type ConfigurationItem = {
  id: string;
  name: string;
  description: string;
  status: "Active" | "Inactive";
};

export type DeletedRecord = {
  id: string;
  type: "Lead" | "Client";
  company: string;
  contact: string;
  deletedBy: string;
  deletedAt: string;
  lead?: Lead;
  client?: Client;
};

export type ActivityEvent = {
  id: string;
  title: string;
  detail: string;
  time: string;
  leadId?: string;
  bdeId?: string;
  bdeName?: string;
};

export const demoToday = "2026-11-12";

export const initialLeads: Lead[] = [
  {
    id: "SIV-L-000124",
    name: "Aarav Mehta",
    company: "Northstar Retail",
    email: "aarav.mehta@example.com",
    phone: "+91 98765 43210",
    service: "Web Development",
    source: "Website",
    generatedBy: "Venkat",
    status: "New Lead",
    priority: "Hot",
    ownerId: "bde-rahul",
    submittedAt: "2026-11-11T09:30:00+05:30",
    nextFollowUp: "2026-11-13",
    response: "Enquiry received; initial outreach is due.",
    requirement: "Looking for a customer-facing commerce website and ongoing support.",
  },
  {
    id: "SIV-L-000123",
    name: "Diya Kapoor",
    company: "Brightpath Learning",
    email: "diya.kapoor@example.com",
    phone: "+91 98765 43211",
    service: "Mobile App Development",
    source: "Referral",
    generatedBy: "R. Sumanth",
    status: "Contacted",
    priority: "Warm",
    ownerId: "bde-priya",
    submittedAt: "2026-11-10T14:15:00+05:30",
    nextFollowUp: "2026-11-14",
    response: "Initial conversation completed; prospect requested an introductory call.",
    requirement: "Mobile learning application for an existing education platform.",
  },
  {
    id: "SIV-L-000122",
    name: "Ishaan Rao",
    company: "Greenfield Services",
    email: "ishaan.rao@example.com",
    phone: "+91 98765 43212",
    service: "UI/UX Design",
    source: "LinkedIn",
    generatedBy: "Venkat",
    status: "Interested",
    priority: "Warm",
    ownerId: "",
    submittedAt: "2026-11-09T11:45:00+05:30",
    nextFollowUp: "2026-11-12",
    response: "Prospect asked for examples of similar work.",
    requirement: "Product design and usability improvements for a business application.",
  },
  {
    id: "SIV-L-000121",
    name: "Maya Thomas",
    company: "Cedar Health Group",
    email: "maya.thomas@example.com",
    phone: "+1 415 555 0148",
    service: "Medical Billing",
    source: "Industry event",
    generatedBy: "Ajay",
    status: "Meeting Scheduled",
    priority: "Hot",
    ownerId: "bde-rahul",
    submittedAt: "2026-11-08T16:20:00+05:30",
    nextFollowUp: "2026-11-13",
    response: "Discovery meeting arranged; do not capture patient information.",
    requirement: "Exploring outsourced revenue cycle support. Business discussion only.",
  },
  {
    id: "SIV-L-000120",
    name: "Rohan Khanna",
    company: "Atlas Finance",
    email: "rohan.khanna@example.com",
    phone: "+91 98765 43214",
    service: "KYC Operations",
    source: "Direct outreach",
    generatedBy: "R. Sumanth",
    status: "Quotation Sent",
    priority: "Warm",
    ownerId: "bde-priya",
    submittedAt: "2026-11-06T10:00:00+05:30",
    nextFollowUp: "2026-11-13",
    response: "Proposal shared externally; awaiting customer feedback.",
    requirement: "High-level KYC process outsourcing enquiry; no customer records.",
  },
  {
    id: "SIV-L-000119",
    name: "Neha Shah",
    company: "Orbit Cloud Systems",
    email: "neha.shah@example.com",
    phone: "+91 98765 43215",
    service: "Cloud & DevOps",
    source: "Website",
    generatedBy: "Venkat",
    status: "Negotiation",
    priority: "Hot",
    ownerId: "bde-ajay",
    submittedAt: "2026-11-04T13:40:00+05:30",
    nextFollowUp: "2026-11-11",
    response: "Discussing delivery model and project scope.",
    requirement: "Cloud migration discovery and DevOps enablement.",
  },
  {
    id: "SIV-L-000118",
    name: "Kavya Iyer",
    company: "Bluehaven Logistics",
    email: "kavya.iyer@example.com",
    phone: "+91 98765 43216",
    service: "Cloud & DevOps",
    source: "Referral",
    generatedBy: "Venkat",
    status: "Converted/Won",
    priority: "Warm",
    ownerId: "bde-ajay",
    submittedAt: "2026-11-02T12:15:00+05:30",
    nextFollowUp: "",
    response: "Customer accepted the proposed delivery scope.",
    requirement: "Cloud environment modernization and managed DevOps support.",
  },
  {
    id: "SIV-L-000117",
    name: "Vikram Sethi",
    company: "Summit Retail Group",
    email: "vikram.sethi@example.com",
    phone: "+91 98765 43217",
    service: "Web Development",
    source: "Industry event",
    generatedBy: "Ajay",
    status: "Lost",
    priority: "Cold",
    ownerId: "bde-rahul",
    submittedAt: "2026-10-30T09:00:00+05:30",
    nextFollowUp: "",
    response: "Prospect selected another provider.",
    requirement: "Retail web platform discovery enquiry.",
  },
];

export const initialBdes: Bde[] = [
  { id: "bde-rahul", name: "Rahul Sharma", email: "rahul.sharma@sivion.com", status: "Active", approval: "Approved" },
  { id: "bde-priya", name: "Priya Patel", email: "priya.patel@sivion.com", status: "Active", approval: "Approved" },
  { id: "bde-ajay", name: "Ajay Kumar", email: "ajay.kumar@sivion.com", status: "Active", approval: "Approved" },
  { id: "bde-sumanth", name: "R. Sumanth", email: "sumanth@sivion.com", status: "Inactive", approval: "Pending" },
];

export const initialUsers: AdminUser[] = [
  { id: "usr-admin", name: "Rajesh Kumar", email: "rajesh@sivion.com", role: "Admin", status: "Active", createdAt: "2025-01-01" },
  { id: "usr-ceo", name: "Meera Sharma", email: "meera@sivion.com", role: "CEO/MD", status: "Active", createdAt: "2025-01-03" },
  { id: "bde-rahul", name: "Rahul Sharma", email: "rahul.sharma@sivion.com", role: "BDE", status: "Active", approval: "Approved", createdAt: "2025-01-03" },
  { id: "bde-priya", name: "Priya Patel", email: "priya.patel@sivion.com", role: "BDE", status: "Active", approval: "Approved", createdAt: "2025-01-08" },
  { id: "bde-ajay", name: "Ajay Kumar", email: "ajay.kumar@sivion.com", role: "BDE", status: "Active", approval: "Approved", createdAt: "2025-01-10" },
  { id: "bde-sumanth", name: "R. Sumanth", email: "sumanth@sivion.com", role: "BDE", status: "Inactive", approval: "Pending", createdAt: "2025-01-12" },
];

export const initialConfiguration: Record<ConfigurationType, ConfigurationItem[]> = {
  services: [
    { id: "svc-web", name: "Web Development", description: "Website and web application development", status: "Active" },
    { id: "svc-mobile", name: "Mobile App Development", description: "Android and iOS application development", status: "Active" },
    { id: "svc-design", name: "UI/UX Design", description: "Product and interface design", status: "Active" },
    { id: "svc-cloud", name: "Cloud & DevOps", description: "Cloud setup, migration and DevOps enablement", status: "Active" },
    { id: "svc-coding", name: "Medical Coding", description: "Healthcare business process services", status: "Active" },
    { id: "svc-billing", name: "Medical Billing", description: "Healthcare revenue cycle support", status: "Active" },
    { id: "svc-kyc", name: "KYC Operations", description: "Know-your-customer process support", status: "Active" },
  ],
  sources: [
    { id: "src-website", name: "Website", description: "Inbound Sivion website enquiry", status: "Active" },
    { id: "src-referral", name: "Referral", description: "Introduced by an existing contact", status: "Active" },
    { id: "src-linkedin", name: "LinkedIn", description: "Professional network outreach", status: "Active" },
    { id: "src-event", name: "Industry event", description: "Conference, event, or business meeting", status: "Active" },
    { id: "src-direct", name: "Direct outreach", description: "Prospecting initiated by Sivion", status: "Active" },
  ],
  statuses: [
    { id: "status-new", name: "New Lead", description: "Captured and awaiting initial contact", status: "Active" },
    { id: "status-contacted", name: "Contacted", description: "Initial outreach completed", status: "Active" },
    { id: "status-interested", name: "Interested", description: "Prospect has expressed interest", status: "Active" },
    { id: "status-meeting", name: "Meeting Scheduled", description: "A prospect meeting is planned", status: "Active" },
    { id: "status-requirement", name: "Requirement Received", description: "Business needs are understood", status: "Active" },
    { id: "status-quotation", name: "Quotation Sent", description: "A proposal was manually sent", status: "Active" },
    { id: "status-negotiation", name: "Negotiation", description: "Scope or commercial discussion", status: "Active" },
    { id: "status-won", name: "Converted/Won", description: "Opportunity accepted", status: "Active" },
    { id: "status-lost", name: "Lost", description: "Opportunity will not proceed", status: "Active" },
    { id: "status-hold", name: "On Hold", description: "Prospect has paused or deferred", status: "Active" },
  ],
  priorities: [
    { id: "priority-hot", name: "Hot", description: "Time-sensitive or high engagement", status: "Active" },
    { id: "priority-warm", name: "Warm", description: "Active interest, nurture needed", status: "Active" },
    { id: "priority-cold", name: "Cold", description: "Early-stage or limited response", status: "Active" },
  ],
};

export const initialDeletedRecords: DeletedRecord[] = [
  {
    id: "DEL-L-000018",
    type: "Lead",
    company: "Sample Intech",
    contact: "Ramesh Kulkarni",
    deletedBy: "Arjun Verma",
    deletedAt: "2026-11-10T11:20:00+05:30",
    lead: {
      id: "SIV-L-000018",
      name: "Ramesh Kulkarni",
      company: "Sample Intech",
      email: "ramesh@sampleintech.example",
      phone: "+91 98765 43018",
      service: "IT Consulting",
      source: "Referral",
      generatedBy: "Arjun Verma",
      status: "Lost",
      priority: "Cold",
      ownerId: "bde-rahul",
      submittedAt: "2026-10-25T10:00:00+05:30",
      nextFollowUp: "",
      response: "Archived sample record.",
      requirement: "Sample lead restored from the recycle bin demo.",
    },
  },
  { id: "DEL-C-000006", type: "Client", company: "Core IT Solutions", contact: "Pooja Jain", deletedBy: "Priya Nair", deletedAt: "2026-11-09T15:45:00+05:30" },
  { id: "DEL-C-000005", type: "Client", company: "Digital Crest", contact: "Manoj Thakur", deletedBy: "Karan Mehta", deletedAt: "2026-11-08T09:10:00+05:30" },
];

export const initialClients: Client[] = [
  {
    id: "SIV-C-000001",
    company: "Bluehaven Logistics",
    country: "India",
    website: "bluehaven.example",
    category: "Logistics",
    status: "Active",
    contact: "Kavya Iyer",
    email: "kavya.iyer@example.com",
    phone: "+91 98765 43216",
    ownerId: "bde-ajay",
    sourceLeadId: "SIV-L-000118",
    createdAt: "2026-11-02T12:15:00+05:30",
  },
];

export const initialQuotations: Quotation[] = [
  {
    id: "QT-2026-018",
    leadId: "SIV-L-000120",
    title: "KYC operations proposal",
    status: "Sent",
    currency: "INR",
    total: 480000,
    revision: 1,
    validUntil: "2026-12-10",
    updatedAt: "2026-11-10",
  },
  {
    id: "QT-2026-014",
    leadId: "SIV-L-000121",
    title: "Revenue cycle support estimate",
    status: "Draft",
    currency: "INR",
    total: 325000,
    revision: 1,
    validUntil: "2026-12-15",
    updatedAt: "2026-11-08",
  },
];

export const initialActivity: ActivityEvent[] = [
  { id: "activity-1", title: "Follow-up scheduled", detail: "Northstar Retail · Rahul Sharma", time: "2026-11-18T10:25:00+05:30", leadId: "SIV-L-000124", bdeId: "bde-rahul", bdeName: "Rahul Sharma" },
  { id: "activity-2", title: "Lead updated to Quotation Sent", detail: "Atlas Finance · Priya Patel", time: "2026-11-18T10:07:00+05:30", leadId: "SIV-L-000120", bdeId: "bde-priya", bdeName: "Priya Patel" },
  { id: "activity-3", title: "New enquiry received", detail: "Greenfield Services · Unassigned", time: "2026-11-18T09:42:00+05:30", leadId: "SIV-L-000122", bdeName: "Unassigned" },
];

export const leadStatuses: LeadStatus[] = [
  "New Lead",
  "Contacted",
  "Interested",
  "Meeting Scheduled",
  "Requirement Received",
  "Quotation Sent",
  "Negotiation",
  "Converted/Won",
  "Lost",
  "On Hold",
];

export function formatDate(value: string, full = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    ...(full ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }),
  }).format(date);
}

export function statusStyle(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function exportLeadsCsv(rows: Lead[], getOwner: (id: string) => string) {
  const columns: [string, (lead: Lead) => string][] = [
    ["Lead ID", (lead) => lead.id],
    ["Contact", (lead) => lead.name],
    ["Company", (lead) => lead.company],
    ["Email", (lead) => lead.email],
    ["Phone", (lead) => lead.phone],
    ["Service", (lead) => lead.service],
    ["Source", (lead) => lead.source],
    ["Generated by", (lead) => lead.generatedBy],
    ["Status", (lead) => lead.status],
    ["Priority", (lead) => lead.priority],
    ["Assigned BDE", (lead) => getOwner(lead.ownerId)],
  ];
  const cell = (value: string) => {
    const text = /^[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [
    columns.map(([label]) => cell(label)).join(","),
    ...rows.map((lead) => columns.map(([, value]) => cell(value(lead))).join(",")),
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `sivion-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
