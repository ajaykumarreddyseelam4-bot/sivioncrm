"use client";

import { useMemo, useState } from "react";
import styles from "./admin.module.css";
import { useAdmin } from "./AdminProvider";
import { formatDate } from "./admin-data";
import type { DeletedRecord } from "./admin-data";

export default function RecycleBinPage() {
  const { deletedRecords, restoreRecord } = useAdmin();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [restoring, setRestoring] = useState<DeletedRecord | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return deletedRecords.filter((record) =>
      (typeFilter === "all" || record.type.toLowerCase() === typeFilter)
      && (!needle || `${record.id} ${record.company} ${record.contact} ${record.deletedBy}`.toLowerCase().includes(needle)),
    );
  }, [deletedRecords, query, typeFilter]);

  function confirmRestore() {
    if (!restoring) return;
    restoreRecord(restoring.id);
    setRestoring(null);
  }

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p>Review soft-deleted leads and clients before restoring them.</p>
        <span className={styles.readOnlyTag}>RESTORE ONLY · DEMO</span>
      </div>
      <section className={`${styles.panel} ${styles.listPanel}`}>
        <div className={styles.listToolbar}>
          <div className={styles.panelHeading}><div><h2>Deleted records <span className={styles.count}>{filtered.length}</span></h2><p>Deleted items remain here until restored.</p></div></div>
          <div className={styles.filters}>
            <label className={styles.search}><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search deleted records…" aria-label="Search deleted records" /></label>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by record type"><option value="all">All record types</option><option value="lead">Leads</option><option value="client">Clients</option></select>
          </div>
        </div>
        {!filtered.length ? <div className={styles.empty}><strong>Recycle bin is empty</strong><p>No deleted records match these filters.</p></div> : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Record</th><th>Type</th><th>Deleted by</th><th>Deleted on</th><th>Action</th></tr></thead>
              <tbody>{filtered.map((record) => (
                <tr key={record.id}>
                  <td><strong>{record.company}</strong><small>{record.contact} · {record.id}</small></td>
                  <td><span className={styles.typeTag}>{record.type}</span></td>
                  <td>{record.deletedBy}</td>
                  <td>{formatDate(record.deletedAt, true)}</td>
                  <td><button type="button" className={styles.rowActionButton} onClick={() => setRestoring(record)}>Restore</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
      <p className={styles.dataNote}>Showing {filtered.length} of {deletedRecords.length} demo deleted records. Permanent deletion is not available in this V1 screen.</p>
      {restoring && (
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setRestoring(null); }}>
          <section className={`${styles.modal} ${styles.confirmModal}`} role="alertdialog" aria-modal="true" aria-labelledby="restore-title">
            <div className={styles.modalHeading}><div><span>RECYCLE BIN</span><h2 id="restore-title">Restore this {restoring.type.toLowerCase()}?</h2></div><button type="button" aria-label="Close dialog" onClick={() => setRestoring(null)}>×</button></div>
            <p><strong>{restoring.company}</strong> — {restoring.contact} will be returned to active records. This demo does not update a backend.</p>
            <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setRestoring(null)}>Cancel</button><button type="button" className={styles.primaryButton} onClick={confirmRestore}>Confirm restore</button></div>
          </section>
        </div>
      )}
    </div>
  );
}
