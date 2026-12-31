# Record of the UI

For the owner and for whoever works on it next. The rules of the design are in `.claude/skills/alignment-ui/SKILL.md`. This file says what was asked, what was built, what was checked and what was not.

## What was asked, and where it stands

"Tested" means a script in `tests/` checks it. "Looked at" means the builder looked at it on screen. "Yours" means only you can say.

| Asked for | How it was answered | Standing |
| --- | --- | --- |
| A look nobody has seen, with alignment as its theme | One ball of 4,258 cards. In line they show a picture, out of line they are noise | Yours |
| Every link has its own picture that tells its title | The picture is put together from the words of the headline | Tested: no two are the same, every headline has a noun in it. Whether it tells the title: yours |
| Symbols never look repeated | 215 things, 29 ways of drawing, kept apart from each other along the line | Tested: no way of drawing comes back within three places |
| Topics page up to the standard of the rest | Rebuilt: one eye held by 19 lines | Tested in 15 window sizes, looked at. The verdict is yours |
| Words carry the theme and never describe the site | A list of allowed and refused strings in the skill | Looked at |
| Nothing about how it was made | No about page, no notes | Looked at |
| Same quality on desktop and phone | One layout for each, same functions | Tested in a phone-sized Chrome with played fingers. Not tried on a real phone |
| A future alignment researcher can study here | Where to start, what is still open, what came before and after, a line of their own, a brief for an AI tutor | Tested that it works. Whether it helps: yours |

## How it is built

`npm run build` turns the three files in `alignment/` and `pipeline/links.csv` into one file, `ui/index.html` (1.7 MB). It needs no server and no network.

| Choice | Instead of | Why |
| --- | --- | --- |
| One file | A site with a server | It opens with a double click and cannot lose a part |
| Graphics chip (WebGL2), with flat drawings as a fallback | SVG or HTML for every card | 4,258 cards have to move at once |
| Pictures composed from words | Generated images | 4,258 images could not all be checked, would weigh hundreds of megabytes, and tend to look alike |
| Colours computed from thin films on silicon | A hand-picked palette | They belong together without anyone choosing them, and they come from the thing AI runs on |
| Letter widths read from the font while building | Measuring on the page | Measuring made the page stutter |
| Neighbours of a link computed ahead (`pipeline/close.py`) | Searching in the browser | It needs the full texts, which are not in the page |

The neighbours of a link are the pieces closest in wording, put in order of date. They do not say who influenced whom, and the page does not claim it.

## When something is missing

| Missing | What happens |
| --- | --- |
| Graphics chip | Every picture is drawn flat, and everything still works |
| The chip is taken away and given back | The page builds itself again where it was |
| Storage | "Keep" holds until the page is closed |
| Script | One line says where the three plain files are |
| Wish for less motion | No whirl, no swing. Pages change at once |

## Commands

Run them in `ui/`. Once: `npm install`.

| Command | What it does |
| --- | --- |
| `npm run build` | Makes `index.html` |
| `npm run pages` | Stages `_site/` for GitHub Pages (`index.html`, `.nojekyll`, `alignment/`, `ui/`) |
| `npm run check` | Types and 29 rules, about 6 seconds |
| `npm run smoke` | End-to-end HTTP + browser smoke check of `_site/` (used in CI) |
| `npm run look` | Uses the page like a reader, in Chrome without a window. Add part names to run only those, for example `npm run look -- hasty` |
| `npm run look -- --in=webkit` | The same in Safari's engine, or `firefox`. Their test copies must be installed for Playwright |
| `npm run speed` | Frame times. Run it alone |

Tools: Node 24, TypeScript 7.1, esbuild 0.28, Playwright 1.66, fontkit 3.1. Typefaces: Anybody (© 2020 The Anybody Project Authors) and Zen Kaku Gothic New (© 2022 The Zen Kaku Gothic Project Authors), both under the SIL Open Font License 1.1.

## What was checked

On 1 January 2027, on Windows 11, on the build and `_site/index.html` Pages bundle in this commit.

| Check | Result |
| --- | --- |
| Types and 29 rules (`npm run check`) | 29 passed |
| Used like a reader in Chrome (`npm run look -- --page=../_site/index.html`) | 202 passed, 0 failed |
| The same in Safari's engine (`npm run look -- --in=webkit --hands=2 --page=../_site/index.html`) | 186 passed, 0 failed |
| The same in Firefox (`npm run look -- --in=firefox --hands=2 --page=../_site/index.html`) | 186 passed, 0 failed |
| Hasty-hand stress tests (`hasty-desk`, `hasty-laptop`, `hasty-phone`, `hasty-calm`, 98 moves each) | Words, ball, address and tab name agreed every time across all three engines |
| The three link files (`python pipeline/gate.py`) | All ten checks passed: 4,258 links, 244 of 244 labs, 50 of 50 universities |

"Used like a reader" covers the keys, the mouse, the wheel and the finger, search, list, kept links, Topics, threads, both covers, going back and forward, 15 window sizes, contrast by day and by night, and a page without graphics chip, storage or script. Fingers can only be played in Chrome.

Looked at by the original builder on 31 December 2026 at 1270 by 668 and 390 by 844, by day and by night: both covers, Topics, a question, a link, a thread and the list.

Frame times (`npm run speed`), median / 95th / worst in ms:

| Interaction | Desktop 1440x900 (ready 362 ms) | Phone 390x844, 4x slower (ready 1149 ms) |
| --- | --- | --- |
| Falling into line | 17 / 18 / 47 | 17 / 100 / 283 |
| Cover at rest | 17 / 17 / 17 | 17 / 17 / 33 |
| Turn to the other side | 17 / 17 / 17 | 17 / 17 / 17 |
| Turn to a topic | 17 / 17 / 50 | 17 / 33 / 116 |
| Turn to a link | 17 / 17 / 17 | 17 / 33 / 50 |
| All lines open | 17 / 17 / 83 | 17 / 33 / 583 |
| Line to line | 17 / 17 / 17 | 17 / 34 / 133 |
| Back to the page | 17 / 17 / 33 | 17 / 50 / 67 |
| List open | 17 / 17 / 17 | 17 / 33 / 167 |

### Not checked

- A real phone or tablet, and Safari itself on a Mac or an iPhone. Only its engine, on Windows.
- A person who uses a screen reader. Names, order, contrast and sizes are tested.
- The sound, by ear.
- Whether readers find that a picture tells its headline.
- Live hosting behavior on GitHub Pages itself (deployment is automated by `.github/workflows/deploy.yml`).

## Skills, in the order they were used

Never more than three at once.

1. Japanese graphic modernism, threejs-shaders, emil-design-eng
2. alignment-ui in place of graphic modernism. Most of the page was made with these three
3. SDLC plan in place of threejs-shaders
4. SDLC design in place of plan
5. SDLC build in place of design
6. SDLC test in place of build

The four SDLC skills came late, when most of the page existed. They shaped this record, the checks for missing parts and the runs in three browsers, not the first design.

## Known limits

- The page is as complete as the collection behind it. Of the 4,258 links, 457 have no date and 109 were confirmed only through a search engine. About 2,700 headlines were only spot-checked.
- In Safari's engine a word with a hyphen before an f stands a twentieth of its height too wide. That touches 23 headlines.
- Firefox makes its drawing tools one after the other. The first page takes up to a second longer there.
