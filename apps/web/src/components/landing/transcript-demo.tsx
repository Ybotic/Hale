"use client";

import { CalendarDays, Image as ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./landing.module.css";

type Line = { speaker: string; before: string; mark?: string; after?: string; note?: { kind: string; icon: "calendar" | "photo"; text: string } };

const LINES: Line[] = [
  { speaker: "Grace", before: "The tomatoes finally came in? You’ll have to save me a bag." },
  {
    speaker: "Margaret",
    before: "Take two. Oh, and ",
    mark: "Dr. Patel moved my check-up to the 24th",
    after: ".",
    note: { kind: "Appointment", icon: "calendar", text: "Check-up with Dr. Patel moved to the 24th." },
  },
  {
    speaker: "Grace",
    before: "The 24th, got it. ",
    mark: "I’ll bring the old photo album on Sunday",
    after: ".",
    note: { kind: "Plan", icon: "photo", text: "Grace is visiting Sunday with the photo album." },
  },
  { speaker: "Margaret", before: "The one from the lake house? Yes, please." },
];

// Timeline: each line arrives, then each highlight sweeps and its note settles beside it.
const STEPS = LINES.length + LINES.filter((line) => line.note).length * 2;

function prefersStillness() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduceMotion === "reduce";
}

export function TranscriptDemo() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (prefersStillness()) {
      const timer = window.setTimeout(() => setStep(STEPS), 0);
      return () => window.clearTimeout(timer);
    }
    let current = 0;
    const timer = window.setInterval(() => {
      current += 1;
      setStep(current);
      if (current >= STEPS) window.clearInterval(timer);
    }, 620);
    return () => window.clearInterval(timer);
  }, []);

  let noteIndex = 0;
  return (
    <figure className={styles.transcript} aria-label="Example: a recorded lunch conversation and the memories Hale keeps from it">
      <figcaption className={styles.transcriptHead}>
        <span className={styles.recDot} aria-hidden />
        <span className={styles.transcriptTitle}>Lunch with Grace</span>
        <span className={styles.transcriptTime}>Tuesday, 12:15 PM</span>
      </figcaption>
      <ol className={styles.lines}>
        {LINES.map((line, index) => {
          const visible = step > index;
          const order = line.note ? noteIndex++ : -1;
          const marked = line.note && step > LINES.length + order * 2;
          const noted = line.note && step > LINES.length + order * 2 + 1;
          return (
            <li key={index} className={styles.line} data-visible={visible || undefined}>
              <div className={styles.utterance}>
                <span className={styles.speaker}>{line.speaker}</span>
                <q className={styles.quote}>
                  {line.before}
                  {line.mark && <mark className={styles.mark} data-on={marked || undefined}>{line.mark}</mark>}
                  {line.after}
                </q>
              </div>
              {line.note && (
                <aside className={styles.note} data-on={noted || undefined} aria-label={`Kept as a memory: ${line.note.kind}`}>
                  <span className={styles.noteKind}>
                    {line.note.icon === "calendar" ? <CalendarDays size={14} aria-hidden /> : <ImageIcon size={14} aria-hidden />}
                    {line.note.kind}
                  </span>
                  <span className={styles.noteText}>{line.note.text}</span>
                </aside>
              )}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
