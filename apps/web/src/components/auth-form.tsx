"use client";

import Link from "next/link";
import { useState } from "react";
import { SignIn, SignUp, useAuth } from "@clerk/nextjs";
import { ArrowRight, Eye, LockKeyhole, ShieldCheck } from "lucide-react";
import { AuthShell } from "./auth-shell";
import { appMode } from "@/lib/app-mode";
import { Button } from "./ui/button";
import styles from "./auth-form.module.css";
import termsStyles from "./auth-terms.module.css";

const TERMS_VERSION = "2026-10-17";

// Clerk renders inside our own card, so its card chrome and duplicate heading are removed and
// its controls reuse Hale's tokens (see .clerk-auth-* in globals.css).
const appearance = {
  variables: {
    colorPrimary: "var(--primary)",
    colorText: "var(--text)",
    colorTextSecondary: "var(--muted)",
    colorBackground: "var(--surface)",
    colorInputBackground: "var(--surface)",
    colorInputText: "var(--text)",
    fontFamily: "inherit",
    fontSize: "1rem",
    borderRadius: "12px",
  },
  layout: { socialButtonsPlacement: "top" as const, socialButtonsVariant: "blockButton" as const },
  elements: {
    rootBox: { width: "100%" },
    cardBox: { width: "100%", maxWidth: "100%", boxShadow: "none", border: "none", borderRadius: 0, background: "transparent", overflow: "visible" },
    card: { width: "100%", boxShadow: "none", border: "none", borderRadius: 0, background: "transparent", padding: 0, gap: "1.25rem" },
    header: { display: "none" },
    footer: { background: "transparent", padding: 0, marginTop: "0.5rem" },
    footerAction: { display: "none" },
    formFieldLabel: "clerk-auth-label",
    formFieldInput: "clerk-auth-input",
    formFieldAction: "clerk-auth-action",
    formButtonPrimary: "clerk-auth-submit",
    socialButtonsBlockButton: "clerk-auth-social",
    dividerLine: "clerk-auth-divider-line",
    dividerText: "clerk-auth-divider-text",
    footerActionLink: "clerk-auth-link",
  },
};

function LiveAuth({ signup, patient, termsAcceptedAt }: { signup: boolean; patient: boolean; termsAcceptedAt: string | null }) {
  const { isLoaded, isSignedIn } = useAuth();
  const destination = patient ? "/patient/today" : "/signup/voice";
  if (!isLoaded) return <p role="status" className={styles.loading}>Opening a secure connection…</p>;

  if (isSignedIn) {
    const nextStep = signup
      ? patient ? "Next, create your own private patient space." : "Next, introduce yourself and choose whether to set up your voice."
      : "Your private memory space is waiting for you.";
    return <div className={styles.signedIn}>
      <ShieldCheck size={26} aria-hidden />
      <h2>You’re signed in.</h2>
      <p>{nextStep}</p>
      <Button asChild variant="primary" size="lg"><Link href={signup ? destination : "/family/overview"}>{signup ? "Continue setup" : "Open my space"}<ArrowRight aria-hidden /></Link></Button>
    </div>;
  }

  if (!signup) return <SignIn path="/login" routing="path" signUpUrl="/signup" fallbackRedirectUrl="/family/overview" appearance={appearance} />;
  if (!termsAcceptedAt) return <div className={styles.termsGate} role="status">
    <LockKeyhole size={20} aria-hidden />
    <p>Agree to the Terms of Service above to continue.</p>
  </div>;
  return <SignUp path={patient ? "/signup/patient" : "/signup"} routing="path" signInUrl="/login" forceRedirectUrl={destination} appearance={appearance} unsafeMetadata={{ termsOfServiceVersion: TERMS_VERSION, termsOfServiceAcceptedAt: termsAcceptedAt }} />;
}

// Build-time demo mode has no accounts at all; offer both workspaces directly.
function DemoWorkspaces() {
  return <div className={styles.demoWorkspaces}>
    <p>This build runs on fictional data only. Changes reset when you reload.</p>
    <Button asChild variant="primary" size="lg"><Link href="/family/overview">Open the family dashboard<ArrowRight aria-hidden /></Link></Button>
    <Button asChild variant="secondary" size="lg"><Link href="/patient/today">Open the patient view<ArrowRight aria-hidden /></Link></Button>
  </div>;
}

// A plain anchor, not <Link>: /demo is a route handler that sets a cookie, so it must not be prefetched.
function ExploreDemo() {
  return <a className={styles.demo} href="/demo">
    <span className={styles.demoIcon} aria-hidden><Eye size={20} /></span>
    <span className={styles.demoText}>
      <strong>Explore the demo</strong>
      <span>No account needed. All data is fictional.</span>
    </span>
    <ArrowRight className={styles.demoArrow} size={18} aria-hidden />
  </a>;
}

export function AuthPage({ signup = false, patient = false }: { signup?: boolean; patient?: boolean }) {
  const live = appMode === "live";
  const [termsAcceptedAt, setTermsAcceptedAt] = useState<string | null>(null);
  const title = signup ? "Create your account" : "Welcome back";
  const description = !signup
    ? "Log in to your memory space."
    : patient
      ? "Start your own memory space, and choose who can join it."
      : "Join to help someone you love keep track of what matters.";
  const termsId = patient ? "patient-terms-acceptance" : "family-terms-acceptance";

  return (
    <AuthShell signup={signup} patient={patient}>
      <div className={styles.intro}>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {signup && (
        <nav className={styles.segment} aria-label="Who is this account for?">
          <Link href="/signup" aria-current={!patient ? "page" : undefined} replace scroll={false}>I’m a family member</Link>
          <Link href="/signup/patient" aria-current={patient ? "page" : undefined} replace scroll={false}>I’m here for myself</Link>
        </nav>
      )}

      <section className={styles.card} aria-label={signup ? "Create your account" : "Log in"}>
        {live && signup && <div className={`${termsStyles.acceptance} ${styles.terms}`} role="group" aria-labelledby={`${termsId}-label`}>
          <div className={termsStyles.acceptanceControl}>
            <input id={termsId} type="checkbox" checked={termsAcceptedAt !== null} onChange={(event) => setTermsAcceptedAt(event.currentTarget.checked ? new Date().toISOString() : null)} />
            <label id={`${termsId}-label`} htmlFor={termsId}>I have read and agree to Hale’s Terms of Service.</label>
          </div>
          <Link href="/terms" target="_blank" rel="noreferrer">Read the Terms of Service<ArrowRight aria-hidden size={16} /></Link>
        </div>}
        {live ? <LiveAuth signup={signup} patient={patient} termsAcceptedAt={termsAcceptedAt} /> : <DemoWorkspaces />}
      </section>

      {live && <>
        <div className={styles.or} role="separator"><span>or</span></div>
        <ExploreDemo />
      </>}

      <p className={styles.privacy}>
        <ShieldCheck size={16} aria-hidden />
        <span>{signup ? "Creating an account doesn’t give access to anyone’s memories. The patient’s space always decides." : "Your memories stay in your circle. Access is always by permission."}</span>
      </p>
    </AuthShell>
  );
}
