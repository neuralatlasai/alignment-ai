/**
 * How long a reader waits, and how evenly the page moves. Runs by itself, one page after another: anything beside it would spoil the figures.
 *   npm run speed                    this machine, then a phone's window with the processor slowed down four times
 *   npm run speed -- desktop         only the one, or: phone
 *   npm run speed -- --page=x.html   another build
 */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const file = process.argv.find((w) => w.startsWith("--page="))?.slice(7) ?? fileURLToPath(new URL("../index.html", import.meta.url));
const html = readFileSync(file), server = createServer((q, r) => (q.url === "/" ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html) : r.writeHead(204).end()));
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/`, options = { headless: true, args: ["--enable-gpu", "--ignore-gpu-blocklist"] };
const browser = await chromium.launch({ ...options, channel: "chrome" }).catch(() => chromium.launch({ ...options, channel: "msedge" }));

/** Gaps between frames while something happens: the middle one, the 95th of a hundred, the worst. */
const pace = async (p, ms, act) => {
  await p.evaluate(() => { window.gaps = []; let last = performance.now(); const f = (t) => { window.gaps.push(t - last); last = t; window.raf = requestAnimationFrame(f); }; window.raf = requestAnimationFrame(f); });
  await act();
  await p.waitForTimeout(ms);
  return p.evaluate(() => { cancelAnimationFrame(window.raf); const g = window.gaps.slice(1).sort((a, b) => a - b), at = (s) => g[Math.min(g.length - 1, Math.floor(g.length * s))].toFixed(0); return `${at(0.5)} / ${at(0.95)} / ${g.at(-1).toFixed(0)}`; });
};

const asked = process.argv.slice(2).filter((w) => !w.startsWith("--"));
for (const [name, view, slower] of [["desktop 1440x900", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 }, 1], ["phone 390x844, 4 times slower", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, 4]]) {
  if (asked.length && !asked.some((a) => name.startsWith(a))) continue;
  const p = await (await browser.newContext(view)).newPage(), cdp = await p.context().newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: slower });
  await p.addInitScript(() => { new MutationObserver((_, o) => { if (document.body?.classList.contains("on")) { window.ready = performance.now(); o.disconnect(); } }).observe(document, { subtree: true, childList: true, attributes: true }); });
  await p.goto(url);
  await p.waitForFunction(() => window.ready);
  const said = [["falling into line", await pace(p, 2600, async () => {})]], press = (k) => () => p.keyboard.press(k);
  await p.waitForTimeout(2500);
  said.push(["cover at rest", await pace(p, 1500, async () => {})], ["turn to the other side", await pace(p, 1200, press("ArrowRight"))], ["turn to a topic", await pace(p, 1200, press("ArrowRight"))], ["turn to a link", await pace(p, 1200, press("ArrowRight"))], ["all lines open", await pace(p, 2200, press("t"))], ["line to line", await pace(p, 1500, async () => { for (let i = 0; i < 6; i++) { await p.keyboard.press("ArrowDown"); await p.waitForTimeout(120); } })], ["back to the page", await pace(p, 1500, press("Escape"))], ["list open", await pace(p, 900, press("l"))]);
  console.log(`${name}: ready after ${(await p.evaluate(() => window.ready)).toFixed(0)} ms. Frames in ms, middle / 95th / worst`);
  for (const [what, figures] of said) console.log(`  ${what.padEnd(24)} ${figures}`);
  await p.context().close();
}
await browser.close();
server.close();
