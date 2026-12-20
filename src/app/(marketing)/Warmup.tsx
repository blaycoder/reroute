"use client";

import { useState } from "react";
import styles from "./landing.module.css";

const rounds = [
  { name: "Algebra", art: <><path fill="#ffba47" d="M84 30l18 68H66z"/><path d="M27 39h114M43 40L20 75h46L43 40m82 0-23 35h46l-23-35"/><path fill="#fff" d="M20 75a23 17 0 0 0 46 0zm82 0a23 17 0 0 0 46 0z"/><text x="43" y="70">x</text><text x="125" y="70">5</text></>,
    prompt: "If 3x + 6 = 21, what’s x?", options: [3, 5, 7, 9], answer: 5, hint: "Subtract 6 from both sides first.", why: "3x = 15, so divide by 3 to get x = 5." },
  { name: "Geometry", art: <><path fill="#ff956b" d="M30 96V17l106 79z"/><path fill="#fff" d="M50 96V76H30"/><path d="M105 96q0-12 7-18M60 29l63 46"/><text x="68" y="84">θ</text></>,
    prompt: "Two angles in a triangle are 90° and 35°. What’s the third?", options: ["45°", "65°", "55°", "75°"], answer: "55°", hint: "The three angles add up to 180°.", why: "180° − 90° − 35° = 55°." },
  { name: "Indices", art: <><path fill="#fff" d="M31 41l42-23 42 23v48L73 109 31 89z"/><path fill="#ab92fa" d="M73 109V63l42-22v48z"/><path fill="#d9ceff" d="M31 41l42-23 42 23-42 22z"/><text x="52" y="83">2</text><text x="130" y="37">³</text></>,
    prompt: "What’s 2³ × 2²?", options: [10, 12, 16, 32], answer: 32, hint: "Same base? Add the powers when multiplying.", why: "2³ × 2² = 2⁵ = 32." },
  { name: "Simultaneous Equations", art: <><path d="M38 14v88M19 87h132"/><path stroke="#247b66" strokeWidth="6" d="M32 100l99-85"/><path stroke="#e16434" strokeWidth="6" d="M22 21l124 65"/><circle cx="86" cy="54" r="9" fill="#ffda78"/></>,
    prompt: "If x + y = 10 and x − y = 2, what’s x?", options: [6, 4, 8, 5], answer: 6, hint: "Add the equations to cancel out y.", why: "Adding gives 2x = 12, so x = 6." },
];

export default function Warmup() {
  const [index, setIndex] = useState(0);
  const [choice, choose] = useState<number | string>();
  const round = rounds[index];
  const solved = choice === round.answer;
  function select(i: number) {
    setIndex(i);
    choose(undefined);
  }
  return (
    <section id="warmup" className={styles.warm}>
      <h2>Fancy a quick round?</h2>
      <p>Pick a JAMB Maths topic. No timer, no score, just a warm-up.</p>
      <div className={styles.topics}>
        {rounds.map(({ name, art }, i) => (
          <button key={name} aria-pressed={i === index} onClick={() => i !== index && select(i)}>
            <svg viewBox="0 0 168 120" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden>{art}</svg>
            {name}
          </button>
        ))}
      </div>
      <div className={styles.quiz}>
        <h3 aria-live="polite">{round.prompt}</h3>
        <div>{round.options.map(option => (
          <button key={option} disabled={solved} aria-pressed={choice === option} onClick={() => choose(option)}>{option}</button>
        ))}</div>
        <p role="status">{choice === undefined ? "Tap your answer." : solved ? "You got it! " + round.why : "Try again. " + round.hint}</p>
        {solved && <button className={styles.next} onClick={() => select((index + 1) % rounds.length)}>Next topic →</button>}
      </div>
    </section>
  );
}