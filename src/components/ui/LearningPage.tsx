import type { ComponentPropsWithoutRef } from "react";
import Link from "next/link";
import {
  Route, NotebookPen, Fingerprint, Lightbulb, PencilLine, Target, Trophy,
} from "lucide-react";
import styles from "./LearningPage.module.css";

const stages = {
  diagnostic: ["Quick check", NotebookPen, "#ffdf87"],
  fingerprint: ["Your results", Fingerprint, "#dcd2ff"],
  intervention: ["Mini lesson", Lightbulb, "#ffda78"],
  practice: ["Practice", PencilLine, "#ffc9ac"],
  reassessment: ["Skill check", Target, "#dcd2ff"],
  progress: ["Progress", Trophy, "#bcead7"],
} as const;

type Props = ComponentPropsWithoutRef<"main"> & { stage: keyof typeof stages };

export function LearningPage({ stage, children, ...props }: Props) {
  const [label, Icon, colour] = stages[stage];
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link href="/" aria-label="ReRoute home"><Route size={30} aria-hidden />ReRoute</Link>
        <span style={{ background: colour }}><Icon size={18} aria-hidden />{label}</span>
      </header>
      <div className={styles.margin} aria-hidden>
        <svg viewBox="0 0 140 290" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
          <path fill="#ffda78" d="M56 16Q57 48 81 49Q56 52 56 82Q54 52 30 49Q54 47 56 16Z"/>
          <path d="M94 26h17m-9-9v18M23 116q79 27 83 3T76 121q0 26 40 47" strokeDasharray="5 9"/>
          <path fill="#d9ceff" d="M22 229l80-39 12 80Z"/>
          <path d="M79 202l9 15 16-8"/>
        </svg>
        <svg viewBox="0 0 140 290" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
          <g transform="rotate(23 70 82)">
            <path fill="#ffda78" d="M52 38h33v92l-16 29-17-29Z"/>
            <path fill="#ffae95" d="M52 38V26q0-11 10-11h13q10 0 10 11v12Z"/>
            <path d="M52 128h33m-16-1V40m-5 110h10"/>
          </g>
          <path d="M105 126l13-7m-12 20h17M26 199h29m-15-15v29m28 40h33m-33-15h33"/>
        </svg>
      </div>
      <main className={styles.sheet} {...props}>{children}</main>
    </div>
  );
}
