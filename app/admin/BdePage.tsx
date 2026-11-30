"use client";

import styles from "./admin.module.css";
import { useAdmin } from "./AdminProvider";
import { statusStyle } from "./admin-data";

export default function BdePage() {
  const { leads, bdes, updateBde } = useAdmin();
  const approvedCount = bdes.filter(
    (bde) => bde.approval === "Approved" && bde.status === "Active",
  ).length;
  const pendingCount = bdes.filter((bde) => bde.approval === "Pending").length;

  return (
    <div className={styles.content}>
      <div className={styles.pageIntro}>
        <p>Review access requests and manage BDE onboarding approvals.</p>
        <div className={styles.teamSummary}>
          <span><i /> {approvedCount} approved</span>
          <span><i /> {pendingCount} pending</span>
        </div>
      </div>
      <section className={`${styles.panel} ${styles.listPanel}`}>
        <div className={styles.listToolbar}>
          <div className={styles.panelHeading}>
            <div>
              <h2>Business development team <span className={styles.count}>{bdes.length}</span></h2>
              <p>Account status and approvals are local demo state.</p>
            </div>
          </div>
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Team member</th><th>Account status</th><th>Approval</th>
                <th>Active leads</th><th>Access management</th>
              </tr>
            </thead>
            <tbody>
              {bdes.map((bde) => (
                <tr key={bde.id}>
                  <td>
                    <div className={styles.userCell}>
                      <span>{bde.name.slice(0, 1)}</span>
                      <div><strong>{bde.name}</strong><small>{bde.email}</small></div>
                    </div>
                  </td>
                  <td>
                    <span className={`${styles.pill} ${styles[`pill_${statusStyle(bde.status)}`] || ""}`}>
                      {bde.status}
                    </span>
                  </td>
                  <td>
                    <span className={`${styles.pill} ${styles[`pill_${statusStyle(bde.approval)}`] || ""}`}>
                      {bde.approval}
                    </span>
                  </td>
                  <td>
                    {leads.filter(
                      (lead) => lead.ownerId === bde.id && !["Converted/Won", "Lost"].includes(lead.status),
                    ).length}
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      {bde.approval !== "Approved" && (
                        <button
                          type="button"
                          className={styles.approveButton}
                          onClick={() => updateBde(bde.id, "approve")}
                        >
                          Approve
                        </button>
                      )}
                      {bde.approval === "Pending" && (
                        <button
                          type="button"
                          className={styles.rejectButton}
                          onClick={() => updateBde(bde.id, "reject")}
                        >
                          Reject access
                        </button>
                      )}
                      {bde.approval === "Approved" && bde.status === "Active" && (
                        <button type="button" onClick={() => updateBde(bde.id, "deactivate")}>
                          Deactivate
                        </button>
                      )}
                      {bde.approval === "Approved" && bde.status === "Inactive" && (
                        <button
                          type="button"
                          className={styles.approveButton}
                          onClick={() => updateBde(bde.id, "reactivate")}
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className={styles.dataNote}>User creation, roles, and password reset require a connected CRM API.</p>
    </div>
  );
}
