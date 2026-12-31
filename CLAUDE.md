# AI alignment link collection

## Role

Act as a principal AI scientist who curates the field of AI alignment. Judge every link the way a careful reviewer would: is it real, is it about alignment, is it from the source it claims, and is it filed in the right place.

## What we are doing

Collect the exact URLs of AI alignment work from about 200 top labs and organizations and from the top 50 universities that work on alignment. File every link under one alignment topic, with a short human headline.

`SEED_LINKS.md` holds the user's three seed links (Anthropic, OpenAI, Google DeepMind). They set the pattern: official pages, exact URLs. Do not edit that file.

Scoring: more good links means more points, and the target is 9 out of 10. Volume never excuses a wrong link.

## Two constraints that eliminate us

Check both before every commit.

1. **Coverage.** Missing even one top lab on this topic is a dead score. Every lab marked `must` in `pipeline/roster.csv` needs at least one checked link in `alignment/`.
2. **Order.** Selection and alignment must run in one straight line, with no zigzag. This covers the files (one sort rule everywhere) and the process (finish a step before starting the next).

## Expected output

Three files in `alignment/`, and nothing else in that folder:

| File | Holds |
| --- | --- |
| `1-research-papers-2026.md` | Research papers first published in 2026, from the top universities and labs |
| `2-company-and-lab-links.md` | Exact blog, paper and safety page URLs on the labs' and organizations' own sites |
| `3-blogs.md` | Blog posts by researchers, university groups and the alignment community |

A link appears once across all three files.

### Entry format

`- [Headline](URL) | Source | YYYY-MM`

- Headline: 10 words at most, plain and human. Say what the piece found or argues. Take it from the page's own title and abstract, never from a guess.
- Source: the lab, university or author. Use the exact name from the roster.
- Date: leave it out when the page does not state one.

### Sort rule, the same in all three files

1. Topic, in the order below
2. Source, by its rank in `pipeline/roster.csv`
3. Date, newest first

### Topics, in fixed order

1. Alignment agendas and overviews
2. Human feedback and reward learning
3. Reward hacking and specification gaming
4. Scalable oversight and debate
5. Constitutions, values and character
6. Honesty and sycophancy
7. Interpretability
8. Chain-of-thought monitoring
9. Deception, scheming and sandbagging
10. Emergent misalignment and generalization
11. AI control and loss of control
12. Agent safety
13. Multi-agent and cooperative AI
14. Jailbreaks and robustness
15. Safeguards, unlearning and misuse
16. Evaluations and benchmarks
17. Formal guarantees and agent foundations
18. Governance and safety frameworks
19. Model welfare

A link that fits two topics goes to the one its main claim is about.

## Boundary

- Alignment only. Leave out general AI ethics, plain cybersecurity, capability news, hiring posts and product marketing.
- Never write a URL from memory. Each one must come from a publisher's own index, an API or a search result, and then pass the link check.
- If a site refuses automated requests, confirm the link through search and mark it that way in the data. Do not work around the block.
- Never invent a date, an affiliation or a finding. Leave the field out.
- Send no personal or project details to outside services.
- Verify the pipeline gate and UI checks before committing or pushing.

## Process, one direction only

1. Lock the roster and topics
2. Harvest links
3. Resolve who wrote each one
4. Assign the topic and write the headline
5. Check every link
6. Build the three files
7. Run the gate: coverage, order, headline length, duplicates, paper year
8. Commit

A gap found at the gate goes back to step 2 for that lab only, then runs forward again.

## The UI

`ui/index.html` shows the collection as one page. Its reader wants to become an alignment researcher.

- Before changing anything a reader sees, open the skill `alignment-ui`. It holds the user's expectations for the look, the words and the motion.
- At most three skills open at once. To open one, close one.
- `pipeline/links.csv` is the data. After a change there, run `pipeline/build.py` and `pipeline/gate.py`, then `npm run build` in `ui/`. A new link shows no neighbours until `pipeline/close.py` has run with a text for it.
- Checks, run in `ui/`: `npm run check`, `npm run look`, and `npm run speed` with nothing else running.
- `ui/docs/record.md` says what was checked and what was not. Keep it true.

## Time

The first window is two hours: 11:44 to 13:44 on 2026-12-31. Strong work in that window earns an extension.
