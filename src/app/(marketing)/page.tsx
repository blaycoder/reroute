import Warmup from "./Warmup";
import Link from "next/link";
import { ArrowRight, Route, GraduationCap, CircleArrowDown, ScanSearch, NotebookPen, ChartNoAxesCombined, Plus } from "lucide-react";
import styles from "./landing.module.css";


export const metadata = {
  title: "ReRoute | Find your next study move",
  description: "Discover where you get stuck, practise one skill at a time and see what clicks. Try ReRoute with JAMB Mathematics.",
};

const steps = [
  [NotebookPen, "Try 12 questions", "Work through Algebra, Geometry, Indices and Simultaneous Equations. Take your time and tell us how sure you feel after each answer."],
  [ScanSearch, "Find your focus", "See how you answered, where you slowed down and which topic to tackle first."],
  [ChartNoAxesCombined, "Practise and check", "Follow a worked example, try it yourself and compare your results on a fresh set of questions."],
] as const;

const questions = [
  ["Can I practise other subjects?", "ReRoute helps you figure out what to study next. We’re starting with JAMB Mathematics. It’s the only subject available right now."],
  ["What if I keep getting the same question wrong?", "Your learning fingerprint highlights patterns in your answers. For example, if negative signs trip you up in Algebra, start with the guided example and practise each step before trying again."],
  ["Will this predict my JAMB score?", "No. Your Readiness Index reflects how you did in practice. Use it to guide your revision, not to predict your exam result."],
  ["What do I need to get started?", "Have your target JAMB score in mind and keep a pen and paper nearby for working out. You can start without creating an account."],
];

function Start({ compact = false }) {
  return <Link className={styles.start} href="/onboarding">{compact ? "Get started" : "Try 12 questions"} <ArrowRight size={19} aria-hidden /></Link>;
}

export default function MarketingPage() {
  return (
    <div className={styles.page} id="top">
      <header>
        <a className={styles.brand} href="#top"><Route aria-hidden size={32} />ReRoute</a>
        <nav aria-label="Main"><a href="#warmup">Play a round</a><a href="#how">How it works</a><a href="#faq">FAQs</a></nav>
        <Start compact />
      </header>
      <main>
        <section className={styles.hero}>
          <div>
            <span className={styles.tag}><GraduationCap size={20} aria-hidden />Now playing · JAMB Mathematics</span>
            <h1>Get unstuck.<br /><em>Level up.<svg viewBox="0 0 400 20" aria-hidden><path d="M5 14Q164 -3 394 10Q180 6 54 18" /></svg></em></h1>
            <p>Same mock score. Again? ReRoute helps you spot what’s tripping you up, practise that skill and see what finally clicks.</p>
            <div className={styles.actions}><Start /><a href="#warmup"><CircleArrowDown size={21} aria-hidden />Play a quick round</a></div>
          </div>
          <div className={styles.art} aria-hidden />
        </section>
        <Warmup />
        <section id="how" className={styles.how}>
          <h2>From “I’m lost” to “I’ve got this”</h2>
          <div className={styles.steps}>
            {steps.map(([Icon, title, description], i) => (
              <article key={title}><div><Icon size={26} aria-hidden />Step 0{i + 1}</div><h3>{title}</h3><p>{description}</p></article>
            ))}
          </div>
        </section>
        <section className={styles.faq} id="faq">
          <h2>Before you start</h2>
          {questions.map(([title, answer]) => <details key={title}><summary>{title}<Plus size={22} aria-hidden /></summary><p>{answer}</p></details>)}
          <Start />
        </section>
      </main>
      <footer className={styles.footer}>
        <div>
          <div>
            <a className={styles.brand} href="#top"><Route aria-hidden size={32} />ReRoute</a>
            <p>A study buddy for the bits that haven’t clicked yet.</p>
          </div>
          <div><h3>Explore</h3><a href="#warmup">Quick round</a><a href="#how">How it works</a><a href="#faq">FAQs</a></div>
          <div><h3>Study now</h3><Link href="/onboarding">JAMB Mathematics <ArrowRight size={17} aria-hidden /></Link><p>12 questions · 4 topics</p></div>
        </div>
        <div><small>© {new Date().getFullYear()} ReRoute</small><a href="#top">Back to top ↑</a></div>
      </footer>
    </div>
  );
}
