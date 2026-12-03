import Link from "next/link";
import { BookOpenText, CalendarDays, HeartHandshake, Leaf, LockKeyhole, Mic, Pill, Search, Trash2, UserRoundCheck, Users } from "lucide-react";
import { familyEditorialFonts } from "../family-fonts";
import { TranscriptDemo } from "./transcript-demo";
import styles from "./landing.module.css";

type Cta = { href: string; label: string };

// In live mode /demo is a route handler (sets the guest cookie), so CTAs pointing at it use a
// plain anchor rather than <Link>, which could prefetch it.
function CtaLink({ cta, className }: { cta: Cta; className: string }) {
  return cta.href.startsWith("/demo") ? <a href={cta.href} className={className}>{cta.label}</a> : <Link href={cta.href} className={className}>{cta.label}</Link>;
}

export function Landing({ demo }: { demo: boolean }) {
  // Most visitors arrive from a link and want to see the product, so the demo leads in both modes.
  const primary: Cta = demo ? { href: "/family/overview", label: "Explore the demo" } : { href: "/demo", label: "Explore the demo" };
  const secondary: Cta = demo ? { href: "/patient/today", label: "See the patient view" } : { href: "/signup", label: "Create your space" };

  return (
    <div className={`${styles.page} ${familyEditorialFonts}`}>
      <a className="skip-link" href="#main">Skip to content</a>

      <header className={styles.nav}>
        <Link href="/" className={styles.brand} aria-label="Hale home"><Leaf size={22} strokeWidth={1.8} aria-hidden />hale.</Link>
        <nav aria-label="Page sections" className={styles.navLinks}>
          <a href="#how">How it works</a>
          <a href="#family">For families</a>
          <a href="#privacy">Privacy</a>
        </nav>
        <div className={styles.navActions}>
          {!demo && <Link href="/login" className={styles.navLogin}>Log in</Link>}
          <CtaLink cta={primary} className={styles.btnSmall} />
        </div>
      </header>

      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <h1 id="hero-title" className={styles.heroTitle}>For the conversations you’ll want to remember.</h1>
            <p className={styles.lede}>
              Hale listens quietly in the background and keeps only your voice, from a doctor’s visit to a Sunday phone call.
              It turns what you say into notes your whole family can come back to, and flags early signs worth a closer look.
            </p>
            <div className={styles.ctaRow}>
              <CtaLink cta={primary} className={styles.btn} />
              <CtaLink cta={secondary} className={styles.btnGhost} />
            </div>
            <p className={styles.fine}>{demo ? "Made for people living with memory loss, and the families who help them." : "The demo needs no account. It opens a fictional family’s dashboard."}</p>
          </div>
          <div className={styles.heroDemo}>
            <TranscriptDemo />
          </div>
        </section>

        <section id="how" className={styles.how} aria-labelledby="how-title">
          <h2 id="how-title" className={styles.sectionTitle}>How it works</h2>
          <ol className={styles.steps}>
            <li>
              <span className={styles.stepNum} aria-hidden>1</span>
              <Mic className={styles.stepIcon} size={22} aria-hidden />
              <h3>Hale listens for your voice</h3>
              <p>Like “Hey Siri,” Hale listens quietly in the background. It keeps only speech that matches your voice profile and lets everything else go.</p>
            </li>
            <li>
              <span className={styles.stepNum} aria-hidden>2</span>
              <BookOpenText className={styles.stepIcon} size={22} aria-hidden />
              <h3>Hale writes it down and watches for flags</h3>
              <p>You get a transcript of what you said. Hale pulls out appointments and plans, and flags signs like repeated questions or forgotten events that can point to amnesia or other conditions, each linked to the moment it was said.</p>
            </li>
            <li>
              <span className={styles.stepNum} aria-hidden>3</span>
              <Search className={styles.stepIcon} size={22} aria-hidden />
              <h3>Come back to it</h3>
              <p>Browse the day on a calendar, read past conversations, or just ask. Every week, Hale puts together a report your doctor can use to spot early signs of amnesia.</p>
            </li>
          </ol>
        </section>

        <section className={styles.ask} aria-labelledby="ask-title">
          <div className={styles.askCopy}>
            <h2 id="ask-title" className={styles.sectionTitle}>Ask, and see where the answer came from.</h2>
            <p>Hale only answers from what was actually recorded. If it wasn’t said, Hale says so instead of guessing.</p>
          </div>
          <div className={styles.chat} role="img" aria-label="Example: Margaret asks when her check-up is, and Hale answers with the conversation it came from">
            <p className={styles.bubbleMe}>When is my check-up?</p>
            <div className={styles.bubbleHale}>
              <p>On the 24th, with Dr. Patel. You mentioned the change at lunch with Grace on Tuesday.</p>
              <span className={styles.source}><CalendarDays size={14} aria-hidden />From Lunch with Grace, Tuesday at 12:17 PM</span>
            </div>
          </div>
        </section>

        <section id="family" className={styles.split} aria-labelledby="split-title">
          <h2 id="split-title" className={styles.srOnly}>Two views of the same memories</h2>
          <article className={styles.side}>
            <h3 className={styles.sideTitle}>For the person remembering</h3>
            <p className={styles.sideLede}>A calm phone screen with large buttons, readable type, and a voice you can talk to.</p>
            <ul className={styles.ticks}>
              <li><Mic size={18} aria-hidden />Set up your voice profile once, then just talk</li>
              <li><HeartHandshake size={18} aria-hidden />A short “today” page of what happened and who was there</li>
              <li><Pill size={18} aria-hidden />Medication and appointment reminders on the Home Screen</li>
            </ul>
          </article>
          <article className={`${styles.side} ${styles.sideDark}`}>
            <h3 className={styles.sideTitle}>For the family helping out</h3>
            <p className={styles.sideLede}>Stay close from across town, or across the country, without needing a phone call to catch up.</p>
            <ul className={styles.ticks}>
              <li><CalendarDays size={18} aria-hidden />A calendar of conversations, visits, and appointments</li>
              <li><Users size={18} aria-hidden />Invite siblings and carers with exactly the access they need</li>
              <li><BookOpenText size={18} aria-hidden />Weekly reports that help doctors spot signs of memory loss over time</li>
            </ul>
          </article>
        </section>

        <section id="privacy" className={styles.privacy} aria-labelledby="privacy-title">
          <h2 id="privacy-title" className={styles.sectionTitle}>The patient stays in charge.</h2>
          <ul className={styles.promises}>
            <li><Mic size={20} aria-hidden /><div><h3>Only your voice is kept</h3><p>Hale listens in the background, but it only keeps speech that matches your voice profile. Other voices in the room are discarded.</p></div></li>
            <li><UserRoundCheck size={20} aria-hidden /><div><h3>Sharing is by invitation</h3><p>Family members only see what the patient’s space allows. Access can be removed at any time.</p></div></li>
            <li><Trash2 size={20} aria-hidden /><div><h3>Audio deletes itself</h3><p>Raw recordings are removed after seven days. The notes and transcript stay; the sound doesn’t.</p></div></li>
            <li><LockKeyhole size={20} aria-hidden /><div><h3>A memory aid, not a doctor</h3><p>Hale flags patterns worth raising with a doctor. It doesn’t diagnose, treat, or give medical advice.</p></div></li>
          </ul>
        </section>

        <section className={styles.closing} aria-labelledby="closing-title">
          <q className={styles.closingQuote}>We should do this more often.</q>
          <h2 id="closing-title" className={styles.closingTitle}>Start with one conversation.</h2>
          <div className={styles.ctaRow}>
            <CtaLink cta={primary} className={styles.btnLight} />
            <CtaLink cta={secondary} className={styles.btnGhostLight} />
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <span className={styles.brand}><Leaf size={18} strokeWidth={1.8} aria-hidden />hale.</span>
        <span>Your memories, always within reach.</span>
        <Link href="/terms">Terms</Link>
      </footer>
    </div>
  );
}
