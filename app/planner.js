// Hearth & Ledger — planner.js
// The plan itself: one state object holding take-home pay and the amount given
// to each category, plus every sum the views draw from it. Keeping the maths
// here, away from the drawing code, means the Planner, the Categories table
// and the Goals page can never disagree about a total.
'use strict';

var hlPlan = {
  income: 5400,
  amounts: {}
};
HL_CATEGORIES.forEach(function (cat) { hlPlan.amounts[cat.id] = cat.amount; });

function hlCategory(id) {
  for (var i = 0; i < HL_CATEGORIES.length; i++) {
    if (HL_CATEGORIES[i].id === id) return HL_CATEGORIES[i];
  }
  return null;
}

function hlSetAmount(id, value) {
  var n = Math.round(Number(value));
  if (!isFinite(n) || n < 0) n = 0;
  hlPlan.amounts[id] = n;
}

function hlSetIncome(value) {
  var n = Math.round(Number(value));
  if (!isFinite(n) || n < 0) n = 0;
  hlPlan.income = n;
}

// The four numbers the whole site revolves around, plus the pot still waiting
// for a job. unassigned goes negative when the plan promises more than the
// pay cheque holds, and the views say so in red rather than hiding it.
function hlTotals() {
  var t = { need: 0, want: 0, save: 0, allocated: 0, unassigned: 0, savingsRate: 0 };
  HL_CATEGORIES.forEach(function (cat) {
    t[cat.kind] += hlPlan.amounts[cat.id] || 0;
  });
  t.allocated = t.need + t.want + t.save;
  t.unassigned = hlPlan.income - t.allocated;
  t.savingsRate = hlPlan.income ? t.save / hlPlan.income : 0;
  return t;
}

// The 50/30/20 rule of thumb set against the plan as it stands: for each of
// needs, wants and savings, the target share, the plan's share, and a plain
// verdict. Needs a little over is normal in an expensive city; savings under
// target is the one worth fixing first.
var HL_RULE = [
  { kind: 'need', target: 50, label: 'Needs',   advice: 'Mostly fixed. If this runs hot, housing and transport are the only levers big enough to matter.' },
  { kind: 'want', target: 30, label: 'Wants',   advice: 'The flexible third. Trimming here is painless for a month and painful as a way of life — set a figure you can keep.' },
  { kind: 'save', target: 20, label: 'Savings', advice: 'Pay this first, on payday, into an account you cannot see from your banking app\u2019s home screen.' }
];

function hlRuleCheck() {
  var t = hlTotals();
  return HL_RULE.map(function (row) {
    var sharePct = hlPlan.income ? (t[row.kind] / hlPlan.income) * 100 : 0;
    var delta = sharePct - row.target;
    var verdict;
    if (row.kind === 'save') {
      verdict = delta >= -2 ? 'On track' : 'Behind — raise it before anything else';
    } else if (row.kind === 'need') {
      verdict = delta <= 2 ? 'On track' : 'Over — look at housing and transport first';
    } else {
      verdict = delta <= 2 ? 'On track' : 'Over — trim the flexible spending';
    }
    return {
      kind: row.kind, label: row.label, target: row.target, advice: row.advice,
      sharePct: sharePct, delta: delta, verdict: verdict,
      amount: t[row.kind]
    };
  });
}

// Months until a goal is reached at a steady monthly contribution, and the
// calendar month that lands in. Already-there goals take 0 months; a goal
// with no contribution and money still to find never arrives (Infinity).
function hlMonthsToGoal(target, saved, monthly) {
  var remaining = target - saved;
  if (remaining <= 0) return 0;
  if (monthly <= 0) return Infinity;
  return Math.ceil(remaining / monthly);
}

// The emergency-fund ladder: what 3, 6 and 9 months of essential spending
// actually come to for this household, from the plan's needs total.
function hlEmergencyLadder(monthlyContribution) {
  var needs = hlTotals().need;
  return [3, 6, 9].map(function (months) {
    var target = needs * months;
    return {
      months: months,
      target: target,
      eta: hlMonthsToGoal(target, 0, monthlyContribution)
    };
  });
}

// One bill, three honest figures: what leaves the account each time, what it
// averages a month, and what it truly costs across a year.
function hlBillFigures(bill) {
  var yearly = bill.amount * bill.timesPerYear;
  return { each: bill.amount, monthly: yearly / 12, yearly: yearly };
}
