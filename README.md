# Hearth & Ledger — a household budget planner

A static site that helps a household run its money month by month. It opens in
any browser straight from its files — no build step, no accounts, nothing
fetched from anywhere else — and everything on it works: drag a slider and
the whole plan re-adds itself.

## The five sections

- **Planner** — take-home pay in, fourteen categories out, each with a slider
  and a number box that stay in step. A live summary (allocated, unassigned,
  savings rate), a ring chart of needs / wants / savings, and a 50/30/20
  check with target markers and plain verdicts.
- **Categories** — the same fourteen categories measured against the share of
  take-home pay households typically give them, with a reading for each.
- **Goals** — a named savings goal (target, saved so far, monthly amount)
  that earns a landing date, and an emergency-fund ladder of 3, 6 and 9
  months of this household's own needs.
- **Bills** — every recurring bill converted to its monthly equivalent and
  its true yearly cost, with tick boxes to include or leave out a bill, and
  the monthly "bills pot" that makes yearly bills stop being surprises.
- **Guide** — three budgeting methods honestly compared (50/30/20,
  zero-based, pay yourself first), a 20-minute monthly routine, and the
  order to do things in on payday.

The example household is two adults on $5,400 a month take-home. Every figure
on the site can be changed; the totals, charts and dates follow.

## Files

- `app/` — the site itself: `index.html`, `style.css`, and the scripts split
  by job: `data.js` (categories, bills, formatting), `planner.js` (the plan
  and its sums), `charts.js` (the SVG ring), `views.js` (the five views),
  `main.js` (the hash router). Plus `favicon.svg`.
- `main.ts` — the hand-in program: copies `app/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `serve.ts` — a tiny local server for previewing `app/`.
- `tools/shoot.mjs` — renders the screenshots in `screenshots/` from
  `shots.json` with a headless Chrome.
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged.

## Run it

```
node serve.ts            # then open http://localhost:8080
```

## Screenshots and hand-in

```
node tools/shoot.mjs                       # needs a Chrome; CHROME_BIN overrides the path
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
