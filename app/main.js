// main.js — the router and the event wiring. Hash routes keep every page
// reachable by a link and working from plain static files, no server logic.

import { state } from './planner.js';
import { viewPlanner, viewCategories, viewGoals, viewBills, viewGuide, refreshPlanner, refreshGoals, refreshBills } from './views.js';

const ROUTES = {
  '/': { view: viewPlanner, nav: 'planner' },
  '/categories': { view: viewCategories, nav: 'categories' },
  '/goals': { view: viewGoals, nav: 'goals' },
  '/bills': { view: viewBills, nav: 'bills' },
  '/guide': { view: viewGuide, nav: 'guide' },
};

function route() {
  const path = location.hash.replace(/^#/, '') || '/';
  return ROUTES[path] || ROUTES['/'];
}

function render() {
  const r = route();
  document.getElementById('app').innerHTML = r.view();
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('data-nav') === r.nav);
  });
  window.scrollTo(0, 0);
}

// One delegated listener handles every control on every page.
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'income') {
    state.income = Math.max(0, Number(t.value) || 0);
    refreshPlanner();
    return;
  }
  if (t.dataset && t.dataset.cat) {
    const v = Math.max(0, Number(t.value) || 0);
    state.amounts[t.dataset.cat] = v;
    // Keep the row's slider and number box in step without a re-render.
    document.querySelectorAll(`[data-cat="${t.dataset.cat}"]`).forEach((el) => {
      if (el !== t) el.value = v;
    });
    refreshPlanner();
    return;
  }
  if (t.id === 'goal-name') { state.goal.name = t.value; return; }
  if (t.id === 'goal-target') { state.goal.target = Math.max(0, Number(t.value) || 0); refreshGoals(); return; }
  if (t.id === 'goal-months') { state.goal.months = Math.max(1, Number(t.value) || 1); refreshGoals(); return; }
  if (t.id === 'cushion-months') { state.cushionMonths = Number(t.value); refreshGoals(); return; }
  if (t.id === 'cushion-horizon') { state.cushionHorizon = Number(t.value); refreshGoals(); return; }
});

document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.dataset && t.dataset.bill !== undefined) {
    const i = Number(t.dataset.bill);
    if (t.checked) state.billsOn.add(i); else state.billsOn.delete(i);
    refreshBills();
  }
  if (t.id === 'cushion-months' || t.id === 'cushion-horizon') {
    state[t.id === 'cushion-months' ? 'cushionMonths' : 'cushionHorizon'] = Number(t.value);
    refreshGoals();
  }
});

window.addEventListener('hashchange', render);
render();
