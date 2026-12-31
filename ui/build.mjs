// Turns pipeline/links.csv and src/ into one page, index.html, that needs no server and no network.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { csv } from "./src/csv.ts";
import { compose } from "./src/picture/compose.ts";
import { pack as packPicture } from "./src/picture/recipe.ts";
import { filmMap } from "./src/filmmap.ts";
import { hash } from "./src/hash.ts";
import { EACH, NONE } from "./src/thread.ts";
import { TOPICS } from "./src/topics.ts";
import { letters } from "./letters.mjs";

const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), "utf8");
const file = (p) => readFileSync(here("./node_modules/" + p)), font = (p) => file(p).toString("base64");
const ANYBODY = "@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2", ANYEXT = ANYBODY.replace("latin", "latin-ext");

// One line through everything: topic, then papers, lab pages, blogs. The sort is stable, so source rank and date keep their order.
const links = csv(read("../pipeline/links.csv")).sort((a, b) => a.topic - b.topic || a.file - b.file);
const labs = [...new Set(links.map((l) => l.rank_as || l.source))];
const same = (a, b) => a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");
/** A page's own title without the marks that only its own page can show: small colour pictures and invisible spaces. */
const plain = (t) => t.replace(/\p{Emoji_Presentation}|.\ufe0f|[\u200b\ufeff]/gu, "").replace(/\u2011/g, "-").replace(/\s+/g, " ").trim();
/** Quotes and apostrophes as a typesetter sets them. */
const typeset = (t) => t.replace(/(^|[\s(\[{“‘/—–-])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(\[{“/—–-])'(?=\d\ds?\b)/g, "$1’").replace(/(^|[\s(\[{“/—–-])'(?=\S)/g, "$1‘").replace(/'/g, "’");
const headlines = links.map((l) => typeset(l.headline));

// For every link the closest ones before and after it. Two numbers a place are enough for 65,535 links.
const place = new Map(links.map((l, i) => [hash(l.url).toString(36), i])), close = new Uint16Array(links.length * EACH * 2).fill(NONE);
for (const c of csv(read("../pipeline/close.csv"))) {
  const at = (id) => { const i = place.get(id); if (i === undefined) throw new Error(`close.csv names a link that is not in links.csv: ${id}. Run python pipeline/close.py`); return i; };
  [c.until || c.near, c.since].forEach((ids, side) => ids.split(" ").filter(Boolean).forEach((id, k) => { close[(at(c.id) * 2 + side) * EACH + k] = at(id); }));
}
const { pictures, says } = compose(links.map((l) => ({ headline: l.headline, topic: l.topic - 1 })));
const pack = {
  labs,
  pictures: Buffer.from(pictures.flatMap(packPicture)).toString("base64"),
  says,
  rows: links.map((l) => {
    const lab = l.rank_as || l.source;
    return [Number(l.topic) - 1, Number(l.file) - 1, labs.indexOf(lab), l.source === lab ? "" : l.source, l.date, typeset(l.headline), l.url,
      same(l.title, l.headline) ? "" : typeset(plain(l.title)), /search/i.test(l.checked) ? 1 : 0];
  }),
  close: Buffer.from(close.buffer).toString("base64"),
  films: Buffer.from(filmMap()).toString("base64"),
  // every plain letter and sign, and whatever else the headlines use
  face: letters([file(ANYBODY), file(ANYEXT)], String.fromCharCode(...Array.from({ length: 95 }, (_, i) => 32 + i)) + "“”‘’–—" + headlines.join("") + TOPICS.map((t) => t.question).join("")),
};

const options = { bundle: true, minify: !process.argv.includes("--plain"), write: false, legalComments: "none", charset: "utf8", logLevel: "warning" };
const [js, css] = await Promise.all([
  build({ ...options, entryPoints: [here("./src/main.ts").pathname.replace(/^\/([A-Za-z]:)/, "$1")], target: "es2022", format: "iife" }),
  build({ ...options, external: ["ANYBODY", "ANYEXT", "ZEN500", "ZEN700"], entryPoints: [here("./src/style.css").pathname.replace(/^\/([A-Za-z]:)/, "$1")] }),
]);
const fonts = { ANYBODY, ANYEXT };
for (const w of [500, 700]) fonts["ZEN" + w] = `@fontsource/zen-kaku-gothic-new/files/zen-kaku-gothic-new-latin-${w}-normal.woff2`;

const parts = {
  "/*css*/": Object.entries(fonts).reduce((s, [k, p]) => s.replace(k, `data:font/woff2;base64,${font(p)}`), css.outputFiles[0].text),
  "/*data*/": JSON.stringify(pack).replace(/</g, "\\u003c"),
  "/*js*/": js.outputFiles[0].text.replace(/<\/script/g, "<\\/script"),
  "{{count}}": links.length.toLocaleString("en-US"),
};
const page = Object.entries(parts).reduce((s, [k, v]) => s.split(k).join(v), read("./src/page.html"));
const to = process.argv.slice(2).find((a) => !a.startsWith("--"));
writeFileSync(here(to ? "file:///" + to : "./index.html"), page);
console.log(`index.html ${(page.length / 1e6).toFixed(2)} MB, ${links.length} links, ${labs.length} labs`);
