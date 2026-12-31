# alignment-ai

Open experiments, notes, and engineering tools for AI alignment. Focused on practical ways to keep models reliable, grounded, and true to human intent in real-world systems, turning alignment ideas into working code. "The hardest part of AI isn't making it smarter; it's making sure it works for us."

**Live interactive atlas:** https://neuralatlasai.github.io/alignment-ai/

## What is inside

- `alignment/` — 4,258 curated AI alignment links across 19 topics, 244 labs and organizations, and 50 universities:
  - [`1-research-papers-2026.md`](alignment/1-research-papers-2026.md) (1,256 research papers first published in 2026)
  - [`2-company-and-lab-links.md`](alignment/2-company-and-lab-links.md) (2,079 official lab, company, and organization pages)
  - [`3-blogs.md`](alignment/3-blogs.md) (923 researcher and alignment community blog posts)
- `pipeline/` — Python harvesting, link verification, semantic thread clustering (`close.py`), Markdown generation (`build.py`), and the 10-check quality gate (`gate.py`).
- `ui/` — Self-contained TypeScript + WebGL2 (with 2D canvas fallback) interactive interface compiled to a single zero-network `ui/index.html`.
- [`SEED_LINKS.md`](SEED_LINKS.md) — Original seed links (Anthropic, OpenAI, Google DeepMind).
- [`ui/docs/record.md`](ui/docs/record.md) — Build choices, verification log, and known limits.

## Verify and build locally

```bash
# 1. Verify the curated Markdown files against coverage, ordering, format, and duplicate gates
python pipeline/gate.py

# 2. Install UI dependencies, build ui/index.html and _site/, and run all automated checks
cd ui
npm ci
npm run build
npm run pages
npm run check
npm run smoke
npm run look
```

On Windows or macOS with Playwright's additional engines installed, you can also run `npm run look -- --in=firefox`, `npm run look -- --in=webkit`, and `npm run speed` (run alone).

## Deployment

Pushes to `main` run [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which verifies `pipeline/gate.py`, builds `ui/index.html` and `_site/`, executes `npm run check` and browser checks, and deploys `_site/` to GitHub Pages.
