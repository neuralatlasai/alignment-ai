/**
 * What a reader can do, tried in a real browser. Every part opens its own pages and stands on its own, so several
 * run side by side: see look.mjs. How fast a page is has nothing to do with whether it is right, so `sees` looks
 * again and again until the thing is so; only where nothing may happen is there a fixed wait.
 */
const desk = { viewport: { width: 1440, height: 900 } }, laptop = { viewport: { width: 1270, height: 668 } };
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

/** The page that lies open, once it lies still: what it is, what it says and where it leads. */
const front = (p) => p.evaluate(() => { const s = [...document.querySelectorAll(".sheet")].find((e) => e.style.visibility !== "hidden" && !e.style.clipPath); return s && { kind: s.dataset.kind, head: (s.querySelector("h1, h2")?.getAttribute("aria-label") ?? s.querySelector("h2")?.textContent ?? "").trim().replace(/\s+/g, " "), where: s.querySelector(".where")?.textContent, link: s.querySelector("a.solid")?.href, hash: location.hash, title: document.title, ball: document.querySelector("#stage").dataset.of }; });
const wait = (p, ms) => p.waitForTimeout(ms);
/** Two frames, so that what was done is on the screen. */
const drawn = (p) => p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
/** The giant line under the ball of all links. */
const words = (p) => p.evaluate(() => [...document.querySelectorAll("#ask .on span")].map((e) => e.textContent).join(" "));
const hash = (p) => p.evaluate(() => location.hash);
const head = (text) => (s) => s?.head === text;
const where = (rule) => (s) => rule.test(s?.where ?? "");
const all = async (p, what) => p.locator(what).allTextContents();
const LINES = "Which line will you hold?";

/** The ball in the middle of a page. */
const ball = (p) => p.evaluate(() => { const b = document.querySelector("#next").getBoundingClientRect(), a = document.querySelector("#before").getBoundingClientRect(); return { x: (a.left + b.right) / 2, y: innerHeight / 2, r: (b.right - a.left) / 2 }; });

const pixels = async (p, clip) => {
  const png = (await p.screenshot({ clip })).toString("base64");
  return p.evaluateHandle(async (png) => { const i = new Image(); i.src = "data:image/png;base64," + png; await i.decode(); const c = Object.assign(document.createElement("canvas"), { width: i.width, height: i.height }).getContext("2d"); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height); }, png);
};

/** What does not fit on Topics in the window as it is. */
const misfits = (p) => p.evaluate(() => {
  const box = (e) => e.getBoundingClientRect(), W = innerWidth, H = innerHeight, bad = [], rows = [...document.querySelectorAll("#reins-rows li")], inks = [...document.querySelectorAll("#reins-rows .head span")].map(box), wides = inks.map((r) => r.width), out = (r) => r.left < -1 || r.right > W + 1 || r.top < 0 || r.bottom > H + 1;
  const sides = [rows.filter((r) => !r.classList.contains("right")), rows.filter((r) => r.classList.contains("right"))];
  if (rows.length !== 19) bad.push("lines: " + rows.length);
  if (Math.max(...wides) / Math.min(...wides) > 1.06) bad.push("names are not one block: " + Math.min(...wides).toFixed(0) + " to " + Math.max(...wides).toFixed(0));
  for (const side of sides) side.map(box).forEach((r, k, all) => { if (out(r)) bad.push("a name is outside: " + k); if (k && r.top < all[k - 1].bottom - 1) bad.push("names overlap: " + k); if (r.height < 19) bad.push("a name is only " + r.height.toFixed(0) + " high"); });
  const under = Math.max(...rows.map((r) => box(r).bottom)), time = box(document.querySelector("#years")), ask = [...document.querySelectorAll("#ask .on span")].map(box);
  if (under > time.top + 23) bad.push("names run into the rule of time");
  if (ask.some(out)) bad.push("the question is cut off");
  const labels = [...document.querySelectorAll("#years span:not(.tight)")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
  labels.forEach((r, k) => { if (k && r.left < labels[k - 1].right) bad.push("years overlap: " + k); });
  const middle = W > H * 0.9 ? W / 2 : W, reach = [...(document.querySelector("#reins path:nth-child(4)")?.getAttribute("d") ?? "").matchAll(/M([\d.]+) ([\d.]+)h/g)].map((m) => [Number(m[1]), Number(m[2])]);
  if (reach.length !== 19 || reach.some(([x, y]) => x < 0 || x > W || y < 0 || y > H)) bad.push("a line ends outside: " + reach.length + " " + middle);
  return bad;
});

/** What someone could not read, not press, or not hear named. */
const unclear = (p, finger) => p.evaluate((finger) => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), bad = [];
  const rgb = (css) => { c.clearRect(0, 0, 1, 1); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
  const light = (v) => { const [r, g, b] = v.map((x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  /** The colour behind an element: its own ground, or that of whatever holds it. */
  const ground = (e) => { for (; e; e = e.parentElement) { const at = rgb(getComputedStyle(e).backgroundColor); if (at[3] > 250) return at; const page = getComputedStyle(e).getPropertyValue("--on").trim(); if (page && e.classList.contains("sheet")) return rgb(page); } return rgb(getComputedStyle(document.body).getPropertyValue("--page") || getComputedStyle(document.documentElement).backgroundColor); };
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest("[inert]"); };
  for (const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); walk.nextNode();) {
    const e = walk.currentNode.parentElement, text = walk.currentNode.textContent.trim();
    if (!text || !seen(e) || e.closest("noscript, script, style, .heard, .bench")) continue;
    const [a, b] = [light(rgb(getComputedStyle(e).color)), light(ground(e))].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 4.5) bad.push(`${ratio.toFixed(1)} to 1: ${text.slice(0, 40)}`);
    if (parseFloat(getComputedStyle(e).fontSize) < 12) bad.push(`${getComputedStyle(e).fontSize}: ${text.slice(0, 40)}`);
  }
  for (const e of document.querySelectorAll("button, a, input, [role=slider]")) {
    if (!seen(e)) continue;
    const r = e.getBoundingClientRect(), name = e.getAttribute("aria-label") ?? e.labels?.[0]?.textContent ?? e.textContent;
    if (!name.trim()) bad.push("no name: " + e.outerHTML.slice(0, 80));
    if (finger && Math.min(r.width, r.height) < 24) bad.push(`${r.width.toFixed(0)} by ${r.height.toFixed(0)} is small for a finger: ${name.trim().slice(0, 40)}`);
  }
  if (![...document.querySelectorAll("h1, h2")].some((e) => !e.closest("[inert]") && e.checkVisibility())) bad.push("no heading");
  return bad;
}, finger);

export const parts = {
  async keys({ open, sees }) {
    const p = await open(desk), press = (k) => p.keyboard.press(k);
    await sees("starts on the cover", () => front(p), head("Alignment"));
    await press("ArrowRight");
    await sees("right turns to the other side", () => front(p), head("Humankind"));
    await sees("which has its own question in the title", () => p.title(), (t) => t === "Humankind. Do you know what you want?");
    await press("ArrowRight");
    await sees("then the first question", () => front(p), head("What would it take to get this right?"));
    await press("ArrowRight");
    await sees("then the first link", () => front(p), (s) => s?.kind === "link" && /1 of 448/.test(s.where) && s.link?.startsWith("http"));
    await press("ArrowDown");
    await sees("down goes to the next question", () => front(p), head("Can it learn what we want from what we choose?"));
    await press("ArrowUp");
    await sees("up goes back a question", () => front(p), head("What would it take to get this right?"));
    await press("End");
    await sees("End is the last link", () => front(p), where(/70 of 70/));
    await press("ArrowRight"); await wait(p, 700);
    await sees("nothing after the last", () => front(p), where(/70 of 70/));
    await press("Home");
    await sees("Home is the cover", () => front(p), head("Alignment"));
    for (let i = 0; i < 7; i++) { await press("ArrowRight"); await wait(p, 70); }
    await sees("fast presses all count", () => front(p), where(/5 of 448/));
    await press("k");
    await sees("k keeps", () => p.textContent("#to-kept"), (t) => t.trim() === "Kept 1");
    await p.keyboard.press("ArrowRight"); await p.keyboard.press("k");
    await sees("and keeps a page that is only arriving", async () => [(await p.textContent("#to-kept")).trim(), (await front(p))?.where, await p.evaluate(() => JSON.parse(localStorage.getItem("alignment.kept")).at(-1) === location.hash.slice(1))], ([n, at, same]) => n === "Kept 2" && /6 of 448/.test(at) && same);
    await press("ArrowLeft");
    await sees("and back at the link", () => front(p), where(/5 of 448/));
    await press("t");
    await sees("t shows all lines", async () => [await p.isVisible("#reins-rows button"), await hash(p)], ([on, at]) => on && at === "#topics");
    await wait(p, 1200);
    await press("Escape");
    await sees("Escape comes back to the same link", () => front(p), where(/5 of 448/));
    await press("l");
    await sees("l opens the list", async () => (await p.isVisible("#list")) && p.locator(".item.now b").textContent(), (t) => t?.length > 5);
    await press("l");
    await sees("l again closes it", () => p.isVisible("#list"), (on) => !on);
  },

  async mouse({ open, sees }) {
    const p = await open(desk, "#deception"), L = await ball(p), { mouse } = p;
    await mouse.click(L.x + L.r * 0.4, L.y);
    await sees("a press on the right half turns on", () => front(p), where(/1 of 195/));
    await mouse.click(L.x - L.r * 0.4, L.y);
    await sees("a press on the left half turns back", () => front(p), where(/195 answers/));
    const a = (Math.PI * 2) / Math.floor((Math.PI * 2 * (L.r - 20)) / 43) * 3, x = L.x + Math.cos(a) * (L.r - 20), y = L.y + Math.sin(a) * (L.r - 20);
    await mouse.move(x, y, { steps: 4 }); await wait(p, 250);
    const tip = await p.textContent("#tip");
    await mouse.click(x, y);
    await sees("a press on the ring goes to the card under it", async () => ({ tip, at: await front(p) }), ({ at }) => at && tip.startsWith(at.head));
    const there = (await front(p)).head;
    await mouse.move(L.x + 100, L.y); await mouse.down(); await mouse.move(L.x - 260, L.y + 10, { steps: 12 }); await mouse.up();
    await sees("dragging the ball turns it", () => front(p), (s) => s && s.head !== there);
    const before = (await front(p)).head;
    await mouse.move(L.x + 100, L.y); await mouse.down(); await mouse.move(L.x + 60, L.y, { steps: 4 }); await wait(p, 160); await mouse.up(); await wait(p, 700);
    await sees("a small pull falls back", () => front(p), head(before));
    await mouse.wheel(0, 120);
    await sees("the wheel turns one page", () => front(p), (s) => s && s.head !== before);
    const l = await p.locator("#line").boundingBox(), from = (await front(p)).head;
    await mouse.move(l.x + l.width * 0.2, l.y + l.height / 2); await mouse.down(); await mouse.move(l.x + l.width * 0.7, l.y + l.height / 2, { steps: 20 }); await wait(p, 100); await mouse.up();
    await sees("running along the line lands on a link", () => front(p), (s) => s?.kind === "link" && s.head !== from && s.hash.length > 3);
    const far = (await front(p)).head;
    await p.goBack();
    await sees("Back returns", () => front(p), (s) => s && s.head !== far);
    await p.goForward();
    await sees("Forward returns", () => front(p), head(far));
    await mouse.click(l.x + l.width * 0.4, l.y + l.height / 2); await p.keyboard.press("ArrowRight"); await wait(p, 900);
    await sees("a key right after a run brings its own words", () => front(p), (s) => s && s.title.startsWith(s.head) && s.hash.slice(1) === s.ball);
    for (const k of ["Home", "ArrowRight", "ArrowRight"]) await p.keyboard.press(k);
    await sees("then the first question", () => front(p), where(/448 answers/));
    await mouse.move(L.x + Math.cos(a / 3) * (L.r - 20), L.y - Math.sin(a / 3) * (L.r - 20), { steps: 4 });
    await sees("the card of a cover has a name too", () => p.textContent("#tip"), (t) => t === "Do you know what you want?Humankind");
  },

  async search({ open, sees, ready }) {
    const p = await open(desk), press = (k) => p.keyboard.press(k), rows = ".item:not([hidden])";
    await press("/"); await p.keyboard.type("reward hacking");
    await sees("search lists what it found", async () => (await p.isVisible("#list")) && all(p, rows + " b"), (r) => r.length > 5);
    await sees("and says how many", async () => (await p.textContent("#rows h2")).replace(/\s+/g, " "), (t) => /answers to “reward hacking”/.test(t));
    await p.click('[data-kind="2"]');
    await sees("a kind narrows it", () => all(p, rows + " small"), (s) => s.length > 1 && s.every((t) => /Blog/.test(t)));
    await p.fill("#find", "zzzz qqqq");
    await sees("nothing found is said plainly", () => p.textContent("#none"), (t) => /No answer to/.test(t));
    await press("Escape"); await wait(p, 300); await press("Escape");
    await sees("Escape clears all", async () => [await p.inputValue("#find"), await p.isVisible("#list")], ([t, on]) => t === "" && !on);
    await press("t"); await press("/"); await p.keyboard.type("debate"); await press("Enter");
    await sees("on Topics, Enter opens the first answer", () => front(p), (s) => s?.kind === "link" && /\D1 of \d+$/.test(s.where));
    await press("Escape");
    for (let i = 1; i < 4; i++) { const was = await hash(p); await press("ArrowRight"); await p.waitForFunction((h) => location.hash !== h, was); await press("k"); await p.waitForFunction((n) => document.querySelector("#to-kept i").textContent === String(n), i); }
    await p.reload(); await ready(p);
    await sees("kept links stay after a reload", () => p.textContent("#to-kept i"), (n) => n === "3");
    await p.click("#to-kept");
    await sees("kept links are a line of their own", () => p.locator(rows).count(), (n) => n === 3);
    await p.click('[data-study="all"]');
    await sees("the brief names every link", () => p.evaluate(() => window.copied ?? ""), (t) => t.match(/https?:\/\//g)?.length === 3 && /one question at a time/.test(t));
  },

  /** Every address in the list is the collection's own. A very high window shows many rows at once. */
  async list({ open, sees }) {
    const p = await open({ viewport: { width: 900, height: 6000 } }, "#list");
    const seen = await p.evaluate(async () => {
      const frame = () => new Promise((r) => requestAnimationFrame(r)), box = document.querySelector("#scroll"), seen = new Set();
      for (let y = 0; y <= box.scrollHeight; y += box.clientHeight * 0.8) { box.scrollTo(0, y); await frame(); await frame(); for (const a of document.querySelectorAll(".item:not([hidden]) a:not([hidden])")) seen.add(a.href); }
      return seen.size;
    });
    await sees("4,258 different addresses in the list", () => seen, (n) => n === 4258);
  },

  /** The first page: all of it falls into line, and a glass shows what the face is made of. */
  async cover({ open, sees }) {
    const p = await open(laptop), word = () => p.evaluate(() => [...document.querySelectorAll(".sheet:not([inert]) h1 i")].map((i) => { const t = getComputedStyle(i).transform; return [i.textContent, t === "none" || t === "matrix(1, 0, 0, 1, 0, 0)"]; }));
    await sees("every letter falls into line", word, (l) => l.map(([c]) => c).join("") === "ALIGNMENT" && l.every(([, straight]) => straight));
    await wait(p, 900);
    await p.mouse.move(560, 160); await p.mouse.move(566, 166, { steps: 4 });
    await sees("the glass names an answer", async () => (await p.locator("#tip.on").count()) && p.locator("#tip").evaluate((t) => t.firstChild.textContent), (t) => t?.length > 8);
    await wait(p, 700);
    const card = await p.locator("#tip").evaluate((t) => t.firstChild.textContent);
    await p.mouse.click(566, 166);
    await sees("a press opens it", async () => ({ card, at: await front(p) }), ({ at }) => at?.head === card);
    await p.keyboard.press("Home");
    await sees("and back to the cover", () => front(p), head("Alignment"));
    await p.mouse.move(1000, 560); await p.mouse.move(1010, 566); await wait(p, 6000);
    await sees("left alone, one letter leans", word, (l) => l.filter(([, straight]) => !straight).length === 1);
    await p.mouse.move(1016, 570);
    await sees("and stands straight again when someone looks", word, (l) => l.every(([, straight]) => straight), 1500);
  },

  /** It stays in line only while it is watched: the face. */
  async face({ open, sees }) {
    const p = await open({ ...desk, colorScheme: "light" });
    // the place the corner of the mouth climbs to
    const corner = async () => (await pixels(p, { x: 634, y: 358, width: 40, height: 36 })).evaluate((d) => { let n = 0; for (let i = 0; i < d.data.length; i += 4) if (d.data[i] > 200 && d.data[i + 1] > 140) n++; return n / (d.data.length / 4); });
    await p.waitForFunction(() => document.body.classList.contains("landed"));
    await p.mouse.move(1190, 400); await p.mouse.move(1200, 420); await wait(p, 900);
    const straight = await corner();
    await wait(p, 7000);
    await sees("left alone, the face slips", async () => ({ straight, sly: await corner() }), ({ sly }) => sly > straight + 0.15);
    await p.mouse.move(1201, 421);
    await sees("and is straight again when someone looks", async () => ({ straight, again: await corner() }), ({ again }) => Math.abs(again - straight) < 0.08, 1500);
  },

  /** Someone in a hurry, one thing on top of the other. Whatever it was: in the end the words, the ball, the address and the name of the tab are of one page. */
  ...Object.fromEntries([["desk", desk, 3], ["laptop", laptop, 11], ["phone", { viewport: phone.viewport }, 5], ["calm", { ...laptop, reducedMotion: "reduce" }, 8]].map(([name, options, seed]) => [`hasty-${name}`, async ({ open, sees }) => {
    const p = await open(options, "#4h3n0r", { before: () => { window.open = () => null; addEventListener("click", (e) => { if (e.target.closest?.("a[target]")) e.preventDefault(); }, true); } });
    const { width: W, height: H } = options.viewport, L = await ball(p), { mouse, keyboard } = p;
    let s = seed + Number(process.env.SEED ?? 0);
    const roll = (n) => (s = (s * 48271) % 2147483647) % n, near = (n) => roll(2 * n) - n;
    // the browser needs its time to go back: Escape would otherwise come first and be undone
    const travel = (by) => p.evaluate((by) => new Promise((ok) => { if (!(by < 0 ? window.navigation?.canGoBack : window.navigation?.canGoForward)) return ok(); addEventListener("popstate", ok, { once: true }); setTimeout(ok, 1500); history.go(by); }).then(() => {}), by);
    const drag = async (x, y, by, steps) => { await mouse.move(x, y); await mouse.down(); await mouse.move(x + by, y + near(9), { steps }); await mouse.up(); };
    const does = {
      ...Object.fromEntries(["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "PageDown", "PageUp", "Home", "End", "Escape", "Enter", "t", "l", "k"].map((k) => [k, () => keyboard.press(k)])),
      type: async () => { await keyboard.press("/"); await keyboard.type("sche"); }, wheel: () => mouse.wheel(0, near(300)),
      ball: () => mouse.click(L.x + near(L.r / 2), L.y + near(L.r / 2)), pull: () => drag(L.x, L.y, near(L.r), 3),
      ring: () => { const a = roll(628) / 100; return mouse.click(L.x + Math.cos(a) * (L.r - 20), L.y + Math.sin(a) * (L.r - 20)); },
      // a row of the list, a name on Topics, a neighbour on a page: whatever leads somewhere
      row: async () => {
        const at = await p.evaluate((n) => { const all = [...document.querySelectorAll("[data-go], #reins-rows button")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.top > 80 && r.bottom < innerHeight), r = all[n % all.length]; return r && [r.left + r.width / 3, r.top + r.height / 2]; }, roll(999));
        if (at) await mouse.click(...at);
      },
      tilt: () => p.setViewportSize(roll(2) ? { width: W, height: H } : { width: H, height: W }),
      line: () => mouse.click(roll(W), H - 26), run: () => drag(roll(W), H - 26, near(W / 2), 5),
      back: () => travel(-1), forth: () => travel(1),
    }, names = Object.keys(does);
    for (let round = 0; round < 14; round++) {
      const done = [];
      for (let k = 0; k < 7; k++) { const what = names[roll(names.length)]; done.push(what); await does[what](); if (!roll(3)) await wait(p, roll(200)); }
      await keyboard.press("Escape"); await keyboard.press("Escape"); await wait(p, 300);
      await sees(`one page after ${done.join(" ")}`, () => front(p), (s) => s && s.title.startsWith(s.kind === "cover" ? s.head + ". " : s.head) && s.hash.slice(1) === s.ball);
    }
  }])),

  /** It stays in line only while it is watched: the cards. */
  async ring({ open, sees, engine }) {
    // where nothing may move, nothing slips: that is how it looks in line
    const p = await open({ ...desk, colorScheme: "light", reducedMotion: "reduce" }, "#deception");
    await p.mouse.move(1190, 590); await p.mouse.move(1200, 600);
    const L = await ball(p);
    const band = async () => (await pixels(p, { x: 0, y: 0, width: 860, height: 900 })).evaluate((d, L) => Array.from({ length: 360 }, (_, k) => [30, 20, 9].map((in_) => { const x = Math.round(L.x + Math.cos((k * Math.PI) / 180) * (L.r - in_)), y = Math.round(L.y + Math.sin((k * Math.PI) / 180) * (L.r - in_)), i = (y * d.width + x) * 4; return [d.data[i], d.data[i + 1], d.data[i + 2]]; })), L);
    let inLine = await band();
    /** The degrees of the ring where something else is seen than before. */
    const moved = async () => { const now = await band(), at = now.flatMap((v, k) => (v.some((c, j) => Math.max(...c.map((s, m) => Math.abs(s - inLine[k][j][m]))) > 60) ? [k] : [])); at.now = now; return at; };
    // the pictures on the ring are pressed one after another: wait for the last. Only Chrome makes its tools side by side
    for (let quiet = 0; quiet < (engine === "chrome" ? 1 : 6); ) { const m = await moved(); inLine = m.now; quiet = m.length ? 0 : quiet + 1; await wait(p, 250); }
    await p.emulateMedia({ reducedMotion: "no-preference" });
    // by now the page may be asleep: it wakes when the hand moves
    await p.mouse.move(1190, 590); await p.mouse.move(1200, 600);
    let loose = [];
    await sees("cards leave the ring on the far side", async () => (loose = await moved()), (l) => l.length > 4 && l.every((k) => k > 60 && k < 300), 9000);
    const mid = loose[loose.length >> 1], at = (mid * Math.PI) / 180, near = loose.filter((k) => Math.abs(k - mid) < 5);
    await p.mouse.move(L.x + Math.cos(at) * (L.r - 80), L.y + Math.sin(at) * (L.r - 80), { steps: 6 });
    await sees("and are back in line when you come near", async () => ({ near, still: await moved() }), ({ still }) => near.every((k) => !still.includes(k)), 1500);
  },

  async phone({ open, sees }) {
    const p = await open(phone), cdp = await p.context().newCDPSession(p);
    const swipe = async (x1, y1, x2, y2, pause = 14) => {
      const at = (x, y) => [{ x, y, id: 1 }];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(x1, y1) });
      for (let i = 1; i <= 8; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8) }); if (pause) await wait(p, pause); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    /** For a third of a second after a flick a browser takes no tap at all. No hand is that quick. */
    const breathe = () => wait(p, 500);
    await swipe(320, 240, 60, 245);
    await sees("a swipe on the ball turns it", () => front(p), head("Humankind"));
    await breathe();
    await p.tap(".sheet:not([inert]) .start .solid");
    await sees("the key turns on", () => front(p), (s) => s?.kind === "topic");
    await swipe(330, 120, 60, 130);
    await sees("a swipe on the words turns too", () => front(p), (s) => s?.kind === "link");
    await swipe(60, 640, 330, 640);
    await sees("and back", () => front(p), (s) => s?.kind === "topic");
    for (const [x1, x2, at] of [[320, 60, /^1 of|1 of 448/], [320, 60, /2 of 448/], [60, 330, /1 of 448/], [60, 330, /448 answers/]]) { await swipe(x1, 640, x2, 640, 0); await sees("a flick turns one page, however fast " + at, () => front(p), where(at)); }
    await breathe();
    await p.tap("#to-list"); await p.locator(".item:not([hidden]) button").nth(3).tap();
    await sees("a row opens its page", () => front(p), (s) => s?.kind === "link");
    await sees("nothing is wider than the phone", () => p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, visualViewport.scale]), ([w, of, scale]) => w <= of && scale === 1);
    const was = await front(p), pinch = async (from, to) => {
      const at = (d) => [{ x: 195, y: 600 - d, id: 1 }, { x: 195, y: 600 + d, id: 2 }];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from) });
      for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(from + ((to - from) * i) / 12) }); await wait(p, 14); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }, scale = () => p.evaluate(() => visualViewport.scale);
    await pinch(30, 90);
    await sees("two fingers enlarge the page and turn nothing", async () => [await scale(), (await front(p))?.head], ([s, now]) => s > 1.2 && now === was.head);
    await pinch(160, 10);
    await sees("and make it small again", async () => [await scale(), (await front(p))?.head], ([s, now]) => s === 1 && now === was.head);
    await p.setViewportSize({ width: 844, height: 390 });
    await sees("turned on its side", async () => ({ ...(await front(p)), low: await p.evaluate(() => document.body.classList.contains("low")) }), (s) => s.kind === "link" && s.low);
  },

  /** Headlines share both edges because the build knows how wide every word is. Is it as wide on the page? */
  async type({ open, sees, engine }) {
    const p = await open(desk);
    const worst = await p.evaluate(async () => {
      const { face: { em, letters, pairs }, rows } = JSON.parse(document.querySelector("#data").textContent), WIDTHS = [50, 75, 100, 125, 150];
      const words = [...new Set(rows.flatMap((r) => r[5].split(" ")))].filter((_, k) => k % 6 === 0), box = document.createElement("div");
      box.style.cssText = "position:fixed;visibility:hidden;white-space:nowrap;font:900 100px/1 Anybody";
      box.append(...words.flatMap((w) => WIDTHS.map((s) => { const e = document.createElement("span"); e.style.cssText = `display:inline-block;font-stretch:${s}%`; e.textContent = w; return e; })));
      document.body.append(box);
      const seen = [...box.children].map((e) => e.getBoundingClientRect().width);
      box.remove();
      const off = words.flatMap((w, i) => WIDTHS.map((s, k) => { const all = [...w], sum = all.reduce((n, ch, j) => n + letters[ch][k] + (pairs[ch + (all[j + 1] ?? "")]?.[k] ?? 0), 0); return [Math.abs((sum * 100) / em - seen[i * 5 + k]), w, s]; }));
      const last = off.sort((x, y) => y[0] - x[0]), some = (is, n) => last.filter(([, w]) => w.includes("-f") === is).slice(0, n);
      return [words.length, ...some(false, 5), ...some(true, 2)];
    });
    // Safari measures "pass-" and "fail" by themselves and so misses how close an f stands to a hyphen: a twentieth of its height
    await sees("words are as wide as the build says", () => worst, ([n, ...off]) => n > 500 && off.every(([by, word]) => by < (engine === "webkit" && word.includes("-f") ? 5.2 : 0.6)));
    // and the ink of every line of a headline ends at the same place
    for (const at of ["4h3n0r", "interpretability", "1jy6bg"]) {
      const q = await open(laptop, "#" + at);
      await sees("both edges are straight: " + at, () => q.evaluate(() => [...document.querySelectorAll(".sheet:not([inert]) .head span")].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right].map(Math.round); })), (l) => l.length > 1 && l.every(([a, b]) => Math.abs(a - l[0][0]) < 9 && Math.abs(b - l[0][1]) < 9));
    }
  },

  /** What came before a link, and what came after. */
  async thread({ open, sees, ready }) {
    const p = await open(laptop, "#4h3n0r"), apollo = "Apollo found leading models can scheme when given a goal";
    await sees("a link shows what came before and after", () => p.evaluate(() => [...document.querySelectorAll(".sheet .thread > div")].map((d) => d.querySelector("h3 span").textContent + ": " + d.querySelectorAll(".row").length)), (s) => s.length >= 2 && /^Up to here: 1/.test(s[0]) && /^From here on: 1/.test(s[1]));
    await p.locator(".sheet .follow:visible").first().click();
    const dates = () => all(p, ".item:not([hidden]) small").then((t) => t.map((e) => e.split(", ").at(-1)));
    const month = (d) => { const [m, y] = d.split(" "); return Number(y) * 12 + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(m); };
    await sees("followed, it is a line in order of time", dates, (d) => d.length > 3 && d.map(month).every((m, k, a) => !k || m >= a[k - 1]));
    await sees("with the link itself marked on it", () => p.locator(".item.root:not([hidden]) b").textContent(), (t) => t === apollo);
    await sees("and an address of its own", () => hash(p), (h) => h === "#line-4h3n0r");
    const rows = (await dates()).length;
    await p.click('[data-study="all"]');
    await sees("the brief has all of it", () => p.evaluate(() => (window.copied ?? "").match(/https?:\/\//g)?.length), (n) => n === rows);
    await p.reload(); await ready(p);
    await sees("the address opens it again", async () => (await p.isVisible("#list")) && p.locator(".item.root:not([hidden])").count(), (n) => n === 1);
    await p.keyboard.press("Escape");
    await sees("Escape goes back to the link", () => front(p), head(apollo));
  },

  /** All lines at once, with a mouse and with keys. */
  async lines({ open, sees }) {
    const p = await open(laptop), { mouse, keyboard } = p;
    const name = async (k) => { const r = await p.locator("#reins-rows button").nth(k).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    await keyboard.press("t"); await drawn(p); await mouse.move(...(await name(7)));
    await sees("a hand that is there before the lines is heard too", () => words(p), (t) => t === "Is that really why it did it?");
    await wait(p, 1300); await mouse.move(600, 640, { steps: 3 });
    await sees("the page asks", () => words(p), (t) => t === LINES);
    await mouse.move(...(await name(5)), { steps: 3 });
    await sees("a line answers with its question", () => words(p), (t) => t === "Will it tell you what you don’t want to hear?");
    const seen = new Set(), [x] = await name(0);
    for (let y = 80; y < 490; y += 12) { await mouse.move(x + 260, y); await drawn(p); seen.add(await words(p)); }
    await sees("a hand across the strings plays every one on that side", () => seen.size, (n) => n === 10);
    await mouse.move(600, 640, { steps: 3 });
    await sees("let go, the page asks again", () => words(p), (t) => t === LINES);
    await mouse.move(600, 380, { steps: 5 });
    await sees("the glass reads a card aloud", () => words(p), (t) => t !== LINES && !t.endsWith("spread?"));
    await mouse.down(); await mouse.move(700, 420, { steps: 5 }); await mouse.up(); await wait(p, 300);
    await sees("pulling the ball opens nothing", () => hash(p), (h) => h === "#topics");
    await mouse.move(600, 640); await sees("and it falls back", () => words(p), (t) => t === LINES); await wait(p, 1000);
    await mouse.move(600, 380, { steps: 5 }); await sees("the glass reads again", () => words(p), (t) => t !== LINES); await wait(p, 300);
    const card = await words(p);
    await mouse.click(600, 380);
    await sees("a press on a card opens it", async () => ({ card, at: await front(p) }), ({ at }) => at?.head === card);
    const back = async () => { await wait(p, 300); await keyboard.press("t"); await p.waitForFunction(() => location.hash === "#topics"); await wait(p, 1700); };
    await back();
    await mouse.click(...(await name(8)));
    await sees("a press on a name follows the line", () => front(p), where(/195 answers/));
    // the mouse stays where it is, on a name: from here on the keys have the line
    await back();
    await keyboard.press("ArrowDown"); await keyboard.press("ArrowDown");
    await sees("arrow keys go from line to line", () => words(p), (t) => t === "Can it learn what we want from what we choose?");
    await keyboard.press("ArrowRight");
    await sees("and across the ball", () => words(p), (t) => t === "What happens when it can act?");
    await p.focus("#years"); await wait(p, 700);
    for (let i = 0; i < 8; i++) await keyboard.press("PageDown");
    await sees("time can be turned back", async () => [await words(p), await p.getAttribute("#years", "aria-valuenow")], ([t, n]) => /^This far by/.test(t) && n === "20");
    await keyboard.press("End"); await keyboard.press("/"); await keyboard.type("debate");
    await sees("a search makes a ball of its own", () => words(p), (t) => /^\d+ answers to “debate”$/.test(t));
    await keyboard.press("Escape");
    await sees("and Escape brings everything back", () => words(p), (t) => t === LINES);
  },

  /** The same with a finger. */
  async finger({ open, sees }) {
    const p = await open(phone, "#topics"), cdp = await p.context().newCDPSession(p);
    await wait(p, 1300);
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }), seen = new Set();
    await touch("touchStart", 60, 80);
    for (let y = 80; y < 620; y += 14) { await touch("touchMove", 60, y); await drawn(p); seen.add(await words(p)); }
    await touch("touchEnd"); await wait(p, 200);
    await sees("a finger down the names plays all 19", async () => [seen.size, await hash(p)], ([n, h]) => n === 19 && h === "#topics");
    await touch("touchStart", 320, 380); await wait(p, 120);
    for (let k = 0; k < 6; k++) { await touch("touchMove", 320 - k * 4, 380 - k * 5); await wait(p, 30); }
    const tip = await p.evaluate(async () => {
      // on a busy machine the ball may still be settling: read the name once it has stayed the same for a while
      for (let was = "", same = 0, end = Date.now() + 8000; Date.now() < end; await new Promise((ok) => setTimeout(ok, 60))) { const now = document.querySelector("#tip")?.firstChild?.textContent ?? ""; same = now && now === was ? same + 1 : 0; was = now; if (same > 7) return now; }
      return "";
    });
    await touch("touchEnd");
    await sees("a finger on the ball looks first, then opens what it lets go of", async () => ({ tip, at: await front(p) }), ({ at }) => at?.head === tip);
    await p.tap("#to-field"); await wait(p, 1900);
    await p.locator("#reins-rows button").nth(6).tap();
    await sees("a tap on a name follows the line", () => front(p), where(/418 answers/));
  },

  /** Every word can be read, every key has a name and is large enough for a finger, by day and by night. */
  async reads({ open, sees }) {
    await Promise.all(["light", "dark"].flatMap((colorScheme) => [[desk, false], [phone, true]].map(async ([size, finger]) => {
      const p = await open({ ...size, colorScheme, reducedMotion: "reduce" });
      const look = (where) => sees(`${colorScheme}, ${finger ? "phone" : "desk"}, ${where}`, () => unclear(p, finger), (bad) => !bad.length);
      await look("cover");
      for (const [at, what] of [["#deception", "a question"], ["#18f6f9c", "a link"], ["#topics", "all lines"], ["#list", "the list"], ["#line-18f6f9c", "a thread"], ["#kept", "nothing kept"]]) { await p.evaluate((at) => { location.hash = at; }, at); await wait(p, 500); await look(what); }
    })));
  },

  /** What a reader still has when something is missing. */
  async missing({ open, sees }) {
    /** Share of the ball that is not the colour of the page beside it. */
    const drawnOn = async (p, cover) => { const b = cover ? { x: 720, y: 280, r: 200 } : await ball(p), i = await pixels(p, { x: b.x - b.r * 0.6, y: b.y - b.r * 0.6, width: b.r * 1.2, height: b.r * 1.2 }), page = await p.evaluate(() => getComputedStyle(document.querySelector(".sheet:not([inert])")).getPropertyValue("--page")); return i.evaluate((i, page) => {
      const c = document.createElement("canvas").getContext("2d"); c.fillStyle = page; c.fillRect(0, 0, 1, 1);
      const [r, g, b] = c.getImageData(0, 0, 1, 1).data; let other = 0;
      for (let k = 0; k < i.data.length; k += 4) if (Math.abs(i.data[k] - r) + Math.abs(i.data[k + 1] - g) + Math.abs(i.data[k + 2] - b) > 60) other++;
      return other / (i.data.length / 4);
    }, page); }, some = (share) => share > 0.2;

    const flat = await open({ ...desk, reducedMotion: "reduce" }, "", { before: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind.startsWith("webgl") ? null : get.call(this, kind, ...more); }; } });
    await sees("no graphics chip: the face is there", () => drawnOn(flat, true), some);
    for (let k = 0; k < 3; k++) await flat.keyboard.press("ArrowRight");
    await sees("and the links", () => front(flat), (s) => s?.kind === "link");
    await sees("with their pictures", () => drawnOn(flat), some);
    await flat.keyboard.press("t");
    await sees("and all lines", () => words(flat), (w) => w === LINES);
    await sees("around their ball", () => misfits(flat), (bad) => !bad.length);

    const shut = await open(desk, "", { before: () => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }) });
    await shut.keyboard.press("End"); await sees("no storage: a link opens", () => front(shut), (s) => s?.kind === "link");
    await shut.keyboard.press("k");
    await sees("and is kept as long as the page is open", () => shut.locator("#to-kept i").textContent(), (n) => n === "1");

    const lost = await open({ ...desk, reducedMotion: "reduce" });
    await lost.keyboard.press("End");
    await lost.evaluate(async () => { const x = document.querySelector("#stage").getContext("webgl2").getExtension("WEBGL_lose_context"); x.loseContext(); await new Promise((ok) => setTimeout(ok, 200)); x.restoreContext(); });
    await sees("the graphics chip went away and came back: the picture too", () => drawnOn(lost), some);
    await lost.keyboard.press("ArrowLeft");
    await sees("and the keys still work", () => front(lost), (s) => s?.kind === "link");

    const plain = await open(desk, "", { script: false });
    await sees("no script: it says where the links are", () => plain.locator("noscript").innerText(), (t) => /three files of the alignment folder/.test(t));
  },

  // the page once came apart in a window of 1270 by 668, so every size a laptop or a phone really has is looked at
  ...Object.fromEntries([[1270, 668], [1280, 600], [1366, 650], [1536, 730], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440], [844, 390], [667, 375], [820, 1180], [390, 844], [390, 664], [360, 640], [320, 568]].map(([width, height]) => [`fits${width}x${height}`, async ({ open, sees }) => {
    const p = await open({ viewport: { width, height } }, "#topics");
    await wait(p, 900);
    await sees("all lines fit", () => misfits(p), (bad) => !bad.length);
  }])),
};
