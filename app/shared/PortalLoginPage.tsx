"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { signInToPortal } from "./portal-auth";
import styles from "./portal-login.module.css";

const portalDetails = {
  admin: {
    name: "Admin",
    heading: "Admin Portal",
    description: "Manage users, leads, configuration, and CRM operations.",
    signInLabel: "ADMINISTRATOR SIGN IN",
    home: "/admin",
  },
  bde: {
    name: "BDE",
    heading: "BDE Portal",
    description: "Manage your leads, clients, follow-ups, and quotations.",
    signInLabel: "BUSINESS DEVELOPMENT SIGN IN",
    home: "/bde",
  },
  ceo: {
    name: "CEO / MD",
    heading: "CEO / MD Portal",
    description: "Review organisation performance, pipeline, and reports.",
    signInLabel: "EXECUTIVE SIGN IN",
    home: "/ceo",
  },
} as const;

type PortalLoginPageProps = {
  portal: keyof typeof portalDetails;
};

export default function PortalLoginPage({ portal }: PortalLoginPageProps) {
  const router = useRouter();
  const details = portalDetails[portal];
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      signInToPortal(portal);
      router.push(details.home);
    } catch {
      setError("Sign-in state could not be saved. Enable browser storage and try again.");
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.loginCard} aria-labelledby="portal-login-title">
        <Link href="/" className={styles.brand} aria-label="Sivion CRM home">
          <span className={styles.brandMark}>S</span>
          <span>SIVION <small>GLOBAL TECHNOLOGIES</small></span>
        </Link>

        <p className={styles.eyebrow}>{details.signInLabel}</p>
        <h1 id="portal-login-title">Sign in to {details.heading}</h1>
        <p className={styles.description}>{details.description}</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            Work email
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          <button type="submit">Continue to {details.name}</button>
        </form>
        {error && <p role="alert">{error}</p>}

        <p className={styles.demoNotice}>
          Demo only: this form does not verify, save, or send credentials. Real authentication is not configured.
        </p>

        <nav className={styles.portalLinks} aria-label="Other portal sign-in pages">
          <span>Other portals</span>
          {Object.entries(portalDetails)
            .filter(([key]) => key !== portal)
            .map(([key, item]) => (
              <Link key={key} href={`/${key}/login`}>{item.name} sign in</Link>
            ))}
        </nav>
      </section>
    </main>
  );
}
