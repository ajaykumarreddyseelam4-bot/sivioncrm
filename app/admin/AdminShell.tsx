"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import styles from "./admin.module.css";
import { useAdmin } from "./AdminProvider";
import { isPortalSignedIn } from "../shared/portal-auth";

const adminNavigation = [
  { href: "/admin", label: "Dashboard", icon: "DB" },
  { href: "/admin/users", label: "Users", icon: "US" },
  { href: "/admin/leads", label: "Leads", icon: "LD" },
  { href: "/admin/clients", label: "Clients", icon: "CL" },
  { href: "/admin/follow-ups", label: "Follow-ups", icon: "FU" },
  { href: "/admin/quotations", label: "Quotations", icon: "QT" },
  { href: "/admin/reports", label: "Reports", icon: "RP" },
  { href: "/admin/configuration", label: "Configuration", icon: "CF" },
  { href: "/admin/recycle-bin", label: "Recycle Bin", icon: "RB" },
];

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/admin": "Dashboard",
  "/admin/users": "User Management",
  "/admin/team": "User Management",
  "/admin/leads": "Lead Management",
  "/admin/clients": "Client Management",
  "/admin/follow-ups": "Follow-up Management",
  "/admin/quotations": "Quotation Management",
  "/admin/reports": "Reports",
  "/admin/configuration": "Configuration",
  "/admin/recycle-bin": "Recycle Bin",
  "/ceo": "Executive Dashboard",
  "/ceo/leads": "Lead Overview",
  "/ceo/clients": "Client Overview",
  "/ceo/follow-ups": "Follow-up Overview",
  "/ceo/quotations": "Quotation Overview",
  "/ceo/reports": "Management Reports",
};

const ceoNavigation = [
  { href: "/ceo", label: "Dashboard", icon: "DB" },
  { href: "/ceo/leads", label: "Leads", icon: "LD" },
  { href: "/ceo/clients", label: "Clients", icon: "CL" },
  { href: "/ceo/follow-ups", label: "Follow-ups", icon: "FU" },
  { href: "/ceo/quotations", label: "Quotations", icon: "QT" },
  { href: "/ceo/reports", label: "Reports", icon: "RP" },
];

export default function AdminShell({
  children,
  mode = "Admin",
}: {
  children: ReactNode;
  mode?: "Admin" | "CEO/MD";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { bdes, notice, clearNotice } = useAdmin();
  const [menuOpen, setMenuOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<"checking" | "signed-in" | "signed-out" | "error">("checking");
  const pendingCount = bdes.filter((bde) => bde.approval === "Pending").length;
  const isCeo = mode === "CEO/MD";
  const loginPath = isCeo ? "/ceo/login" : "/admin/login";
  const navigation = isCeo ? ceoNavigation : adminNavigation;
  const pageTitle = pageTitles[pathname] || `${mode} Portal`;
  const profileName = isCeo ? "Meera Sharma" : "Sivion Admin";
  const initials = isCeo ? "MS" : "SA";

  useEffect(() => {
    if (pathname === loginPath) return;

    try {
      if (isPortalSignedIn(isCeo ? "ceo" : "admin")) {
        setAuthStatus("signed-in");
      } else {
        setAuthStatus("signed-out");
        router.replace(loginPath);
      }
    } catch {
      setAuthStatus("error");
    }
  }, [isCeo, loginPath, pathname, router]);

  if (pathname === loginPath) return children;
  if (authStatus === "checking" || authStatus === "signed-out") return null;
  if (authStatus === "error") return <p role="alert">Portal sign-in state could not be checked. Enable browser storage and reload.</p>;

  return (
    <div className={styles.portal}>
      <aside
        className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}
        style={menuOpen ? { transform: "translateX(0)", transition: "none" } : undefined}
      >
        <Link href={isCeo ? "/ceo" : "/admin"} className={styles.brand} onClick={() => setMenuOpen(false)}>
          <span className={styles.brandMark}>S</span>
          <span>SIVION <small>GLOBAL TECHNOLOGIES</small></span>
        </Link>
        <p className={styles.navCaption}>{isCeo ? "EXECUTIVE WORKSPACE" : "ADMIN WORKSPACE"}</p>
        <nav className={styles.navigation} aria-label={`${mode} pages`}>
          {navigation.map((item) => {
            const active = pathname === item.href || (pathname === "/" && !isCeo && item.href === "/admin") || (item.href !== (isCeo ? "/ceo" : "/admin") && pathname.startsWith(`${item.href}/`));
            const content = (
              <>
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
                {!isCeo && item.href === "/admin/users" && pendingCount > 0 && (
                  <span className={styles.navCount}>{pendingCount}</span>
                )}
              </>
            );
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${active ? styles.navActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {content}
              </Link>
            );
          })}
        </nav>
        <div className={styles.sidebarBottom}>
          <p className={styles.demoNote}>Prototype mode · Shared changes are saved in this browser only. This is not secured login.</p>
          <div className={styles.profile}>
            <span className={styles.avatar}>{initials}</span>
            <span><strong>{profileName}</strong><small>{mode}</small></span>
          </div>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.menuToggle}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span /><span /><span />
          </button>
          <div>
            <p className={styles.breadcrumb}>{mode} <span>/</span> Sivion CRM</p>
            <h1>{pageTitle}</h1>
          </div>
          <div className={styles.topbarMeta}>
            <span className={styles.systemStatus}><i /> Browser demo</span>
            <span className={styles.topAvatar}>{initials}</span>
          </div>
        </header>
        {notice && (
          <div className={styles.notice} role="status">
            <span>{notice}</span>
            <button type="button" aria-label="Dismiss notification" onClick={clearNotice}>×</button>
          </div>
        )}
        {children}
      </main>
      {menuOpen && <button className={styles.mobileScrim} aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}
