import type { NextAction } from "@/lib/rules-engine";
import type { Question } from "@/types/question";

// Paraphrased syllabus objectives, with our own teaching cues. Source mirror:
// https://jamb-gov.org/wp-content/uploads/2024/01/Mathematics-Syllabus.pdf
const notes = [
  {
    topic: "Algebra", subtopic: "Expansion of Brackets", concept: "distributing_negative_coefficient",
    objective: "Polynomials: multiply and simplify algebraic expressions.",
    rule: "Multiply every term inside the bracket by the outside factor, including its sign.",
    cue: "Which signs meet when you multiply the last term?",
  },
  {
    topic: "Geometry", subtopic: "Angles in a Triangle", concept: "triangle_angle_sum",
    objective: "Euclidean geometry: use angle relationships to find missing angles.",
    rule: "The interior angles of a plane triangle total 180 degrees. Subtract the sum of the known angles from that total.",
    cue: "Which two angles should you add before subtracting?",
  },
  {
    topic: "Indices", subtopic: "Laws of Indices", concept: "index_laws",
    objective: "Indices: use exponent laws to simplify expressions.",
    rule: "With a common positive base, add powers for multiplication and subtract for division. Multiply the powers for a power raised to another power.",
    cue: "Which operation connects the powers?",
  },
  {
    topic: "Simultaneous Equations", subtopic: "Elimination", concept: "elimination_of_a_variable",
    objective: "Polynomials: solve simultaneous equations and check the solution.",
    rule: "Match the coefficients of one variable. Add equations for opposite coefficients or subtract for equal ones. Substitute back and check both equations.",
    cue: "Which variable can you make disappear first?",
  },
];

export function retrieveNote(question: Pick<Question, "topic" | "subtopic" | "concept">) {
  return notes.find(note => note.topic === question.topic &&
    note.subtopic === question.subtopic && note.concept === question.concept);
}

export const coaching: Record<NextAction, string> = {
  concept_explanation_guided_example: "Start with the rule. Point to the part of the example where it applies.",
  worked_example_practice: "Cover the next line of the example. Try the step yourself before you peek.",
  contextual_practice: "Imagine explaining this to a classmate. What do you know and what are you looking for?",
  accuracy_intervention: "Slow down for one step. Check each sign and number against the original question.",
  timed_practice: "Find the shortest first step. Try it again with fewer pauses once it feels familiar.",
  misconception_check: "Predict the first move before reading on. Compare your prediction with the example.",
  confidence_building_practice: "Start with one step you feel sure about. Use the example to check it.",
  foundational_remediation: "Focus on just the first line. Say the rule aloud before moving on.",
  targeted_practice_default: "Try the example on paper, then check your steps against the working.",
};
