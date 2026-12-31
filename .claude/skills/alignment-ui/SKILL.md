---
name: alignment-ui
description: Blueprint for one product only, the turning ball of 4,258 AI alignment links in this repo's ui/ folder. Use before changing anything a reader sees, reads, touches or hears there (covers, link pictures, crafts, headline type, colours, words, Topics, List, threads, motion, sound, phone layout), and again before calling any of it done. Not a general design guide, and not for collecting links (see CLAUDE.md).
metadata:
  version: "1.0.0"
---

# 4,258 answers, falling into line

## What is expected

- The piece a designer makes after 25 to 50 years of work, with everything they know put into it. People should describe it to each other the next day.
- **The reader wants to become an alignment researcher.** They should have nowhere else to go: a way into every topic, what is still open, what came before and after a piece, and a line of their own to study with an AI that tests them. The site never says that it has everything.
- Alignment is what you see and what you do with your hand. It is not a subject written on top.
- Every link has its own picture, and the picture tells that headline. Two pictures that feel alike are a fault, not a style.
- It is alive. It answers a finger, a pointer or a change of speed in the next frame.
- Detail goes down to one card, one letter's width, one string.
- The phone gets the whole instrument, not a cut-down one.
- **Never explain how it was made.** No about page, no notes on method, checks, tools or keys. If a part needs explaining, the part is wrong.
- A part that can be named after a trend, a library or another site gets replaced.
- 9 out of 10 is the floor. 10 out of 10 gets deployed.

Outside skills are seeds. Take one idea, then push it 10 to 20 times further, until it does a job nobody else has given it. Never more than three open at once: to open one, close one.

## The idea

There is one object, made of 4,258 cards, one for each link. **Every page is a side of it.** There are no page changes, only turns. In line, the cards show one thing. Out of line, they are noise. The reader does the aligning.

| Page | What lines up |
| --- | --- |
| Cover, front: ALIGNMENT | The AI, a square ink face with round amber eyes that follow you |
| Cover, back: HUMANKIND | A person, a round amber face with ink eyes, made of the same cards |
| A question (19) | The picture of a topic, where to start, what is still open |
| A link (4,258) | That link's own picture, with its neighbours in a ring around it |
| Topics | One eye in 19 slices, held by 19 lines. You pick the line you will hold |
| List, Kept, a thread | The same line, read downwards |

**Square is AI, in ink. Circle is people, in amber. Triangle is the goal.** They never mean anything else, anywhere.

## Covers

- On opening, the cards come in on a whirl and fall into line in 1.9 s while the big letters tumble into place. The eyes open last.
- "Look closer" is meant literally. Under the pointer a glass (0.36 of the ball) shows the answers the face is made of. It names the one in the middle, and a press opens it.
- **It behaves when you look.** Left alone for 5.5 s, the machine smiles, the cards loosen, and one letter leans against its neighbour (5.5 degrees; on a phone it steps out of the row by a tenth). When someone looks, all of it is straight again in 110 ms. Never point this out.

## Pictures

**The noun is what is drawn. The verb is how it is made. Neighbours never look alike.**

- 215 things, 61 holders to put them in, 64 numbers and names, 29 crafts. A craft is a way of making: weave, X-ray, maze, halftone, engraving, stairs of light. It is a shader, and it moves.
- The verb calls the craft. Masks and lies dazzle or shatter. Monitoring makes rings and X-rays. Interpretability opens layers and cells. Control builds mazes. Reasoning runs in ridges and strobes. Agreement mirrors. The full list is `DEEDS` in `ui/src/picture/lexicon.ts`.
- A number that counts is drawn as that many. A number in a name ("Hermes 3") is not a count. A named model wears its initial, never a logo.
- Never draw a finding the headline does not state.
- Under about 26 px a card is one pure colour. A tiny print is only mud.
- Point at the word in the headline, and the thing it became answers.

To add a word, a thing or a craft: `lexicon.ts`, `things.ts` (a 48-unit square), `stage/crafts.ts`. Then `npm run check`, which fails if two pictures match, if neighbours share a craft within three places, or if a headline has no word in its picture.

## Colour

- Nobody picks a colour. Amber `#FFB81F` is the light chips are made under, ink `#1B0C26` the bare wafer. Everything else is what a glass film on silicon reflects at a given thickness (`film.ts`). The topics run from 90 to 640 nm along the line.
- Pages take their film from the picture they carry, and never the colour of the page before, by day or by night.
- Words on a page: at least 5.5 to 1. A drawing on its ground: at least 3 to 1.
- No white, no grey, no gradient, not even a hidden one. Colour changes in steps.

## Type

- Headlines: Anybody, weight 900, width 50 to 150. Every headline is cut into lines that share **both** edges by the width axis alone. No letter-spacing. Lines never touch, and tails decide the room between them.
- The build reads every letter's width and every kerning pair from the font file, so setting a headline is arithmetic. Whole widths only; a hair of scaling, under 2 percent, makes up the rest.
- Text: Zen Kaku Gothic New, 500 and 700. The page's own title always stands under our headline.

## Words

A string carries the theme or does a job. If it does neither, cut it. It never describes the site.

| Where | Words |
| --- | --- |
| Covers | Does it want what you want? / Do you know what you want? |
| Their keys | Look closer / Find out |
| Beside them | 4,258 answers so far. Each link is an answer. None is final |
| Topics | Which line will you hold? |
| A topic | Its question: "Would you know if it was pretending?" Then Start here, and Still open |
| A link | Read at arxiv.org, Keep, Study it with AI |
| Its thread | Up to here, From here on, Follow it. "What came before it, and what came after" |
| Nothing came later | No one here has picked it up yet. It could be you. |
| Nothing came before | The line starts here. |
| Kept, empty | Nothing here yet. Keep what makes you stop, and it lines up here. |
| List | All of it, in line |
| No hits | No answer to "x" yet. Ask with fewer words |

Turned down, and why:

- "4,258 links on keeping AI in line with people: papers, lab pages and blogs." It describes the contents.
- "Every address was checked." It talks about our work.
- "What led to this, and what came of it." We know what is close and when it was written, not who influenced whom. Never claim a link we did not find.
- "No answer yet." We have not read everything. "No one here" is true.
- "Discover", "Explore", "Unlock", "Curated". Any site could say it.

## Topics

- 19 names set to one width, 10 on the left and 9 on the right, each with its count and its string. The pupil looks at the line you hold.
- Run across the names and each one sounds and swings. A string gives 15 px, then slips off the hand. Pull the ball and every line gives a little.
- The rule of time below takes the ball back to any year. A search makes a ball of its hits.
- An upright page shows half the eye at its right edge and all 19 names on the left, each high enough for a finger.
- **Look at it at 1270 by 668 first.** That is a laptop at 150 percent, and where it once fell apart.

## Study

- **Way in**: 5 links or so for each topic, easiest first, chosen by hand (`WAY` in `way.ts`). **Still open**: what nobody has solved (`OPEN`). Both only from the topic's own links.
- **Thread**: up to six closest links before and six after, found by comparing full texts (`pipeline/close.py`), always in order of time. Without a date there is only "Close to this".
- **Study it with AI** copies a brief that makes the AI read the source, teach, then test one question at a time. It never does the reading for them.

## Motion

| What | How |
| --- | --- |
| Hand on the ball | One to one. Halfway stays halfway |
| Let go | Falls to the nearest side and never swings past it |
| A flick | One page, however fast |
| Fast keys | Every press counts |
| Keep, Enter | Act on the page that is arriving |
| Topics | The lines are drawn in 1.5 s, and answer before they are done |
| Left alone | See Covers. On a link page, cards leave the ring on the side you are not looking at |
| Reduced motion | No whirl, no lean, no swing. Everything is there at once |

Sound is off until asked for. Two notes at 196 Hz, one for each layer: in line they are one note, apart they beat. The 19 lines are plucked strings, five notes to the octave.

## When something is missing

No graphics chip: every picture is drawn flat with the same pen. No storage: Keep holds until the page closes. No script: one line says where the three plain files are. All of it is one file that needs no network.

## Never

- Foil, glow, blur, glass cards, soft shadow, particles, tilting cards, gradient text, bento grids, cream paper with a serif, near-black with one acid accent, a tiny label over every heading.
- A row of icons standing in for a picture.
- Stripes that flash. They slide.

## Paid for once already

- A gradient on one list row cost a 163 ms stall. A bar does the same job.
- A browser cuts the typeface anew for every width it meets. Measuring words on the page made it stutter.
- A busy browser hands over several finger moves at once. Read as speed, that threw the ball past the end of the line.
- For a third of a second after a flick a browser takes no tap.
- Firefox makes its drawing tools one after the other, and everyone waits in that line. Ask for one at a time.
- Hands hurry. A search during a turn, or a key during a run along the line, left the words of one page under the ball of another. `settle()` ends what is under way before the line changes, and at rest every frame checks that words, ball and address are of one page. `npm run look -- hasty` plays 300 random moves; `SEED=100` in front of it plays others.
- A resting mouse repeats its place whenever the page changes under it. That is nobody.
- Never test in a window on someone's screen. They will use it.
- Frame times mean nothing while anything else runs.

## Before you call it done

From `ui/`: `npm run check` (rules and logic), `npm run look` (every page in a real browser, no window), `npm run speed` (alone). Then `npm run look -- --in=firefox` and `--in=webkit`.

Then look yourself, by day and by night, at 1270 by 668, 390 by 844 and 844 by 390: both covers, left alone too; Topics; a question; three links; a thread; the list.

- Blurred, for three seconds: does a stranger say "lining up"?
- Which two pictures on this ring could be mixed up? Change one.
- Read every string aloud. Does it carry the theme, or do a job?
- What would someone tell a friend about this page? If nothing, it is not done.
