// Hearth & Ledger — views.js
// The five views of the site, one function each. Every view draws itself into
// the page's <main> from the shared plan (planner.js) and wires its own
// controls; the router in main.js only decides which one runs. Figures are
// never typed into the markup by hand — they are computed at draw time, so a
// view cannot drift away from the plan it describes.
'use strict';

function hlEsc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ------------------------------------------------ the Planner */

function hlViewPlanner(root) {
  var groups = ['need', 'want', 'save'].map(function (kind) {
    var rows = HL_CATEGORIES.filter(function (c) { return c.kind === kind; }).map(function (cat) {
      return '<div class="cat-row" data-cat="' + cat.id + '">' +
        '<div class="cat-top"><label for="num-' + cat.id + '">' + cat.name + '</label>' +
        '<span class="cat-share" id="share-' + cat.id + '"></span></div>' +
        '<div class="cat-controls">' +
          '<input type="range" id="rng-' + cat.id + '" min="0" max="' + cat.sliderMax + '" step="10" value="' + cat.amount + '" aria-label="' + cat.name + ' slider">' +
          '<span class="money-box">$<input type="number" id="num-' + cat.id + '" min="0" step="10" value="' + cat.amount + '"></span>' +
        '</div>' +
        '<p class="cat-note">' + cat.note + '</p></div>';
    }).join('');
    return '<section class="card"><h3><span class="chip chip-' + kind + '"></span>' + HL_KIND_LABEL[kind] + '</h3>' +
      '<p class="kind-blurb">' + HL_KIND_BLURB[kind] + '</p>' + rows + '</section>';
  }).join('');

  root.innerHTML =
    '<div class="view-head"><h2>The monthly plan</h2>' +
    '<p>One page for the whole month. Set the pay, give every category a figure, and the plan keeps its own totals — nothing is saved anywhere, so play with the numbers until they look like your life.</p></div>' +
    '<div class="card income-card"><label for="income">Take-home pay, per month</label>' +
    '<span class="money-box big">$<input type="number" id="income" min="0" step="50" value="' + hlPlan.income + '"></span>' +
    '<p class="hint">After tax, as it lands in the account. Everything below is measured against this.</p></div>' +
    '<div class="planner-grid"><div class="planner-main">' + groups + '</div>' +
    '<aside class="planner-side">' +
      '<section class="card summary-card"><h3>The month at a glance</h3>' +
        '<dl class="summary">' +
        '<div><dt>Allocated</dt><dd id="sum-allocated"></dd></div>' +
        '<div><dt>Still unassigned</dt><dd id="sum-unassigned"></dd></div>' +
        '<div><dt>Savings rate</dt><dd id="sum-rate"></dd></div></dl>' +
        '<div id="donut"></div><div id="donut-legend"></div>' +
        '<p class="hint" id="sum-advice"></p></section>' +
      '<section class="card"><h3>The 50/30/20 check</h3>' +
        '<p class="kind-blurb">A rule of thumb, not a law: half the pay to needs, a third to wants, a fifth to savings.</p>' +
        '<div id="rule-check"></div></section>' +
    '</aside></div>';

  root.querySelector('#income').addEventListener('input', function (e) {
    hlSetIncome(e.target.value);
    hlPlannerRefresh(root);
  });
  HL_CATEGORIES.forEach(function (cat) {
    var range = root.querySelector('#rng-' + cat.id);
    var num = root.querySelector('#num-' + cat.id);
    range.addEventListener('input', function () { hlSetAmount(cat.id, range.value); num.value = range.value; hlPlannerRefresh(root); });
    num.addEventListener('input', function () { hlSetAmount(cat.id, num.value); range.value = Math.min(Number(num.value) || 0, cat.sliderMax); hlPlannerRefresh(root); });
  });
  hlPlannerRefresh(root);
}

// Refreshes everything on the Planner that a changed figure can move: the
// summary, the ring, the rule check and each category's share of pay.
function hlPlannerRefresh(root) {
  var t = hlTotals();
  root.querySelector('#sum-allocated').textContent = hlMoney(t.allocated);
  var un = root.querySelector('#sum-unassigned');
  un.textContent = hlMoney(t.unassigned);
  un.className = t.unassigned < 0 ? 'over' : '';
  root.querySelector('#sum-rate').textContent = hlShare(t.save, hlPlan.income) + ' of pay';
  root.querySelector('#sum-advice').textContent = t.unassigned < 0
    ? 'The plan promises ' + hlMoney(-t.unassigned) + ' more than the pay holds. Trim wants first, then look at the big needs.'
    : t.unassigned > 0
      ? hlMoney(t.unassigned) + ' has no job yet. A plan where every dollar is assigned is a plan that survives the month — send it to savings or a goal.'
      : 'Every dollar has a job. That is the whole trick.';

  var segments = [
    { key: 'need', label: 'Needs', value: t.need },
    { key: 'want', label: 'Wants', value: t.want },
    { key: 'save', label: 'Savings', value: t.save },
    { key: 'rest', label: 'Unassigned', value: Math.max(0, t.unassigned) }
  ];
  root.querySelector('#donut').innerHTML = hlDonutSVG(segments, hlShare(t.save, hlPlan.income), 'goes to savings');
  root.querySelector('#donut-legend').innerHTML = hlDonutLegend(segments, hlPlan.income);

  root.querySelector('#rule-check').innerHTML = hlRuleCheck().map(function (row) {
    var width = Math.min(100, row.sharePct);
    var state = row.verdict === 'On track' ? 'ok' : 'warn';
    return '<div class="rule-row"><div class="rule-head"><span>' + row.label + '</span>' +
      '<span class="rule-fig">' + row.sharePct.toFixed(0) + '% of pay · target ' + row.target + '%</span></div>' +
      '<div class="rule-track"><div class="rule-fill fill-' + row.kind + '" style="width:' + width + '%"></div>' +
      '<span class="rule-marker" style="left:' + row.target + '%"></span></div>' +
      '<p class="rule-verdict ' + state + '">' + row.verdict + '</p></div>';
  }).join('');

  HL_CATEGORIES.forEach(function (cat) {
    var el = root.querySelector('#share-' + cat.id);
    if (el) el.textContent = hlShare(hlPlan.amounts[cat.id], hlPlan.income) + ' of pay';
  });
}

/* ------------------------------------------------ the Categories table */

function hlViewCategories(root) {
  var t = hlTotals();
  var rows = HL_CATEGORIES.map(function (cat) {
    var amount = hlPlan.amounts[cat.id];
    var pct = hlPlan.income ? (amount / hlPlan.income) * 100 : 0;
    var reading, cls;
    if (cat.kind === 'save') {
      reading = pct >= cat.lowPct ? 'Healthy' : 'Light — build it up';
      cls = pct >= cat.lowPct ? 'ok' : 'warn';
    } else if (pct < cat.lowPct) {
      reading = 'Below typical'; cls = 'ok';
    } else if (pct > cat.highPct) {
      reading = 'Above typical'; cls = 'warn';
    } else {
      reading = 'In range'; cls = 'ok';
    }
    return '<tr><td><strong>' + cat.name + '</strong><br><span class="cell-note">' + cat.note + '</span></td>' +
      '<td>' + HL_KIND_LABEL[cat.kind] + '</td>' +
      '<td>' + cat.lowPct + '–' + cat.highPct + '%</td>' +
      '<td class="num">' + hlMoney(amount) + '</td>' +
      '<td class="num">' + pct.toFixed(0) + '%</td>' +
      '<td><span class="badge ' + cls + '">' + reading + '</span></td></tr>';
  }).join('');

  root.innerHTML =
    '<div class="view-head"><h2>Categories, honestly measured</h2>' +
    '<p>The fourteen categories of the plan against the share of take-home pay households typically give them. “Above typical” is not a scolding — city rent does it on its own — it is a signpost to where a change would actually move the month. Change any figure on the Planner and this table follows.</p></div>' +
    '<div class="card table-card"><table class="cats"><thead><tr>' +
    '<th>Category</th><th>Type</th><th>Typical range</th><th class="num">This plan</th><th class="num">Share</th><th>Reading</th>' +
    '</tr></thead><tbody>' + rows + '</tbody>' +
    '<tfoot><tr><td colspan="3">Total allocated</td><td class="num">' + hlMoney(t.allocated) + '</td>' +
    '<td class="num">' + hlShare(t.allocated, hlPlan.income) + '</td><td></td></tr></tfoot></table></div>' +
    '<div class="card"><h3>Reading the ranges</h3>' +
    '<p>The ranges are shares of take-home pay, not of spending, so they still mean something in a month when you spend less than you earn. Two households can both be “in range” on groceries and eat very differently — the range tells you the size of the lever, not the quality of the life. The categories worth a second look are the ones that are both above range and large: a 2% trim to housing frees more than cutting entertainment to zero.</p></div>';
}

/* ------------------------------------------------ Goals */

var hlGoal = { name: 'A reliable used car', target: 9000, saved: 2600, monthly: 300 };
var hlEmergencyMonthly = 300;

function hlViewGoals(root) {
  root.innerHTML =
    '<div class="view-head"><h2>Goals with dates on them</h2>' +
    '<p>A goal without a date is a wish. Give a goal a target and a monthly amount and it gets a landing month; the emergency fund underneath is sized from your own needs, not from a stranger\u2019s rule.</p></div>' +
    '<div class="two-col">' +
    '<section class="card"><h3>Name a goal</h3>' +
      '<div class="field"><label for="goal-name">What is it for?</label><input type="text" id="goal-name" value="' + hlEsc(hlGoal.name) + '"></div>' +
      '<div class="field"><label for="goal-target">It costs</label><span class="money-box">$<input type="number" id="goal-target" min="0" step="100" value="' + hlGoal.target + '"></span></div>' +
      '<div class="field"><label for="goal-saved">Already saved</label><span class="money-box">$<input type="number" id="goal-saved" min="0" step="100" value="' + hlGoal.saved + '"></span></div>' +
      '<div class="field"><label for="goal-monthly">Put aside each month</label><span class="money-box">$<input type="number" id="goal-monthly" min="0" step="25" value="' + hlGoal.monthly + '"></span></div>' +
      '<div id="goal-result"></div></section>' +
    '<section class="card"><h3>The emergency fund ladder</h3>' +
      '<p class="kind-blurb">Your plan\u2019s needs come to <strong id="ef-needs"></strong> a month. An emergency fund is those needs, covered for a run of bad months:</p>' +
      '<div class="field"><label for="ef-monthly">Building it with, per month</label><span class="money-box">$<input type="number" id="ef-monthly" min="0" step="25" value="' + hlEmergencyMonthly + '"></span></div>' +
      '<div id="ef-ladder"></div>' +
      '<p class="hint">Start at the 3-month rung. Six is the classic target; nine is for one-income households and the self-employed.</p></section>' +
    '</div>';

  function refreshGoal() {
    hlGoal.name = root.querySelector('#goal-name').value;
    hlGoal.target = Number(root.querySelector('#goal-target').value) || 0;
    hlGoal.saved = Number(root.querySelector('#goal-saved').value) || 0;
    hlGoal.monthly = Number(root.querySelector('#goal-monthly').value) || 0;
    var months = hlMonthsToGoal(hlGoal.target, hlGoal.saved, hlGoal.monthly);
    var pct = hlGoal.target ? Math.min(100, (hlGoal.saved / hlGoal.target) * 100) : 100;
    var html = '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      '<p class="goal-line">' + hlMoney(hlGoal.saved) + ' of ' + hlMoney(hlGoal.target) + ' — ' + pct.toFixed(0) + '% there.</p>';
    if (months === 0) {
      html += '<p class="goal-verdict ok">Fully funded. Move this money\u2019s monthly amount to the next goal.</p>';
    } else if (months === Infinity) {
      html += '<p class="goal-verdict warn">At $0 a month this goal never lands. Even $25 a month gives it a date.</p>';
    } else {
      html += '<p class="goal-verdict ok">At ' + hlMoney(hlGoal.monthly) + ' a month, <strong>' + hlEsc(hlGoal.name || 'the goal') + '</strong> is fully funded in ' + months + (months === 1 ? ' month' : ' months') + ' — ' + hlMonthName(months) + '. That is ' + hlMoney(hlGoal.monthly / 4.33) + ' a week.</p>';
    }
    root.querySelector('#goal-result').innerHTML = html;
  }

  function refreshLadder() {
    hlEmergencyMonthly = Number(root.querySelector('#ef-monthly').value) || 0;
    root.querySelector('#ef-needs').textContent = hlMoney(hlTotals().need);
    root.querySelector('#ef-ladder').innerHTML = '<table class="ladder"><thead><tr><th>Cover</th><th class="num">Fund needed</th><th class="num">Months to build</th></tr></thead><tbody>' +
      hlEmergencyLadder(hlEmergencyMonthly).map(function (rung) {
        var eta = rung.eta === Infinity ? '—' : rung.eta + ' (by ' + hlMonthName(rung.eta) + ')';
        return '<tr><td>' + rung.months + ' months of needs</td><td class="num">' + hlMoney(rung.target) + '</td><td class="num">' + eta + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  ['goal-name', 'goal-target', 'goal-saved', 'goal-monthly'].forEach(function (id) {
    root.querySelector('#' + id).addEventListener('input', refreshGoal);
  });
  root.querySelector('#ef-monthly').addEventListener('input', refreshLadder);
  refreshGoal();
  refreshLadder();
}

/* ------------------------------------------------ Bills */

var hlBillsIn = {};
HL_BILLS.forEach(function (b) { hlBillsIn[b.id] = true; });

function hlViewBills(root) {
  var rows = HL_BILLS.map(function (bill) {
    var f = hlBillFigures(bill);
    return '<tr data-bill="' + bill.id + '"><td><input type="checkbox" id="bill-' + bill.id + '" ' + (hlBillsIn[bill.id] ? 'checked' : '') + ' aria-label="Include ' + bill.name + '"></td>' +
      '<td><label for="bill-' + bill.id + '"><strong>' + bill.name + '</strong></label><br><span class="cell-note">' + hlMoney(f.each) + ', ' + bill.cadence + (bill.essential ? ' · essential' : ' · optional') + '</span></td>' +
      '<td class="num">' + hlMoney(f.monthly) + '</td><td class="num">' + hlMoney(f.yearly) + '</td></tr>';
  }).join('');

  root.innerHTML =
    '<div class="view-head"><h2>Bills at their true size</h2>' +
    '<p>A yearly bill feels small the month it is ignored and enormous the month it lands. Here every bill is shown two honest ways: what it averages a month, and what it truly costs across a year. Untick one to see the month without it.</p></div>' +
    '<div class="card table-card"><table class="cats"><thead><tr><th></th><th>Bill</th><th class="num">Per month</th><th class="num">True yearly cost</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div class="bills-totals" id="bills-totals"></div></div>' +
    '<div class="card"><h3>The bills pot</h3><p id="bills-pot"></p></div>';

  function refresh() {
    var monthly = 0, yearly = 0, lumpyMonthly = 0;
    HL_BILLS.forEach(function (bill) {
      if (!hlBillsIn[bill.id]) return;
      var f = hlBillFigures(bill);
      monthly += f.monthly;
      yearly += f.yearly;
      if (bill.timesPerYear < 12) lumpyMonthly += f.monthly;
    });
    root.querySelector('#bills-totals').innerHTML =
      '<p>The ticked bills average <strong>' + hlMoney(monthly) + ' a month</strong> and cost <strong>' + hlMoney(yearly) + ' a year</strong>.</p>';
    root.querySelector('#bills-pot').textContent = lumpyMonthly > 0
      ? 'The bills that land less often than monthly — insurance, taxes, registration — average ' + hlMoney(lumpyMonthly) + ' a month. Move that much into a separate bills pot every payday and the big months stop being emergencies: the money is already sitting there when the bill arrives.'
      : 'Every ticked bill is monthly, so nothing here can ambush you — the month costs what it costs, twelve times a year.';
  }

  HL_BILLS.forEach(function (bill) {
    root.querySelector('#bill-' + bill.id).addEventListener('change', function (e) {
      hlBillsIn[bill.id] = e.target.checked;
      refresh();
    });
  });
  refresh();
}

/* ------------------------------------------------ Guide */

function hlViewGuide(root) {
  root.innerHTML =
    '<div class="view-head"><h2>The Hearth &amp; Ledger guide</h2>' +
    '<p>Three ways to run a household budget, honestly compared, and the twenty minutes a month that keep any of them alive. Pick the method whose weakness you mind least — the best budget is the one still running in month six.</p></div>' +
    '<div class="three-col">' +
    '<section class="card method"><h3>50/30/20</h3><p class="method-tag">Best for: a first budget, or a shared household that needs one page of rules.</p>' +
      '<p>Split take-home pay into needs (50%), wants (30%) and savings (20%). No tracking of individual shops, no categories beyond the three — the Planner on this site is built around it.</p>' +
      '<p class="method-catch">The catch: in a high-rent city needs may honestly take 60%, and forcing them to 50% by cutting food helps nobody. Bend the ratios; keep the habit.</p></section>' +
    '<section class="card method"><h3>Zero-based</h3><p class="method-tag">Best for: variable income, or a debt you want gone by a date.</p>' +
      '<p>Every dollar of the month is given a job before the month starts, until income minus assignments is zero. Nothing drifts, because nothing is unassigned — watch the “still unassigned” line on the Planner fall to $0.</p>' +
      '<p class="method-catch">The catch: it asks for a decision about every dollar, every month. Powerful, and the first method people quietly abandon in a busy season.</p></section>' +
    '<section class="card method"><h3>Pay yourself first</h3><p class="method-tag">Best for: savers who always mean to save what is left, and never have anything left.</p>' +
      '<p>On payday, before anything else moves, the savings amount leaves for an account you do not see daily. The rest of the month then runs on what remains, with no willpower required at the till.</p>' +
      '<p class="method-catch">The catch: it saves brilliantly and budgets vaguely. Pair it with the Bills page here so the yearly bills are in a pot, not in the savings you keep raiding.</p></section>' +
    '</div>' +
    '<div class="two-col">' +
    '<section class="card"><h3>The 20-minute monthly routine</h3>' +
      '<ol class="routine">' +
      '<li><span class="mins">0–3 min</span> Open last month\u2019s bank statement. No judgement, just look: what actually left the account?</li>' +
      '<li><span class="mins">3–8 min</span> Compare the three big lines — housing, groceries, transport — with the plan. Within a tenth? Leave them alone.</li>' +
      '<li><span class="mins">8–12 min</span> Check the bills pot covers the next yearly bill due. If it is short, top it up from wants, not from savings.</li>' +
      '<li><span class="mins">12–16 min</span> Move one slider on the Planner: the category that surprised you most gets next month\u2019s honest figure.</li>' +
      '<li><span class="mins">16–20 min</span> Look at the goal dates. If a date slipped, shrink the goal or raise the month — never leave a goal dateless.</li>' +
      '</ol></section>' +
    '<section class="card"><h3>Payday, in order</h3>' +
      '<ol class="payday">' +
      '<li>Savings and goal money leave first, while the balance looks its biggest.</li>' +
      '<li>The bills pot gets its monthly share, lumpy bills included.</li>' +
      '<li>Needs are covered: rent, the shop, transport, minimums.</li>' +
      '<li>What remains is the wants money — spend it in any order, guilt-free, because steps 1 to 3 already happened.</li>' +
      '<li>Anything left on the last day goes to the goal at the top of the ladder. Sweep it; do not let it set next month\u2019s habits.</li>' +
      '</ol>' +
      '<p class="hint">The order is the method. Willpower at the end of the month is a resource nobody actually has.</p></section>' +
    '</div>' +
    '<section class="card"><h3>Your first week with the ledger</h3>' +
      '<ol class="payday">' +
      '<li><strong>Day 1 — tell the truth.</strong> Put your real take-home pay in the Planner and set housing, groceries and transport to what last month actually cost, not what it should have cost. A plan built on wishes fails by the second week.</li>' +
      '<li><strong>Day 2 — list the lumpy bills.</strong> Walk the Bills page and tick everything that lands less often than monthly. Note the bills-pot figure; that is the amount your current account has been silently failing to hold.</li>' +
      '<li><strong>Day 3 — open the pot.</strong> A second savings account, named “Bills”, costs nothing at most banks. The pot only works if it is separate enough that a good weekend cannot reach it.</li>' +
      '<li><strong>Day 4 — give the goal a date.</strong> On the Goals page, name the one thing the household is saving for first and set its monthly amount to whatever the Planner shows as unassigned. Small and dated beats large and vague.</li>' +
      '<li><strong>Day 7 — one honest look.</strong> Seven days in, compare the bank balance with the plan\u2019s shape. You are not grading yourself; you are checking the plan still describes the household. Adjust one slider and carry on.</li>' +
      '</ol>' +
      '<p class="hint">After the first week the only recurring job is the 20-minute routine above. Everything else in this guide is there for the month something changes — a move, a baby, a lost job — and the plan has to be rebuilt around a new life.</p></section>';
}
