/** A short way to make elements. */
type Props = Record<string, string | number | boolean | undefined>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: (Node | string | undefined)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== false) el.setAttribute(k, v === true ? "" : String(v));
  el.append(...kids.filter((k) => k !== undefined));
  return el;
}

const ICONS = {
  out: "M3 0h11v11h-3V5.100L2.100 14 0 11.900 8.900 3H3z",
  next: "m4.500 0 7 7-7 7-2-2 5-5-5-5z",
  before: "M9.500 0 2.500 7l7 7 2-2-5-5 5-5z",
} as const;
export function icon(name: keyof typeof ICONS): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 14 14");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", ICONS[name]);
  path.setAttribute("fill", "currentColor");
  svg.append(path);
  return svg;
}
export const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

let pen: CanvasRenderingContext2D | undefined;
/** Set width of a bold line of the body face at 1 px, so that words can be chosen to fit before they are on the page. */
export function wide(text: string) {
  pen ??= document.createElement("canvas").getContext("2d")!;
  pen.font = "700 100px Zen";
  return pen.measureText(text).width / 100;
}
