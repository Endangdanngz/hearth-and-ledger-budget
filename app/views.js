// views.js — one render function per page, plus the small refresh helpers
// the Planner, Goals and Bills pages call when a control changes, so typing
// never loses focus: only the numbers and charts are redrawn, not the form.

import { CATEGORIES, GROUPS, BILLS } from './data.js';
import {
  state, money, groupTotal, totalAllocated, leftover, savingsRate,
  shareOfIncome, billMonthly, billsMonthlyTotal, goalMonthly,
  cushionTarget, cushionMonthly,
} from './planner.js';
import { donutChart, ruleBar, shareBar } from './charts.js';

function groupSection(g) {
  const rows = CATEGORIES.filter((c) => c.group === g.id).map((c) => `
    <div class="cat-row">
      <label for="amt-${c.id}">${c.name}</label>
      <input type="range" min="0" max="3000" step="10" value="${state.amounts[c.id]}" data-cat="${c.id}" data-kind="range" aria-label="${c.name} slider">
      <span class="amt-wrap">$<input type="number" id="amt-${c.id}" min="0" step="10" value="${state.amounts[c.id]}" data-cat="${c.id}" data-kind="number" aria-label="${c.name} amount"></span>
    </div>`).join('');
  return `<section class="card">
    <h3>${g.label} <span class="group-total" id="gtot-${g.id}">${money(groupTotal(g.id))}</span></h3>
    <p class="blurb">${g.blurb}</p>${rows}
  </section>`;
}

function summaryHtml() {
  return `<div class="stat"><span>Total allocated</span><strong id="sum-allocated">${money(totalAllocated())}</strong></div>
  <div class="stat"><span>Still to assign</span><strong id="sum-leftover">${money(leftover())}</strong></div>
  <div class="stat"><span>Savings rate</span><strong id="sum-rate">${savingsRate().toFixed(1)}%</strong></div>`;
}

function rulesHtml() {
  return GROUPS.map((g) => ruleBar(g.label, shareOfIncome(groupTotal(g.id)), g.target, money(groupTotal(g.id)))).join('');
}

function donutHtml() {
  return donutChart(GROUPS.map((g) => ({ label: g.label, value: groupTotal(g.id), display: money(groupTotal(g.id)) })));
}

export function refreshPlanner() {
  const a = document.getElementById('sum-allocated');
  if (!a) return;
  a.textContent = money(totalAllocated());
  document.getElementById('sum-leftover').textContent = money(leftover());
  document.getElementById('sum-rate').textContent = savingsRate().toFixed(1) + '%';
  document.getElementById('donut-box').innerHTML = donutHtml();
  document.getElementById('rules-box').innerHTML = rulesHtml();
  for (const g of GROUPS) {
    const el = document.getElementById('gtot-' + g.id);
    if (el) el.textContent = money(groupTotal(g.id));
  }
  const warn = document.getElementById('over-warn');
  if (warn) warn.hidden = leftover() >= 0;
}

export function viewPlanner() {
  return `<h1>Plan this month</h1>
  <p class="lede">One household, one month, every dollar given a job. The figures below are a worked
  example — a two-adult household taking home ${money(state.income)} — change the income and drag any
  category and the summary, the chart and the 50/30/20 check all follow at once.</p>
  <section class="card income-card">
    <label for="income">Monthly take-home income</label>
    <span class="amt-wrap big">$<input type="number" id="income" min="0" step="50" value="${state.income}"></span>
    <p class="warn" id="over-warn" ${leftover() >= 0 ? 'hidden' : ''}>You have allocated more than you earn — trim a Want first, then look at the big Needs.</p>
  </section>
  <div class="planner-grid">
    <div class="planner-cols">${GROUPS.map(groupSection).join('')}</div>
    <aside class="planner-side">
      <section class="card summary-card"><h3>Summary</h3><div class="stats">${summaryHtml()}</div>
      <div id="donut-box">${donutHtml()}</div></section>
      <section class="card"><h3>The 50/30/20 check</h3>
      <p class="blurb">A common rule of thumb: about 50% of take-home on needs, 30% on wants, 20% to savings and extra debt. The marker on each bar is the guide share.</p>
      <div id="rules-box">${rulesHtml()}</div></section>
    </aside>
  </div>`;
}

export function viewCategories() {
  const rows = CATEGORIES.map((c) => {
    const g = GROUPS.find((x) => x.id === c.group);
    return `<tr><td><strong>${c.name}</strong><br><span class="note">${c.note}</span></td>
    <td>${g.label}</td><td class="num">${money(state.amounts[c.id])}</td>
    <td>${shareBar(shareOfIncome(state.amounts[c.id]))} ${shareOfIncome(state.amounts[c.id]).toFixed(1)}%</td>
    <td>${c.typical}</td></tr>`;
  }).join('');
  return `<h1>Categories, explained</h1>
  <p class="lede">Fourteen categories cover a typical household. Amounts are the ones currently set on
  the <a href="#/">Planner</a> — edit them there and this table follows. The “typical” column is a
  sanity range, not a rule: a city renter and a rural homeowner will land in different places.</p>
  <section class="card table-card"><table class="data-table">
    <thead><tr><th>Category</th><th>Group</th><th class="num">Per month</th><th>Share of income</th><th>Typical</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="2">All categories</td><td class="num">${money(totalAllocated())}</td>
    <td>${shareOfIncome(totalAllocated()).toFixed(1)}%</td><td>of ${money(state.income)} take-home</td></tr></tfoot>
  </table></section>`;
}

function goalsHtml() {
  const gm = goalMonthly();
  const fits = gm <= Math.max(0, leftover()) + groupTotal('savings');
  return `<div class="stat"><span>Needed per month</span><strong>${money(gm)}</strong></div>
  <div class="stat"><span>Goal total</span><strong>${money(state.goal.target)}</strong></div>
  <p class="verdict">${fits
    ? 'That fits inside what your current plan already sets aside for savings plus anything still unassigned — keep the plan and the goal funds itself.'
    : 'That is more than your plan currently sets aside. Extend the months, shrink the goal, or free the difference on the Planner page.'}</p>`;
}

function cushionHtml() {
  return `<div class="stat"><span>Cushion target</span><strong>${money(cushionTarget())}</strong></div>
  <div class="stat"><span>Save per month</span><strong>${money(cushionMonthly())}</strong></div>
  <p class="verdict">Sized on your Needs of ${money(groupTotal('needs'))} a month — in a real emergency the Wants pause, so the cushion only has to carry the essentials.</p>`;
}

export function refreshGoals() {
  const g = document.getElementById('goal-result');
  if (g) g.innerHTML = goalsHtml();
  const c = document.getElementById('cushion-result');
  if (c) c.innerHTML = cushionHtml();
}

export function viewGoals() {
  return `<h1>Savings goals</h1>
  <p class="lede">Two calculators that read your live plan from the <a href="#/">Planner</a> page:
  what a named goal costs per month, and how big an emergency cushion your household actually needs.</p>
  <div class="two-col">
  <section class="card">
    <h3>A named goal</h3>
    <label>Goal name <input type="text" id="goal-name" value="${state.goal.name}"></label>
    <label>It costs $<input type="number" id="goal-target" min="0" step="50" value="${state.goal.target}"></label>
    <label>Save for <input type="number" id="goal-months" min="1" max="120" step="1" value="${state.goal.months}"> months</label>
    <div class="stats" id="goal-result">${goalsHtml()}</div>
  </section>
  <section class="card">
    <h3>Emergency cushion</h3>
    <label>Cover <select id="cushion-months">
      ${[3, 6, 9, 12].map((m) => `<option value="${m}" ${m === state.cushionMonths ? 'selected' : ''}>${m} months</option>`).join('')}
    </select> of essential spending</label>
    <label>Build it over <select id="cushion-horizon">
      ${[6, 12, 18, 24].map((m) => `<option value="${m}" ${m === state.cushionHorizon ? 'selected' : ''}>${m} months</option>`).join('')}
    </select></label>
    <div class="stats" id="cushion-result">${cushionHtml()}</div>
  </section>
  </div>
  <section class="card"><h3>Which goal first?</h3>
  <p>Build a starter cushion of one month of needs before aiming at holidays or gadgets — it is the
  difference between a bad week and a debt spiral. Then clear any debt charging over roughly 10%
  interest, finish the cushion to three to six months, and only then split savings between long-term
  goals and treats. The order matters more than the amounts: a small plan you keep beats a perfect
  plan abandoned by March.</p></section>`;
}

function billsTotalsHtml() {
  const m = billsMonthlyTotal();
  return `<div class="stat"><span>Monthly equivalent</span><strong>${money(m)}</strong></div>
  <div class="stat"><span>True yearly cost</span><strong>${money(m * 12)}</strong></div>
  <div class="stat"><span>Bills switched on</span><strong>${state.billsOn.size} of ${BILLS.length}</strong></div>`;
}

export function refreshBills() {
  const el = document.getElementById('bills-totals');
  if (el) el.innerHTML = billsTotalsHtml();
}

export function viewBills() {
  const rows = BILLS.map((b, i) => `<tr>
    <td><label class="bill-name"><input type="checkbox" data-bill="${i}" ${state.billsOn.has(i) ? 'checked' : ''}> ${b.name}</label></td>
    <td class="num">${money(b.amount)}</td><td>every ${b.per}</td>
    <td class="num">${money(billMonthly(b))}</td><td class="num">${money(billMonthly(b) * 12)}</td></tr>`).join('');
  return `<h1>Every recurring bill, honestly priced</h1>
  <p class="lede">Yearly and six-monthly bills are where budgets quietly break. This page converts each
  one to its monthly equivalent — the amount to set aside every month so the bill is never a surprise.
  Untick a bill to see the plan without it.</p>
  <section class="card table-card"><table class="data-table">
    <thead><tr><th>Bill</th><th class="num">Charged</th><th>Period</th><th class="num">Per month</th><th class="num">Per year</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="stats" id="bills-totals">${billsTotalsHtml()}</div>
  <p class="note">Tip: keep a separate “bills” pot and move the monthly equivalent into it on payday.
  When the car insurance lands, the money is already sitting there.</p></section>`;
}

export function viewGuide() {
  return `<h1>The Hearth &amp; Ledger guide</h1>
  <p class="lede">The short version of how this planner thinks, and the monthly routine that keeps a
  budget alive after the first enthusiastic week.</p>
  <section class="card"><h3>1. Give every dollar a job</h3>
  <p>A budget is not a record of where money went; it is a decision, made in advance, about where it
  will go. On the <a href="#/">Planner</a>, income minus allocations should reach zero on purpose —
  with the last dollars assigned to savings, not left to evaporate.</p></section>
  <section class="card"><h3>2. Check the shape with 50/30/20</h3>
  <p>Roughly 50% of take-home for needs, 30% for wants, 20% for savings and extra debt. It is a
  compass, not a law: high-rent cities push needs toward 60%, and the fix is usually time (a cheaper
  home at the next move) rather than guilt about coffee.</p></section>
  <section class="card"><h3>3. Smooth the lumpy bills</h3>
  <p>Insurance, registrations and holidays arrive rarely and hit hard. The <a href="#/bills">Bills</a>
  page turns each into a small monthly set-aside, so no month is “the bad month”.</p></section>
  <section class="card"><h3>4. Pay future you first</h3>
  <p>Move savings on payday, not with whatever survives the month — nothing survives the month.
  Schedule the transfer for payday itself, while the balance is at its highest: a transfer left
  for later in the month quietly turns optional, and optional transfers get skipped.
  The <a href="#/goals">Goals</a> page sizes the emergency cushion and prices any named goal against
  the plan you actually have.</p></section>
  <section class="card"><h3>The 20-minute monthly routine</h3>
  <ol class="routine">
    <li>On payday: move the savings and bill-pot amounts out of the spending account.</li>
    <li>Mid-month: glance at groceries and eating out — the two categories that drift.</li>
    <li>Month's end: compare each category with the plan, move one small fix into next month, and forgive the rest.</li>
    <li>Twice a year: audit subscriptions and re-quote insurance and phone plans.</li>
  </ol></section>`;
}
