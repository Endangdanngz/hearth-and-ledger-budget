# Hearth & Ledger — a household budget planner
[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Endangdanngz/budget-site-entry/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Endangdanngz/budget-site-entry/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

![best-household-budget-site-20261126-1457](https://img.shields.io/badge/make.fun-best--household--budget--site-blue)

## About this entry

Hearth & Ledger is a working household budget site that runs entirely from
its own static files — open `app/index.html` in a browser and everything
works, no network, no build step. It loads with a realistic sample household
(two adults, $4,850 a month take-home) already filled in, and every figure
on every page can be changed; the whole site follows.

Five pages, each reached from the top navigation:

- **Planner** — set the monthly take-home income, then tune fourteen
  spending categories with sliders or number boxes. The summary (total
  allocated, still to assign, savings rate), a donut chart of the
  needs/wants/savings split and a 50/30/20 check with target markers all
  update live as you type or drag.
- **Categories** — every category explained: what belongs in it, the sample
  amount, its share of income, and a typical range to sanity-check against.
- **Goals** — two calculators that read the live plan: what a named savings
  goal costs per month (and whether the current plan already funds it), and
  an emergency-cushion builder sized on essential spending only.
- **Bills** — every recurring bill converted to its true monthly equivalent
  and yearly cost, with tick boxes to model dropping a bill.
- **Guide** — the method behind the planner: give every dollar a job, the
  50/30/20 compass, smoothing lumpy bills, and a 20-minute monthly routine.

The source is split by job: `app/data.js` holds the categories, bills and
sample figures; `app/planner.js` holds the shared state and all the maths;
`app/charts.js` draws the SVG charts; `app/views.js` renders each page;
`app/main.js` routes and wires the controls.

## Run the site locally

```sh
node serve.ts            # then open http://localhost:8080
```

## Hand in (what main.ts does)

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/`
to the output directory and writes `dossier.json` there with the kit's
vendored `buildDossier`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of this site's own code, taken with
`tools/shoot.mjs` (headless Chrome over CDP); `shots.json` lists the views.

---

Built for [make.fun](https://make.fun/?ref=w00a2ztr&utm_source=makefun&utm_campaign=best-household-budget-site-20261126-1457) — referral code `w00a2ztr`, campaign `best-household-budget-site-20261126-1457`.
