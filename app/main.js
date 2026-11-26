// Hearth & Ledger — main.js
// The router and nothing more: the address bar's hash names a view, the view
// draws itself into <main>, and the nav link for it is lit. Routes are
// #/planner, #/categories, #/goals, #/bills and #/guide; anything else —
// including the bare page — opens the Planner, the site's front door.
'use strict';

var HL_ROUTES = {
  planner: hlViewPlanner,
  categories: hlViewCategories,
  goals: hlViewGoals,
  bills: hlViewBills,
  guide: hlViewGuide
};

function hlRouteName() {
  var hash = window.location.hash.replace(/^#\/?/, '').split('/')[0];
  return Object.prototype.hasOwnProperty.call(HL_ROUTES, hash) ? hash : 'planner';
}

function hlRender() {
  var name = hlRouteName();
  var main = document.getElementById('app');
  HL_ROUTES[name](main);
  var links = document.querySelectorAll('.site-nav a');
  for (var i = 0; i < links.length; i++) {
    var on = links[i].getAttribute('data-route') === name;
    links[i].classList.toggle('active', on);
    if (on) links[i].setAttribute('aria-current', 'page');
    else links[i].removeAttribute('aria-current');
  }
  document.title = 'Hearth & Ledger — ' + name.charAt(0).toUpperCase() + name.slice(1);
}

window.addEventListener('hashchange', hlRender);
hlRender();
