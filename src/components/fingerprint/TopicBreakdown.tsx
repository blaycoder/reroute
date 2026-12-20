import { Clock3, Gauge, Target } from "lucide-react";
import type { TopicProfile } from "@/types/learner-state";
import styles from "./Results.module.css";

export function TopicBreakdown({ profiles, priority }: {
  profiles: Record<string, TopicProfile>;
  priority: string | null;
}) {
  const topics = Object.entries(profiles).sort(([, a], [, b]) => b.priorityScore - a.priorityScore);
  return (
    <section className={styles.topics} aria-label="Topic breakdown">
      <h2>How each topic went</h2>
      <p>Time is the average per question. Confidence uses your rating when available and your answering patterns otherwise.</p>
      {topics.map(([name, profile]) => (
        <article key={name}>
          <h3>{name}{name === priority && profile.accuracy < 1 && <span>Focus first</span>}</h3>
          <dl>
            <div><dt><Target aria-hidden />Accuracy</dt><dd>{Math.round(profile.accuracy * 100)}%</dd></div>
            <div><dt><Clock3 aria-hidden />Time</dt><dd>{Math.round(profile.avgSpeedSeconds)}s</dd></div>
            <div><dt><Gauge aria-hidden />Confidence</dt><dd className="capitalize">{profile.confidence}</dd></div>
          </dl>
        </article>
      ))}
    </section>
  );
}
