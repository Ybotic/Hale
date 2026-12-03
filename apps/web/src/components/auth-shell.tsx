import Link from "next/link";
import { Leaf } from "lucide-react";
import type { ReactNode } from "react";
import { familyEditorialFonts } from "./family-fonts";
import styles from "./auth-shell.module.css";

const SIGNUP_STEPS = (patient: boolean) => ["Your account", patient ? "Your space" : "Your voice", "You’re ready"];

// One centered, top-aligned column. Top alignment keeps the heading fixed in place when the
// content below changes height (switching account type, ticking the terms box, Clerk steps).
export function AuthShell({ children, signup = false, step = 0, patient = false }: { children: ReactNode; signup?: boolean; step?: number; patient?: boolean }) {
  const steps = SIGNUP_STEPS(patient);
  return <div className={`auth-page ${styles.shell} ${familyEditorialFonts}`}>
    <a className="skip-link" href="#auth-main">Skip to content</a>
    <header className={styles.top}>
      <Link href="/" className={styles.brand} aria-label="Hale home"><Leaf size={22} strokeWidth={1.8} aria-hidden />hale.</Link>
      <p className={styles.switch}>
        <span>{signup ? "Already have an account?" : "New to Hale?"}</span>
        <Link href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link>
      </p>
    </header>
    <main id="auth-main" className={styles.main}>
      {signup && <ol className={styles.steps} aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} data-done={index < step || undefined} data-active={index <= step || undefined}>
          <span className={styles.stepBar} aria-hidden />
          <span className={styles.stepLabel}>{label}</span>
        </li>)}
      </ol>}
      {children}
    </main>
    <footer className={styles.footer}>
      <span>A personal memory aid, not a medical service.</span>
      <Link href="/terms">Terms</Link>
    </footer>
  </div>;
}
