import type { Question } from "@/types/question";
import { randomInt, randomUUID } from "node:crypto";

// The model supplies the numbers. Construct the four options independently
// of the model so it can neither set the answer key nor grade an attempt.
export function buildVariant(base: Question, n: number, m: number): Question {
  if (base.purpose !== "practice" || !Number.isInteger(n) || !Number.isInteger(m) ||
      n < 4 || n > 9 || m < 2 || m > 4) throw new Error("Invalid practice parameters");

  let prompt: string;
  let answers: string[];
  let errors: string[];
  let explanation: string;
  switch (base.concept) {
    case "distributing_negative_coefficient":
      prompt = `Expand $-${n}(x - ${m})$.`;
      answers = [`-${n}x + ${n*m}`, `-${n}x - ${n*m}`, `-${n}x + ${m}`, `${n}x - ${n*m}`];
      errors = ["Lost the second negative sign", "Skipped multiplying the constant", "Ignored the negative factor"];
      explanation = "Multiply both terms by the negative factor. The constant becomes positive.";
      break;
    case "elimination_of_a_variable": {
      const x = n + m;
      prompt = `Solve $x+y=${x+m}$ and $x-y=${n}$.`;
      answers = [[x,m],[m,x],[2*x,m],[x,-m]].map(([a,b]) => `x=${a}, y=${b}`);
      errors = ["Swapped the variables", "Forgot to divide after eliminating", "Reversed the subtraction"];
      explanation = "Add the equations, divide by two and substitute back.";
      break;
    }
    case "index_laws":
      prompt = `Write $2^{${n}} \\times 2^{${m}}$ as a single power of two.`;
      answers = [n+m,n*m,n-m,n].map(power => `2^{${power}}`);
      errors = ["Multiplied powers instead of adding", "Used the division rule", "Omitted the second power"];
      explanation = "The bases match, so add the exponents.";
      break;
    case "triangle_angle_sum": {
      const a = 5*n + 1, b = 10*m + 2;
      prompt = `A triangle has angles of $${a}^\\circ$ and $${b}^\\circ$. Find the third angle.`;
      answers = [180-a-b,a+b,180-a,180-b].map(angle => `${angle}^\\circ`);
      errors = ["Stopped after adding", "Omitted the second angle", "Omitted the first angle"];
      explanation = "Subtract both known angles from 180 degrees.";
      break;
    }
    default: throw new Error("Unsupported concept");
  }
  const letters = ["A", "B", "C", "D"];
  const position = randomInt(4);
  const options = Object.fromEntries(letters.map((letter, i) =>
    [letter, "$" + answers[(i - position + 4) % 4] + "$"]));
  return {
    ...base, id: randomUUID(), questionText: prompt, options, explanation,
    correctOption: letters[position],
    distractors: errors.map((misconception, i) => ({
      option: letters[(position + i + 1) % 4], misconception,
      errorType: i === 0 ? "conceptual" : "procedural", explanation,
    })),
  };
}
