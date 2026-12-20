import { Card } from "@/components/ui/Card";
import { MathText } from "@/components/ui/MathText";
import type { HeadlineDiagnosis } from "@/types/learner-state";

export interface AIDiagnosisCardProps {
  diagnosis: HeadlineDiagnosis;
  className?: string;
}

export function AIDiagnosisCard({ diagnosis, className }: AIDiagnosisCardProps) {
  return (
    <Card className={className}>
      <h2 className="text-small font-semibold text-textPrimary">
        A hint for your next try
      </h2>
      <MathText
        text={diagnosis.diagnosis}
        className="mt-sm text-body leading-relaxed text-textPrimary"
      />
      <p className="mt-sm text-micro text-textMuted">{diagnosis.topic}</p>
    </Card>
  );
}
