"use client";

import type { ReactNode } from "react";
import { useAdmin } from "../admin/AdminProvider";
import { currentBdeId } from "./bde-data";

export function BdeProvider({ children }: { children: ReactNode }) {
  return children;
}

export function useBde() {
  const crm = useAdmin();
  return {
    leads: crm.leads,
    followUps: crm.followUps,
    quotations: crm.quotations,
    ownerName: crm.ownerName,
    bdes: crm.bdes,
    notice: crm.notice,
    clearNotice: crm.clearNotice,
    updateLeadStatus: (leadId: string, status: string) => crm.updateLeadStatus(leadId, status, currentBdeId),
    convertLead: (leadId: string) => crm.convertLead(leadId, currentBdeId),
    saveLead: (draft: Parameters<typeof crm.saveLead>[0], id?: string, allowDuplicate?: boolean) =>
      crm.saveLead(draft, id, allowDuplicate, currentBdeId),
    saveFollowUp: (draft: Parameters<typeof crm.saveFollowUp>[0], id?: string) =>
      crm.saveFollowUp(draft, id, currentBdeId),
  };
}
