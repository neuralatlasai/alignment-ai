/** The links, exactly as `pipeline/links.csv` orders them. */
import type { Face } from "./flush.ts";
import { hash } from "./hash.ts";

export const KINDS = ["Paper", "Lab page", "Blog"] as const;
export const KINDS_PLURAL = ["Papers", "Lab pages", "Blogs"] as const;

export interface Link {
  topic: number;
  kind: number;
  /** The lab it is filed under. */
  lab: string;
  /** Everyone it is from. */
  source: string;
  /** "2026-01", or empty when the page gives none. */
  date: string;
  headline: string;
  url: string;
  /** The page's own title, or empty when it adds nothing. */
  title: string;
  /** Confirmed through search because the site turns automated checks away. */
  search: boolean;
}

export type Row = [topic: number, kind: number, lab: number, source: string, date: string, headline: string, url: string, title: string, search: 0 | 1];
export interface Pack { labs: string[]; rows: Row[]; films: string; pictures: string; close: string; says: string[]; face: Face }

export const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

export const unpack = (p: Pack): Link[] =>
  p.rows.map(([topic, kind, lab, source, date, headline, url, title, search]) =>
    ({ topic, kind, lab: p.labs[lab]!, source: source || p.labs[lab]!, date, headline, url, title, search: search === 1 }));

/** Short, stable name for a link, used in the page address. */
export const idOf = (url: string) => hash(url).toString(36);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const dateText = (d: string, short = false) => {
  const [y, m] = d.split("-"), name = MONTHS[Number(m) - 1];
  return name ? `${short ? name.slice(0, 3) : name} ${y}` : (y ?? "");
};
export const siteOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");
export const number = (n: number) => n.toLocaleString("en-US");
