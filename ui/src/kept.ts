/** The reader's own line: links they keep, in order, and the brief that turns it into a lesson. Stays in this browser. */
import { type Link, dateText, idOf, KINDS } from "./data.ts";

const STORE = "alignment.kept";

export class Kept {
  /** Links in the order they were kept. */
  links: number[];
  private readonly all: readonly Link[];

  constructor(all: readonly Link[]) {
    this.all = all;
    const byId = new Map(all.map((l, i) => [idOf(l.url), i]));
    let saved: unknown = [];
    try { saved = JSON.parse(localStorage.getItem(STORE) ?? "[]"); } catch { /* no storage, or not ours */ }
    this.links = Array.isArray(saved) ? saved.flatMap((id) => byId.get(String(id)) ?? []) : [];
  }

  has(link: number) { return this.links.includes(link); }

  toggle(link: number): boolean {
    const had = this.has(link);
    this.links = had ? this.links.filter((l) => l !== link) : [...this.links, link];
    try { localStorage.setItem(STORE, JSON.stringify(this.links.map((l) => idOf(this.all[l]!.url)))); } catch { /* private window */ }
    return !had;
  }
}

/** What to hand to an AI so that it teaches and tests, and never takes the reading away. */
export function brief(links: readonly Link[]): string {
  const one = links.length === 1;
  const list = links.map((l, i) => [
    `${one ? "" : `${i + 1}. `}${l.headline}`,
    l.title && `"${l.title}"`,
    [l.source, KINDS[l.kind], dateText(l.date)].filter(Boolean).join(", "),
    l.url,
  ].filter(Boolean).join("\n"));
  return [
    `I want to become an AI alignment researcher. ${one ? "This is what I am reading." : "These are the pieces I am reading, in this order."}`,
    ...list,
    `${one ? "Open the link" : "Open each link"} and work from the source, not from memory. If you cannot open ${one ? "it" : "one"}, say so and ask me to paste the text.`,
    `${one ? "Tell" : "For each one, tell"} me what it claims, what the evidence is, what would prove it wrong, and what it leaves open.${one ? "" : " Then show me how they connect and where they disagree."}`,
    "Then test me, one question at a time. Start easy and get harder. Do not move on until I can explain it back to you in my own words.",
    `Last, name three questions ${one ? "it does not answer" : "none of them answers"}, and what a first experiment on each could look like.`,
  ].join("\n\n");
}
