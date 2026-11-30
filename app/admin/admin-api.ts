import type {
  AdminUser,
  ConfigurationItem,
  ConfigurationType,
  DeletedRecord,
  Lead,
} from "./admin-data";

export type AdminApi = {
  listLeads(): Promise<Lead[]>;
  saveLead(lead: Lead, id?: string): Promise<Lead>;
  listUsers(): Promise<AdminUser[]>;
  saveUser(user: AdminUser, id?: string): Promise<AdminUser>;
  listConfiguration(type: ConfigurationType): Promise<ConfigurationItem[]>;
  saveConfiguration(type: ConfigurationType, item: ConfigurationItem, id?: string): Promise<ConfigurationItem>;
  listDeletedRecords(): Promise<DeletedRecord[]>;
  restoreRecord(id: string): Promise<void>;
};

// The API contract is defined here; no backend routes or authentication scheme
// are assumed until the CRM API is approved and available.
