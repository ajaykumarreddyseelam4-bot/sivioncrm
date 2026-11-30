"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { currentBdeId, initialFollowUps } from "../bde/bde-data";
import type { FollowUp, FollowUpDraft } from "../bde/bde-data";
import {
  initialActivity,
  initialClients,
  initialConfiguration,
  initialDeletedRecords,
  initialLeads,
  initialQuotations,
  initialUsers,
} from "./admin-data";
import type {
  ActivityEvent,
  AdminUser,
  Bde,
  Client,
  ConfigurationItem,
  ConfigurationType,
  DeletedRecord,
  Lead,
  Quotation,
} from "./admin-data";

type UserDraft = Pick<AdminUser, "name" | "email" | "role" | "status">;
type LeadDraft = Omit<Lead, "id" | "submittedAt">;
type ClientDraft = Omit<Client, "id" | "createdAt">;
type QuotationDraft = Omit<Quotation, "id" | "updatedAt">;

type PersistedCrmData = {
  leads: Lead[];
  users: AdminUser[];
  configuration: typeof initialConfiguration;
  deletedRecords: DeletedRecord[];
  activity: ActivityEvent[];
  clients: Client[];
  followUps: FollowUp[];
  quotations: Quotation[];
};

type AdminContextValue = {
  leads: Lead[];
  clients: Client[];
  followUps: FollowUp[];
  quotations: Quotation[];
  users: AdminUser[];
  bdes: Bde[];
  configuration: Record<ConfigurationType, ConfigurationItem[]>;
  deletedRecords: DeletedRecord[];
  restoredClients: DeletedRecord[];
  activity: ActivityEvent[];
  notice: string;
  ownerName: (id: string) => string;
  clearNotice: () => void;
  assignLead: (leadId: string, bdeId: string) => boolean;
  updateBde: (bdeId: string, action: "approve" | "reject" | "deactivate" | "reactivate") => void;
  saveUser: (draft: UserDraft, id?: string) => boolean;
  toggleUserStatus: (id: string) => void;
  approveUser: (id: string, approved: boolean) => void;
  recordPasswordReset: (id: string) => void;
  saveLead: (draft: LeadDraft, id?: string, allowDuplicate?: boolean, actorBdeId?: string) => boolean;
  updateLeadStatus: (leadId: string, status: string, actorBdeId?: string) => boolean;
  convertLead: (leadId: string, actorBdeId?: string) => boolean;
  saveClient: (draft: ClientDraft, id?: string) => boolean;
  saveFollowUp: (draft: FollowUpDraft, id?: string, actorBdeId?: string) => boolean;
  saveQuotation: (draft: QuotationDraft, id?: string) => boolean;
  softDeleteLead: (id: string) => void;
  softDeleteClient: (id: string, reason: string) => boolean;
  saveConfigurationItem: (type: ConfigurationType, item: Pick<ConfigurationItem, "name" | "description">, id?: string) => boolean;
  toggleConfigurationItem: (type: ConfigurationType, id: string) => void;
  restoreRecord: (id: string) => void;
};

const AdminContext = createContext<AdminContextValue | null>(null);

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function addActivity(
  current: ActivityEvent[],
  title: string,
  detail: string,
  leadId?: string,
  bde?: Pick<ActivityEvent, "bdeId" | "bdeName">,
): ActivityEvent[] {
  return [{
    id: makeId("activity"),
    title,
    detail,
    time: new Date().toISOString(),
    leadId,
    bdeId: bde?.bdeId,
    bdeName: bde?.bdeName ?? "Unassigned",
  }, ...current];
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [leads, setLeads] = useState(initialLeads);
  const [clients, setClients] = useState(initialClients);
  const [followUps, setFollowUps] = useState(initialFollowUps);
  const [quotations, setQuotations] = useState(initialQuotations);
  const [users, setUsers] = useState(initialUsers);
  const [configuration, setConfiguration] = useState(initialConfiguration);
  const [deletedRecords, setDeletedRecords] = useState(initialDeletedRecords);
  const [restoredClients, setRestoredClients] = useState<DeletedRecord[]>([]);
  const [activity, setActivity] = useState(initialActivity);
  const [notice, setNotice] = useState("");
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sivion-crm-demo-v1");
      if (saved) {
        const data = JSON.parse(saved) as Partial<PersistedCrmData>;
        if (Array.isArray(data.leads)) setLeads(data.leads);
        if (Array.isArray(data.clients)) setClients(data.clients);
        if (Array.isArray(data.followUps)) setFollowUps(data.followUps);
        if (Array.isArray(data.quotations)) setQuotations(data.quotations);
        if (Array.isArray(data.users)) setUsers(data.users);
        if (data.configuration && typeof data.configuration === "object") setConfiguration(data.configuration);
        if (Array.isArray(data.deletedRecords)) setDeletedRecords(data.deletedRecords);
        if (Array.isArray(data.activity)) setActivity(data.activity);
      }
    } catch {
      setNotice("Saved demo workspace data could not be read. Sample data is available.");
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    function syncFromOtherTab(event: StorageEvent) {
      if (event.key !== "sivion-crm-demo-v1" || !event.newValue) return;
      try {
        const data = JSON.parse(event.newValue) as Partial<PersistedCrmData>;
        if (Array.isArray(data.leads)) setLeads(data.leads);
        if (Array.isArray(data.clients)) setClients(data.clients);
        if (Array.isArray(data.followUps)) setFollowUps(data.followUps);
        if (Array.isArray(data.quotations)) setQuotations(data.quotations);
        if (Array.isArray(data.users)) setUsers(data.users);
        if (data.configuration && typeof data.configuration === "object") setConfiguration(data.configuration);
        if (Array.isArray(data.deletedRecords)) setDeletedRecords(data.deletedRecords);
        if (Array.isArray(data.activity)) setActivity(data.activity);
      } catch {
        setNotice("Updates from another portal tab could not be read.");
      }
    }

    window.addEventListener("storage", syncFromOtherTab);
    return () => window.removeEventListener("storage", syncFromOtherTab);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      const data: PersistedCrmData = {
        leads, clients, followUps, quotations, users, configuration, deletedRecords, activity,
      };
      window.localStorage.setItem("sivion-crm-demo-v1", JSON.stringify(data));
    } catch {
      setNotice("Changes are visible now but could not be saved in this browser.");
    }
  }, [storageReady, leads, clients, followUps, quotations, users, configuration, deletedRecords, activity]);

  const bdes = useMemo<Bde[]>(
    () => users.filter((user) => user.role === "BDE").map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      status: user.status,
      approval: user.approval ?? "Approved",
    })),
    [users],
  );
  const ownerName = useCallback(
    (id: string) => users.find((user) => user.id === id)?.name || "",
    [users],
  );
  const activityBde = useCallback((id: string | undefined) => {
    const bde = users.find((user) => user.id === id && user.role === "BDE");
    return { bdeId: bde?.id, bdeName: bde?.name ?? "Unassigned" };
  }, [users]);
  const clearNotice = useCallback(() => setNotice(""), []);

  const assignLead = useCallback((leadId: string, bdeId: string) => {
    const selected = users.find((user) => user.id === bdeId && user.role === "BDE");
    const lead = leads.find((item) => item.id === leadId);
    if (!selected || !lead || selected.status !== "Active" || (selected.approval ?? "Approved") !== "Approved") {
      setNotice("Select an active, approved BDE.");
      return false;
    }

    setLeads((current) => current.map((item) => item.id === leadId ? { ...item, ownerId: selected.id } : item));
    setActivity((current) => addActivity(
      current, "Lead assigned", `${lead.company} · Assigned to ${selected.name}.`, lead.id, activityBde(selected.id),
    ));
    setNotice(`${lead.name} assigned to ${selected.name}. Demo changes are temporary.`);
    return true;
  }, [activityBde, leads, users]);

  const updateBde = useCallback((
    bdeId: string,
    action: "approve" | "reject" | "deactivate" | "reactivate",
  ) => {
    const selected = users.find((user) => user.id === bdeId && user.role === "BDE");
    if (!selected) {
      setNotice("That BDE account was not found.");
      return;
    }
    setUsers((current) => current.map((user) => {
      if (user.id !== bdeId) return user;
      if (action === "deactivate") return { ...user, status: "Inactive" };
      if (action === "reactivate") return { ...user, status: "Active" };
      return action === "approve"
        ? { ...user, approval: "Approved", status: "Active" }
        : { ...user, approval: "Rejected", status: "Inactive" };
    }));
    const label = { approve: "approved", reject: "rejected", deactivate: "deactivated", reactivate: "reactivated" }[action];
    setNotice(`${selected.name} account ${label}. Demo changes are temporary.`);
  }, [users]);

  const saveUser = useCallback((draft: UserDraft, id?: string) => {
    const duplicate = users.some((user) => user.email.trim().toLowerCase() === draft.email.trim().toLowerCase() && user.id !== id);
    if (duplicate) {
      setNotice("A user with this email address already exists.");
      return false;
    }
    if (id) {
      const current = users.find((user) => user.id === id);
      if (!current) {
        setNotice("That user could not be found.");
        return false;
      }
      setUsers((items) => items.map((user) => user.id === id
        ? { ...user, ...draft, approval: draft.role === "BDE" ? user.approval ?? "Approved" : undefined }
        : user));
      setNotice(`${draft.name}'s details were updated. Demo changes are temporary.`);
    } else {
      const user: AdminUser = {
        ...draft,
        id: makeId("usr"),
        createdAt: new Date().toISOString(),
        ...(draft.role === "BDE" ? { approval: "Approved" as const } : {}),
      };
      setUsers((items) => [user, ...items]);
      setNotice(`${draft.name} was added. Demo changes are temporary.`);
    }
    return true;
  }, [users]);

  const toggleUserStatus = useCallback((id: string) => {
    const selected = users.find((user) => user.id === id);
    if (!selected) {
      setNotice("That user could not be found.");
      return;
    }
    const status = selected.status === "Active" ? "Inactive" : "Active";
    setUsers((items) => items.map((user) => user.id === id ? { ...user, status } : user));
    setNotice(`${selected.name}'s account is now ${status.toLowerCase()}. Demo changes are temporary.`);
  }, [users]);

  const approveUser = useCallback((id: string, approved: boolean) => {
    const selected = users.find((user) => user.id === id && user.role === "BDE");
    if (!selected) {
      setNotice("That BDE account could not be found.");
      return;
    }
    setUsers((items) => items.map((user) => user.id === id
      ? { ...user, approval: approved ? "Approved" : "Rejected", status: approved ? "Active" : "Inactive" }
      : user));
    setNotice(`${selected.name}'s BDE request was ${approved ? "approved" : "rejected"}. Demo changes are temporary.`);
  }, [users]);

  const recordPasswordReset = useCallback((id: string) => {
    const selected = users.find((user) => user.id === id);
    if (!selected) {
      setNotice("That user could not be found.");
      return;
    }
    setNotice(`Password reset action recorded for ${selected.name}. No password is stored or sent in this demo.`);
  }, [users]);

  const saveLead = useCallback((draft: LeadDraft, id?: string, allowDuplicate = false, actorBdeId?: string) => {
    if (!draft.company.trim() || !draft.name.trim() || !draft.country?.trim()
      || !draft.service.trim() || !draft.source.trim() || (!draft.email.trim() && !draft.phone.trim())) {
      setNotice("Add a company, contact, country, service, source, and at least one usable contact method.");
      return false;
    }
    const duplicate = leads.find((lead) =>
      lead.id !== id
      && ((draft.email && lead.email.trim().toLowerCase() === draft.email.trim().toLowerCase())
        || (draft.phone && lead.phone.replace(/\D/g, "") === draft.phone.replace(/\D/g, ""))),
    );
    if (duplicate && !allowDuplicate) {
      setNotice(`Possible duplicate lead found: ${duplicate.company} (${duplicate.id}).`);
      return false;
    }
    if (id) {
      const previous = leads.find((lead) => lead.id === id);
      if (!previous) {
        setNotice("That lead could not be found.");
        return false;
      }
      setLeads((items) => items.map((lead) => lead.id === id ? { ...lead, ...draft } : lead));
      const labels: [keyof LeadDraft, string][] = [
        ["name", "Contact"], ["company", "Company"], ["email", "Email"], ["phone", "Phone"],
        ["country", "Country"], ["service", "Service"], ["source", "Source"], ["generatedBy", "Generated by"],
        ["status", "Status"], ["priority", "Priority"], ["ownerId", "Assigned BDE"],
        ["nextFollowUp", "Next follow-up"], ["response", "Latest response"], ["requirement", "Requirement"],
      ];
      const changes = labels
        .filter(([key]) => (previous[key] ?? "") !== (draft[key] ?? ""))
        .map(([key, label]) => {
          const value = (next: LeadDraft) => key === "ownerId"
            ? ownerName(next.ownerId) || "Unassigned"
            : String(next[key] || "—");
          return `${label}: ${value(previous)} → ${value(draft)}`;
        });
      setActivity((items) => addActivity(
        items,
        "Lead updated",
        changes.length ? `Updated ${draft.company}: ${changes.join("; ")}.` : `Saved ${draft.company}; no lead fields changed.`,
        id,
        activityBde(actorBdeId ?? draft.ownerId),
      ));
      setNotice(`${draft.company} was updated. Demo changes are temporary.`);
    } else {
      const nextNumber = Math.max(0, ...leads.map((lead) => Number(lead.id.match(/(\d+)$/)?.[1] ?? 0))) + 1;
      const leadId = `SIV-L-${String(nextNumber).padStart(6, "0")}`;
      const lead: Lead = { ...draft, id: leadId, submittedAt: new Date().toISOString() };
      setLeads((items) => [lead, ...items]);
      setActivity((items) => addActivity(
        items,
        "New lead created",
        `Created ${lead.company} · ${lead.name}; status: ${lead.status}; service: ${lead.service}; source: ${lead.source}; next follow-up: ${lead.nextFollowUp || "Not scheduled"}.`,
        lead.id,
        activityBde(actorBdeId ?? lead.ownerId),
      ));
      setNotice(`${lead.company} was added. Demo changes are temporary.`);
    }
    return true;
  }, [activityBde, leads, ownerName]);

  const updateLeadStatus = useCallback((leadId: string, status: string, actorBdeId?: string) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead || !["New Lead", "Contacted", "Interested", "Meeting Scheduled", "Requirement Received", "Quotation Sent", "Negotiation", "Lost", "On Hold"].includes(status)) {
      setNotice("Select an active lead and a valid status. Use Convert to Client to mark a lead won.");
      return false;
    }
    setLeads((items) => items.map((item) => item.id === leadId ? { ...item, status } : item));
    const closure = status === "Lost" ? ` Closure details: ${lead.response.trim() || "No closure details recorded."}` : "";
    setActivity((items) => addActivity(
      items,
      status === "Lost" ? "Lead closed as Lost" : "Lead status changed",
      `${lead.company}: ${lead.status} → ${status}.${closure}`,
      leadId,
      activityBde(actorBdeId ?? lead.ownerId),
    ));
    setNotice(`${lead.company} status updated to ${status}.`);
    return true;
  }, [activityBde, leads]);

  const convertLead = useCallback((leadId: string, actorBdeId?: string) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) {
      setNotice("That lead could not be found.");
      return false;
    }
    if (lead.status === "Converted/Won") {
      setNotice("This lead has already been converted.");
      return false;
    }
    const existing = clients.find((client) => client.company.trim().toLowerCase() === lead.company.trim().toLowerCase());
    const nextNumber = Math.max(0, ...clients.map((client) => Number(client.id.match(/(\d+)$/)?.[1] ?? 0))) + 1;
    const client: Client = existing ?? {
      id: `SIV-C-${String(nextNumber).padStart(6, "0")}`,
      company: lead.company,
      country: "India",
      website: "",
      category: lead.service,
      status: "Active",
      contact: lead.name,
      email: lead.email,
      phone: lead.phone,
      ownerId: lead.ownerId,
      sourceLeadId: lead.id,
      createdAt: new Date().toISOString(),
    };
    if (!existing) setClients((items) => [client, ...items]);
    setLeads((items) => items.map((item) => item.id === leadId ? { ...item, status: "Converted/Won" } : item));
    setActivity((items) => addActivity(
      items,
      "Lead converted to client",
      `${lead.company}: ${lead.status} → Converted/Won; linked to client ${client.id} (${client.company}).`,
      leadId,
      activityBde(actorBdeId ?? lead.ownerId),
    ));
    setNotice(existing ? `${lead.company} was linked to existing client ${existing.id}.` : `${lead.company} was converted to client ${client.id}.`);
    return true;
  }, [activityBde, clients, leads]);

  const saveClient = useCallback((draft: ClientDraft, id?: string) => {
    const company = draft.company.trim();
    if (!company || !draft.contact.trim() || (!draft.email.trim() && !draft.phone.trim())) {
      setNotice("Add a company, contact name, and at least one contact method.");
      return false;
    }
    const duplicate = clients.find((client) => client.id !== id && (
      client.company.trim().toLowerCase() === company.toLowerCase()
      || (draft.website && client.website.trim().toLowerCase() === draft.website.trim().toLowerCase())
    ));
    if (duplicate) {
      setNotice(`Possible duplicate client: ${duplicate.company} (${duplicate.id}). Review the existing record before saving.`);
      return false;
    }
    if (id) {
      if (!clients.some((client) => client.id === id)) {
        setNotice("That client could not be found.");
        return false;
      }
      setClients((items) => items.map((client) => client.id === id ? { ...client, ...draft, company } : client));
    } else {
      const nextNumber = Math.max(0, ...clients.map((client) => Number(client.id.match(/(\d+)$/)?.[1] ?? 0))) + 1;
      setClients((items) => [{
        ...draft,
        company,
        id: `SIV-C-${String(nextNumber).padStart(6, "0")}`,
        createdAt: new Date().toISOString(),
      }, ...items]);
    }
    setNotice(`${company} was ${id ? "updated" : "added"} to clients.`);
    return true;
  }, [clients]);

  const saveFollowUp = useCallback((draft: FollowUpDraft, id?: string, actorBdeId?: string) => {
    const lead = leads.find((item) => item.id === draft.leadId);
    if (!lead || !draft.scheduledDate || !draft.scheduledTime || !draft.notes.trim()) {
      setNotice("Select a lead and add a date, time, and follow-up details.");
      return false;
    }
    if (draft.status === "Completed" && !draft.outcome.trim()) {
      setNotice("Add an outcome before completing a follow-up.");
      return false;
    }
    const existing = id ? followUps.find((item) => item.id === id) : undefined;
    if (id && !existing) {
      setNotice("That follow-up could not be found.");
      return false;
    }
    if (existing?.status === "Completed" && draft.status === "Completed") {
      setNotice("This follow-up is already completed. Change another field to explicitly edit it.");
      return false;
    }
    const nextItem: FollowUp = {
      ...draft,
      id: id ?? makeId("FU"),
      ownerId: existing?.ownerId ?? actorBdeId ?? lead.ownerId ?? currentBdeId,
    };
    setFollowUps((items) => id
      ? items.map((item) => item.id === id ? nextItem : item)
      : [nextItem, ...items]);
    if (draft.status === "Completed") {
      setLeads((items) => items.map((item) => item.id === lead.id
        ? { ...item, response: draft.outcome.trim() }
        : item));
    } else if (draft.status === "Planned" || draft.status === "Rescheduled") {
      setLeads((items) => items.map((item) => item.id === lead.id
        ? { ...item, nextFollowUp: draft.scheduledDate }
        : item));
    }
    const meeting = draft.channel === "Meeting";
    const title = meeting
      ? `Meeting ${draft.status === "Completed" ? "completed" : draft.status === "Cancelled" ? "cancelled" : draft.status === "Rescheduled" ? "rescheduled" : id ? "updated" : "scheduled"}`
      : draft.status === "Completed" ? "Client communication recorded" : `Follow-up ${draft.status.toLowerCase()}`;
    const nextFollowUp = draft.status === "Planned" || draft.status === "Rescheduled"
      ? draft.scheduledDate
      : lead.nextFollowUp;
    setActivity((items) => addActivity(
      items,
      title,
      [
        `${id ? "Updated" : "Created"} ${draft.channel.toLowerCase()} activity for ${lead.company}`,
        `scheduled ${draft.scheduledDate} ${draft.scheduledTime}`,
        `status: ${draft.status}`,
        `details: ${draft.notes.trim()}`,
        draft.outcome.trim() ? `outcome: ${draft.outcome.trim()}` : "",
        `next follow-up: ${nextFollowUp || "Not scheduled"}`,
      ].filter(Boolean).join("; ") + ".",
      lead.id,
      activityBde(actorBdeId ?? nextItem.ownerId),
    ));
    setNotice(`Follow-up ${id ? "updated" : "added"}.`);
    return true;
  }, [activityBde, followUps, leads]);

  const saveQuotation = useCallback((draft: QuotationDraft, id?: string) => {
    const lead = leads.find((item) => item.id === draft.leadId);
    if (!lead || !draft.title.trim() || !draft.currency.trim() || draft.total < 0 || !draft.validUntil) {
      setNotice("Select a lead and provide a title, currency, non-negative total, and validity date.");
      return false;
    }
    const existing = id ? quotations.find((item) => item.id === id) : undefined;
    if (id && !existing) {
      setNotice("That quotation could not be found.");
      return false;
    }
    if (existing?.status === "Sent" || existing?.status === "Accepted") {
      setNotice("A sent or accepted quotation cannot be overwritten. Create a new revision.");
      return false;
    }
    if (id) {
      setQuotations((items) => items.map((item) => item.id === id
        ? { ...item, ...draft, title: draft.title.trim(), updatedAt: new Date().toISOString().slice(0, 10) }
        : item));
    } else {
      const year = new Date().getFullYear();
      const nextNumber = Math.max(0, ...quotations
        .filter((item) => item.id.startsWith(`QT-${year}-`))
        .map((item) => Number(item.id.split("-").pop() ?? 0))) + 1;
      setQuotations((items) => [{
        ...draft,
        title: draft.title.trim(),
        id: `QT-${year}-${String(nextNumber).padStart(3, "0")}`,
        updatedAt: new Date().toISOString().slice(0, 10),
      }, ...items]);
    }
    setNotice(`Quotation ${id ? "updated" : "created"} for ${lead.company}.`);
    return true;
  }, [leads, quotations]);

  const softDeleteLead = useCallback((id: string) => {
    const lead = leads.find((item) => item.id === id);
    if (!lead) {
      setNotice("That lead could not be found.");
      return;
    }
    const deleted: DeletedRecord = {
      id: makeId("DEL-L"),
      type: "Lead",
      company: lead.company,
      contact: lead.name,
      deletedBy: "Sivion Admin",
      deletedAt: new Date().toISOString(),
      lead,
    };
    setLeads((items) => items.filter((item) => item.id !== id));
    setDeletedRecords((items) => [deleted, ...items]);
    setNotice(`${lead.company} was moved to the recycle bin. Demo changes are temporary.`);
  }, [leads]);

  const softDeleteClient = useCallback((id: string, reason: string) => {
    const client = clients.find((item) => item.id === id);
    if (!client || !reason.trim()) {
      setNotice(client ? "Add a reason before moving a client to the recycle bin." : "That client could not be found.");
      return false;
    }
    const relatedLead = leads.some((lead) => lead.company.trim().toLowerCase() === client.company.trim().toLowerCase()
      && !["Converted/Won", "Lost"].includes(lead.status));
    if (relatedLead) {
      setNotice("Resolve active related leads before soft-deleting this client.");
      return false;
    }
    const deleted: DeletedRecord = {
      id: makeId("DEL-C"),
      type: "Client",
      company: client.company,
      contact: client.contact,
      deletedBy: "Sivion Admin",
      deletedAt: new Date().toISOString(),
      client,
    };
    setClients((items) => items.filter((item) => item.id !== id));
    setDeletedRecords((items) => [deleted, ...items]);
    setNotice(`${client.company} was moved to the recycle bin. Reason: ${reason.trim()}`);
    return true;
  }, [clients, leads]);

  const saveConfigurationItem = useCallback((
    type: ConfigurationType,
    draft: Pick<ConfigurationItem, "name" | "description">,
    id?: string,
  ) => {
    const duplicate = configuration[type].some((item) =>
      item.name.trim().toLowerCase() === draft.name.trim().toLowerCase() && item.id !== id,
    );
    if (duplicate) {
      setNotice(`A ${type.slice(0, -1)} with this name already exists.`);
      return false;
    }
    const previous = id ? configuration[type].find((item) => item.id === id) : undefined;
    if (id && !previous) {
      setNotice("That configuration item could not be found.");
      return false;
    }
    setConfiguration((current) => ({
      ...current,
      [type]: id
        ? current[type].map((item) => item.id === id ? { ...item, ...draft } : item)
        : [{ ...draft, id: makeId(type.slice(0, -1)), status: "Active" as const }, ...current[type]],
    }));
    if (previous && previous.name !== draft.name) {
      const leadField = { services: "service", sources: "source", statuses: "status", priorities: "priority" }[type] as
        "service" | "source" | "status" | "priority";
      setLeads((items) => items.map((lead) => lead[leadField] === previous.name ? { ...lead, [leadField]: draft.name } : lead));
    }
    setNotice(`${draft.name} was ${id ? "updated" : "added"}. Demo changes are temporary.`);
    return true;
  }, [configuration]);

  const toggleConfigurationItem = useCallback((type: ConfigurationType, id: string) => {
    const selected = configuration[type].find((item) => item.id === id);
    if (!selected) {
      setNotice("That configuration item could not be found.");
      return;
    }
    const status = selected.status === "Active" ? "Inactive" : "Active";
    setConfiguration((current) => ({
      ...current,
      [type]: current[type].map((item) => item.id === id ? { ...item, status } : item),
    }));
    setNotice(`${selected.name} is now ${status.toLowerCase()}. Demo changes are temporary.`);
  }, [configuration]);

  const restoreRecord = useCallback((id: string) => {
    const record = deletedRecords.find((item) => item.id === id);
    if (!record) {
      setNotice("That deleted record could not be found.");
      return;
    }
    const restoredLead = record.lead;
    if (record.type === "Lead" && restoredLead) {
      setLeads((items) => items.some((lead) => lead.id === restoredLead.id) ? items : [restoredLead, ...items]);
      setActivity((items) => addActivity(
        items,
        "Lead restored",
        `Restored ${record.company} · ${record.contact}.`,
        restoredLead.id,
        activityBde(restoredLead.ownerId),
      ));
    } else if (record.type === "Client") {
      const restoredClient = record.client;
      if (restoredClient) {
        const duplicate = clients.some((client) => client.id !== restoredClient.id
          && client.company.trim().toLowerCase() === restoredClient.company.trim().toLowerCase());
        if (duplicate) {
          setNotice("A client with this company name is already active. Resolve the duplicate before restoring.");
          return;
        }
        setClients((items) => items.some((client) => client.id === restoredClient.id) ? items : [restoredClient, ...items]);
      } else {
        setRestoredClients((items) => [record, ...items.filter((item) => item.id !== record.id)]);
      }
    }
    setDeletedRecords((items) => items.filter((item) => item.id !== id));
    setNotice(`${record.company} was restored to ${record.type.toLowerCase()} records. Demo changes are temporary.`);
  }, [activityBde, clients, deletedRecords]);

  const value = useMemo(() => ({
    leads, clients, followUps, quotations, users, bdes, configuration, deletedRecords, restoredClients, activity, notice, ownerName, clearNotice,
    assignLead, updateBde, saveUser, toggleUserStatus, approveUser, recordPasswordReset,
    saveLead, updateLeadStatus, convertLead, saveClient, saveFollowUp, saveQuotation,
    softDeleteLead, softDeleteClient, saveConfigurationItem, toggleConfigurationItem, restoreRecord,
  }), [
    leads, clients, followUps, quotations, users, bdes, configuration, deletedRecords, restoredClients, activity, notice, ownerName, clearNotice,
    assignLead, updateBde, saveUser, toggleUserStatus, approveUser, recordPasswordReset,
    saveLead, updateLeadStatus, convertLead, saveClient, saveFollowUp, saveQuotation,
    softDeleteLead, softDeleteClient, saveConfigurationItem, toggleConfigurationItem, restoreRecord,
  ]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdmin must be used inside AdminProvider.");
  return context;
}
