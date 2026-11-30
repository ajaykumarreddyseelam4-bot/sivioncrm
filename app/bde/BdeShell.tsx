"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { currentBde } from "./bde-data";
import { useBde } from "./BdeProvider";
import styles from "./bde.module.css";
import { isPortalSignedIn } from "../shared/portal-auth";

const navigation = [
  { href: "/bde", label: "Dashboard", icon: "DB" },
  { href: "/bde/leads", label: "Lead management", icon: "LD" },
  { href: "/bde/clients", label: "Clients", icon: "CL" },
  { href: "/bde/follow-ups", label: "Follow-ups", icon: "FU" },
  { href: "/bde/quotations", label: "Quotations", icon: "QT" },
  { href: "/bde/reports", label: "Operational reports", icon: "RP" },
];

const titles: Record<string, string> = {
  "/bde": "Dashboard",
  "/bde/leads": "Lead Management",
  "/bde/clients": "Client Management",
  "/bde/follow-ups": "Follow-up Management",
  "/bde/quotations": "Quotation Management",
  "/bde/reports": "Operational Reports",
};

export default function BdeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<"checking" | "signed-in" | "signed-out" | "error">("checking");
  const { notice, clearNotice } = useBde();
  const title = pathname.startsWith("/bde/leads/") ? "Lead Details" : titles[pathname] ?? "BDE Portal";
  const initials = currentBde.name.split(" ").map((part) => part[0]).slice(0, 2).join("");

  useEffect(() => {
    if (pathname === "/bde/login") return;

    try {
      if (isPortalSignedIn("bde")) {
        setAuthStatus("signed-in");
      } else {
        setAuthStatus("signed-out");
        router.replace("/bde/login");
      }
    } catch {
      setAuthStatus("error");
    }
  }, [pathname, router]);

  if (pathname === "/bde/login") return children;
  if (authStatus === "checking" || authStatus === "signed-out") return null;
  if (authStatus === "error") return <p role="alert">Portal sign-in state could not be checked. Enable browser storage and reload.</p>;

  return (
    <div className={styles.portal}>
      <aside className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}>
        <Link href="/bde" className={styles.brand} onClick={() => setMenuOpen(false)}>
          <span className={styles.brandMark}>S</span>
          <span>SIVION <small>GLOBAL TECHNOLOGIES</small></span>
        </Link>
        <p className={styles.navCaption}>BDE WORKSPACE</p>
        <nav className={styles.navigation} aria-label="BDE pages">
          {navigation.map((item) => {
            const active = item.href === "/bde"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${active ? styles.navActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className={styles.sidebarBottom}>
          <p className={styles.demoNote}>Prototype mode · Shared changes are saved in this browser only. This is not secured login.</p>
          <div className={styles.profile}>
            <span className={styles.avatar}>{initials}</span>
            <span><strong>{currentBde.name}</strong><small>Business Development Executive</small></span>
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
            <p className={styles.breadcrumb}>BDE Portal <span>/</span> Sivion CRM</p>
            <h1>{title}</h1>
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