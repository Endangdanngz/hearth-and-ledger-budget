// planner.js — the budget's state and every calculation the site shows.
// One module-level state object is shared by all pages, so a figure changed
// on the Planner is already changed when you open Goals or Bills.

import { CATEGORIES, BILLS, PER_MONTHS, SAMPLE_INCOME } from './data.js';

export const state = {
  income: SAMPLE_INCOME,
  amounts: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.def])),
  billsOn: new Set(BILLS.map((_, i) => i)),
  goal: { name: 'Family trip to the coast', target: 2400, months: 8 },
  cushionMonths: 6,
  cushionHorizon: 12,
};

export function money(n) {
  const v = Math.round(n);
  return '$' + v.toLocaleString('en-US');
}

export function groupTotal(groupId) {
  return CATEGORIES.filter((c) => c.group === groupId).reduce((s, c) => s + (state.amounts[c.id] || 0), 0);
}

export function totalAllocated() {
  return CATEGORIES.reduce((s, c) => s + (state.amounts[c.id] || 0), 0);
}

export function leftover() {
  return state.income - totalAllocated();
}

export function savingsRate() {
  if (state.income <= 0) return 0;
  return ((groupTotal('savings') + Math.max(0, leftover())) / state.income) * 100;
}

export function shareOfIncome(amount) {
  if (state.income <= 0) return 0;
  return (amount / state.income) * 100;
}

// Bills maths: every bill converted to a monthly equivalent so unlike
// billing periods can be added honestly.
export function billMonthly(bill) {
  return bill.amount / PER_MONTHS[bill.per];
}

export function billsMonthlyTotal() {
  return BILLS.reduce((s, b, i) => s + (state.billsOn.has(i) ? billMonthly(b) : 0), 0);
}

export function goalMonthly() {
  const g = state.goal;
  return g.months > 0 ? g.target / g.months : 0;
}

// The emergency cushion is sized on needs only: wants can pause in a crisis.
export function cushionTarget() {
  return groupTotal('needs') * state.cushionMonths;
}

export function cushionMonthly() {
  return state.cushionHorizon > 0 ? cushionTarget() / state.cushionHorizon : 0;
}
