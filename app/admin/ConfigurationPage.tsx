"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./admin.module.css";
import { useAdmin } from "./AdminProvider";
import type { ConfigurationItem, ConfigurationType } from "./admin-data";

const tabs: { id: ConfigurationType; label: string; description: string }[] = [
  { id: "services", label: "Service categories", description: "Services that can be associated with an enquiry." },
  { id: "sources", label: "Lead sources", description: "Where a lead originated." },
  { id: "statuses", label: "Lead statuses", description: "Stages in the approved lead lifecycle." },
  { id: "priorities", label: "Priorities", description: "Urgency and attention levels for leads." },
];

export default function ConfigurationPage() {
  const { configuration, saveConfigurationItem, toggleConfigurationItem } = useAdmin();
  const [activeTab, setActiveTab] = useState<ConfigurationType>("services");
  const [editing, setEditing] = useState<ConfigurationItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const currentTab = tabs.find((tab) => tab.id === activeTab)!;
  const items = configuration[activeTab];

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setFormOpen(true);
  }

  function openEdit(item: ConfigurationItem) {
    setEditing(item);
    setName(item.name);
    setDescription(item.description);
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveConfigurationItem(activeTab, { name: name.trim(), description: description.trim() }, editing?.id)) {
      setFormOpen(false);
    }
  }

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p>Maintain the controlled values used across lead capture and qualification.</p>
        <span className={styles.readOnlyTag}>ADMIN CONFIGURATION · DEMO</span>
      </div>
      <section className={`${styles.panel} ${styles.configPanel}`}>
        <div className={styles.configTabs} role="tablist" aria-label="Configuration categories">
          {tabs.map((tab) => (
            <button type="button" role="tab" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? styles.configTabActive : ""} key={tab.id} onClick={() => setActiveTab(tab.id)}>
              {tab.label}<span>{configuration[tab.id].length}</span>
            </button>
          ))}
        </div>
        <div className={styles.configContent}>
          <div className={styles.configHeading}>
            <div><h2>{currentTab.label}</h2><p>{currentTab.description}</p></div>
            <button type="button" className={styles.primaryButton} onClick={openCreate}><b>＋</b> Add item</button>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Name</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{items.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.name}</strong></td>
                  <td>{item.description || <span className={styles.tableMuted}>No description</span>}</td>
                  <td><span className={`${styles.pill} ${styles[`pill_${item.status}`]}`}>{item.status}</span></td>
                  <td><div className={styles.rowActions}><button type="button" onClick={() => openEdit(item)}>Edit</button><button type="button" onClick={() => toggleConfigurationItem(activeTab, item.id)}>{item.status === "Active" ? "Deactivate" : "Activate"}</button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className={styles.formHint}>Inactive values remain on historical records and are omitted from new lead forms. Configuration changes are demo-only.</p>
        </div>
      </section>
      {formOpen && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className={`${styles.modal} ${styles.adminModal}`} role="dialog" aria-modal="true" aria-labelledby="config-form-title">
            <div className={styles.modalHeading}><div><span>{currentTab.label.toUpperCase()}</span><h2 id="config-form-title">{editing ? "Edit item" : "Add item"}</h2></div><button type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button></div>
            <form className={styles.adminForm} onSubmit={save}>
              <label>Name<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label>
              <label>Description<textarea maxLength={300} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
              <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className={styles.primaryButton}>{editing ? "Save changes" : "Add item"}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
