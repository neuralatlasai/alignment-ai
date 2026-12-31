/** Puts fitted lines on the page. */
import type { Setting } from "./flush.ts";
import { h } from "./dom.ts";

/** How far under the top of a line box one type size high the baseline sits. Every browser rounds this its own way, so it is measured on the page itself. */
let rise = 0.8;
export function readRise() {
  const mark = h("i", { style: "display:inline-block" }), line = h("div", { class: "head", style: "visibility:hidden;top:0" }, "H", mark);
  document.body.append(line);
  rise = (mark.getBoundingClientRect().bottom - line.getBoundingClientRect().top) / 100;
  line.remove();
}

/** Every letter of a line by itself, exactly where it stood, so that one of them can fall out of line. */
export function apart(line: HTMLElement) {
  const text = line.firstChild as Text, all = line.getBoundingClientRect(), wide = parseFloat(getComputedStyle(line).width), range = document.createRange();
  const boxes = [...text.data].map((_, k) => { range.setStart(text, k); range.setEnd(text, k + 1); const b = range.getBoundingClientRect(); return [(b.left - all.left) / all.width * wide, b.width / all.width * wide] as const; });
  line.style.width = wide + "px";
  line.replaceChildren(...[...text.data].map((c, k) => {
    const i = h("i", {}, c), [x, w] = boxes[k]!, chance = (n: number) => ((k + 1) * n) % 1 - 0.5;
    i.style.cssText = `left:${x.toFixed(2)}px;width:${w.toFixed(2)}px;--k:${k};--x:${(chance(0.618) * 60).toFixed(0)}px;--y:${(chance(0.7549) * 190).toFixed(0)}px;--turn:${(chance(0.5698) * 70).toFixed(0)}deg;--foot:${(rise * 100).toFixed(1)}px`;
    return i;
  }));
}

/** Set lines so that their ink ends `high` pixels from the top of the element. All type is set at one size and scaled, so that the browser can use the same cuts again on the next page. */
export function lines(el: HTMLElement, set: Setting, high: number, bits: (line: string) => Node[]) {
  const n = set.lines.length, leading = set.size * set.leading, last = high - set.down * set.size;
  el.replaceChildren(...set.lines.flatMap((l, i) => {
    const s = h("span", {}, ...bits(l.text));
    s.style.cssText = `font-stretch:${l.width}%;transform:translate(${(-l.pull * set.size).toFixed(2)}px,${(last - (n - 1 - i) * leading - rise * set.size).toFixed(2)}px) scale(${((set.size * l.scale) / 100).toFixed(5)},${(set.size / 100).toFixed(5)})`;
    return [s, document.createTextNode(" ")];
  }));
}
