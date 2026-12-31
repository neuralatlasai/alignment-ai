/**
 * End-to-end verification of the assembled GitHub Pages bundle in ../_site/.
 * Serves the full directory tree over HTTP and verifies routes, links, search, Keep,
 * study brief copy, Topics, List, threads, and the no-script fallback without GPU-timing flakiness.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const siteDir = fileURLToPath(new URL("../../_site", import.meta.url));
const MIME = { ".html": "text/html; charset=utf-8", ".md": "text/markdown; charset=utf-8" };

const server = createServer((req, res) => {
  const pathOnly = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/");
  let rel = normalize(pathOnly).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
  let full = join(siteDir, rel);
  if (existsSync(full) && statSync(full).isDirectory()) full = join(full, "index.html");
  if (!full.startsWith(siteDir) || !existsSync(full)) {
    res.writeHead(404).end("Not found");
    return;
  }
  const type = MIME[extname(full)] ?? "application/octet-stream";
  res.writeHead(200, { "content-type": type }).end(readFileSync(full));
});

await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

async function launch() {
  if (process.env.CI) {
    return chromium.launch({
      headless: true,
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
    });
  }
  const options = { headless: true, args: ["--enable-gpu", "--ignore-gpu-blocklist"] };
  return chromium.launch({ ...options, channel: "chrome" })
    .catch(() => chromium.launch({ ...options, channel: "msedge" }))
    .catch(() => chromium.launch(options));
}

const browser = await launch();
const errors = [];

try {
  // 1. Verify all static GitHub Pages routes
  for (const route of ["/", "/.nojekyll", "/alignment/", "/alignment/1-research-papers-2026.md", "/alignment/2-company-and-lab-links.md", "/alignment/3-blogs.md", "/ui/"]) {
    const r = await fetch(base + route);
    assert.equal(r.status, 200, `${route} returned ${r.status}`);
  }
  const rootHtml = await (await fetch(base + "/")).text();
  assert.ok(rootHtml.includes('href="alignment/"'), "Pages root index.html must link to alignment/");
  assert.ok(!rootHtml.includes('href="../alignment/"'), "Pages root index.html must not contain ../alignment/");

  // 2. Verify interactive features with reduced motion so transitions are deterministic under software WebGL
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } } });
  });
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

  await page.goto(base + "/");
  await page.waitForFunction(() => document.body.classList.contains("on"));
  assert.match(await page.title(), /^Alignment\./);

  // Navigate to a question
  await page.evaluate(() => { location.hash = "#deception"; });
  await page.waitForFunction(() => location.hash === "#deception" && /Would you know if it was pretending\?/.test(document.title));

  // Navigate to a link and verify thread + Keep + Study brief
  await page.evaluate(() => { location.hash = "#4h3n0r"; });
  await page.waitForFunction(() => /Apollo found leading models can scheme/.test(document.title));
  const threadRows = await page.locator(".sheet:not([inert]) .thread .row").count();
  assert.ok(threadRows >= 2, `expected thread rows on #4h3n0r, got ${threadRows}`);

  await page.keyboard.press("k");
  await page.waitForFunction(() => document.querySelector("#to-kept i")?.textContent === "1");
  await page.locator('.sheet:not([inert]) [data-study]').click();
  const brief = await page.evaluate(() => window.__copied ?? "");
  assert.match(brief, /https:\/\/www\.alignmentforum\.org/);

  // Reload and confirm Kept persists
  await page.reload();
  await page.waitForFunction(() => document.body.classList.contains("on"));
  assert.equal(await page.locator("#to-kept i").textContent(), "1");

  // Search
  await page.keyboard.press("/");
  await page.keyboard.type("reward hacking");
  await page.waitForFunction(() => !document.querySelector("#list")?.hidden && document.querySelectorAll(".item:not([hidden])").length > 5);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector("#find").value === "");
  await page.keyboard.press("Escape");

  // Topics
  await page.evaluate(() => { location.hash = "#topics"; });
  await page.waitForFunction(() => !document.querySelector("#field")?.hidden && document.querySelectorAll("#reins-rows li").length === 19);

  // List
  await page.evaluate(() => { location.hash = "#list"; });
  await page.waitForFunction(() => !document.querySelector("#list")?.hidden && document.querySelectorAll(".item:not([hidden])").length > 5);

  await context.close();

  // 3. Verify no-JS fallback links cleanly to /alignment/ on GitHub Pages
  const noJsCtx = await browser.newContext({ javaScriptEnabled: false });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto(base + "/");
  assert.equal(await noJsPage.locator("noscript a").getAttribute("href"), "alignment/");
  await noJsPage.locator("noscript a").click();
  await noJsPage.waitForLoadState("domcontentloaded");
  assert.equal(await noJsPage.locator("ul a").count(), 3, "alignment/ index must list all 3 markdown files");
  await noJsCtx.close();

  assert.deepEqual(errors, [], `Unexpected browser errors/warnings:\n${errors.join("\n")}`);
  console.log("smoke passed: routes, cover, topic, link+thread, keep, brief, search, topics, list, noscript");
} finally {
  await browser.close();
  server.close();
}
