/** The 19 topics in reading order. `film` is the glass thickness in nanometres; it only ever grows along the line. */
export interface Topic {
  name: string;
  /** Short enough for a phone. */
  short: string;
  film: number;
  /** The one question all its links try to answer. */
  question: string;
}

const t = (name: string, short: string, film: number, question: string): Topic => ({ name, short, film, question });

export const TOPICS: readonly Topic[] = [
  t("Alignment agendas and overviews", "Agendas", 90, "What would it take to get this right?"),
  t("Human feedback and reward learning", "Feedback", 101, "Can it learn what we want from what we choose?"),
  t("Reward hacking and specification gaming", "Reward hacking", 118, "What does it do when the score is wrong?"),
  t("Scalable oversight and debate", "Oversight", 138, "How do you check work you can’t do yourself?"),
  t("Constitutions, values and character", "Values", 252, "Whose values, and who writes them down?"),
  t("Honesty and sycophancy", "Honesty", 264, "Will it tell you what you don’t want to hear?"),
  t("Interpretability", "Interpretability", 280, "Can we read what it is thinking?"),
  t("Chain-of-thought monitoring", "Reasoning", 298, "Is that really why it did it?"),
  t("Deception, scheming and sandbagging", "Deception", 316, "Would you know if it was pretending?"),
  t("Emergent misalignment and generalization", "Emergent", 338, "How does one bad lesson spread?"),
  t("AI control and loss of control", "Control", 360, "Could we still stop it?"),
  t("Agent safety", "Agents", 424, "What happens when it can act?"),
  t("Multi-agent and cooperative AI", "Multi-agent", 442, "What do they do when they meet?"),
  t("Jailbreaks and robustness", "Jailbreaks", 462, "What does it take to break it?"),
  t("Safeguards, unlearning and misuse", "Safeguards", 482, "How do you keep it out of the wrong hands?"),
  t("Evaluations and benchmarks", "Evaluations", 502, "How would we know it’s safe?"),
  t("Formal guarantees and agent foundations", "Foundations", 526, "Can anything be proven?"),
  t("Governance and safety frameworks", "Governance", 560, "Who gets to decide?"),
  t("Model welfare", "Welfare", 640, "What do we owe it?"),
];
