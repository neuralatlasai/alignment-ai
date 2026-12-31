/**
 * Tries the page in a real browser that opens no window, several parts at a time.
 *   npm run look                     every part
 *   npm run look -- keys mouse       only these, or all whose names begin so: fits
 *   npm run look -- --page=x.html    another build
 *   npm run look -- --in=firefox     or webkit, which is Safari's. First: npx playwright-core install firefox webkit
 */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright-core";
import { parts } from "./browser.mjs";

const words = process.argv.slice(2), said = (name, or) => words.find((w) => w.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const file = said("page", fileURLToPath(new URL("../index.html", import.meta.url))), hands = Number(said("hands", process.env.CI ? 2 : 5)), other = said("in");
/** Fingers can only be played in Chrome. */
const FINGERS = ["phone", "finger"];
/** Firefox remarks on things that are meant to be so: a texture it clears itself, a test server, a list that moves the ball, a context a test takes away. */
const REMARKS = /lazy initialization|bounce tracker|scroll-linked positioning|WebGL context was lost/;
const asked = words.filter((w) => !w.startsWith("--")), names = Object.keys(parts).filter((n) => (!asked.length || asked.some((a) => n.startsWith(a))) && !(other && FINGERS.includes(n)));

const html = readFileSync(file), server = createServer((q, r) => (q.url === "/" ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html) : r.writeHead(204).end()));
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/`;

/** Chrome if it is there, else Edge, else Playwright Chromium. Both draw with the real graphics chip, as a reader's browser does. */
async function launch() {
  if (other) return { firefox, webkit }[other].launch();
  if (process.env.CI) {
    return chromium.launch({
      headless: true,
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
    });
  }
  const options = { headless: true, args: ["--enable-gpu", "--ignore-gpu-blocklist"] };
  return chromium.launch({ ...options, channel: "chrome" }).catch(() => chromium.launch({ ...options, channel: "msedge" })).catch(() => chromium.launch(options));
}

const browser = await launch(), began = Date.now();
let passed = 0;
const failed = [], took = [];

async function run(name) {
  const start = Date.now(), fail = (what, seen) => failed.push(`${name}: ${what}${seen === undefined ? "" : " " + JSON.stringify(seen)}`), contexts = [];
  /** Looks until it is so, for five seconds at most. */
  const sees = async (what, look, ok, ms = 5000) => {
    const end = Date.now() + ms;
    for (;;) {
      const seen = await look();
      if (ok(seen)) return passed++;
      if (Date.now() > end) return fail(what, seen ?? null);
      await new Promise((r) => setTimeout(r, 50));
    }
  };
  const ready = async (p) => { await p.waitForFunction(() => document.body.classList.contains("on")); await p.waitForTimeout(700); };
  /** `before` runs in the page ahead of everything else. `script: false` is a page whose code never runs. */
  const open = async (options, hash = "", { before, script = true } = {}) => {
    const { isMobile, ...rest } = options, c = await browser.newContext({ ...rest, ...(other === "firefox" ? {} : { isMobile }), javaScriptEnabled: script }), p = await c.newPage();
    contexts.push(c);
    // what is copied stays in the page: a test has no business in the clipboard of whoever runs it
    await p.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.copied = text; } } }); });
    p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !(other === "firefox" && REMARKS.test(m.text()))) fail("console", m.text().slice(0, 300)); });
    p.on("pageerror", (e) => fail("error", String(e.stack).slice(0, 400)));
    if (before) await p.addInitScript(before);
    await p.goto(url + hash);
    if (script) await ready(p);
    return p;
  };
  await parts[name]({ open, sees, ready, engine: other ?? "chrome" }).catch((e) => fail("stopped", String(e).slice(0, 400)));
  for (const c of contexts) await c.close().catch(() => {});
  const elapsed = (Date.now() - start) / 1000;
  took.push([name, elapsed]);
  if (process.env.CI) console.log(`  ${name} (${elapsed.toFixed(1)}s)`);
}

// the long ones first, so no hand is left with one at the end
const slow = ["keys", "cover", "lines", "ring", "mouse", "face", "phone", "missing", "search", "thread", "finger", "list"], order = (n) => (slow.includes(n) ? slow.indexOf(n) : slow.length);
const waiting = names.sort((a, b) => order(a) - order(b));
await Promise.all(Array.from({ length: Math.min(hands, waiting.length) }, async () => { while (waiting.length) await run(waiting.shift()); }));
await browser.close();
server.close();
if (words.includes("--times")) console.log(took.sort((a, b) => b[1] - a[1]).map(([n, t]) => `${n} ${t.toFixed(1)}`).join(", "));
console.log(`${passed} passed, ${failed.length} failed in ${((Date.now() - began) / 1000).toFixed(0)} s`);
if (failed.length) { console.log(failed.join("\n")); process.exitCode = 1; }
