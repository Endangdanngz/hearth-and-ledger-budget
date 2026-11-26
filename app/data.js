// Hearth & Ledger — data.js
// The household's raw material: the budget categories with the share of
// take-home pay households typically give them, the recurring bills with how
// often they really land, and the small formatting helpers every view uses.
// Nothing here touches the page; the numbers are the site's starting example,
// a two-adult household with a take-home pay of $5,400 a month.
'use strict';

// kind is one of 'need', 'want', 'save'. lowPct/highPct are the typical range
// as a percentage of monthly take-home pay, the sort of range a money adviser
// would quote before looking at a specific family's bills. sliderMax keeps the
// planner's sliders useful: nobody needs a grocery slider that runs to $9,000.
var HL_CATEGORIES = [
  { id: 'housing',   name: 'Housing — rent & utilities', kind: 'need', amount: 1380, sliderMax: 3000, lowPct: 25, highPct: 30, note: 'Rent or mortgage plus gas, electric, water and bins.' },
  { id: 'groceries', name: 'Groceries & staples',        kind: 'need', amount: 640,  sliderMax: 1600, lowPct: 10, highPct: 13, note: 'The weekly shop, cleaning things and toiletries.' },
  { id: 'transport', name: 'Transport',                  kind: 'need', amount: 360,  sliderMax: 1200, lowPct: 8,  highPct: 11, note: 'Fuel or fares, parking, servicing and repairs.' },
  { id: 'insurance', name: 'Insurance',                  kind: 'need', amount: 235,  sliderMax: 900,  lowPct: 4,  highPct: 6,  note: 'Car, home contents and life cover, spread monthly.' },
  { id: 'health',    name: 'Healthcare & pharmacy',      kind: 'need', amount: 120,  sliderMax: 900,  lowPct: 2,  highPct: 5,  note: 'Prescriptions, dentist, glasses and the odd physio.' },
  { id: 'debt',      name: 'Debt minimums',              kind: 'need', amount: 195,  sliderMax: 1600, lowPct: 3,  highPct: 8,  note: 'Minimum payments only; extra goes under Investments.' },
  { id: 'phone',     name: 'Phone & internet',           kind: 'need', amount: 90,   sliderMax: 400,  lowPct: 1,  highPct: 3,  note: 'Broadband plus two mobile contracts.' },
  { id: 'dining',    name: 'Dining out & coffee',        kind: 'want', amount: 260,  sliderMax: 1000, lowPct: 3,  highPct: 6,  note: 'Takeaways, restaurants and the weekday coffee.' },
  { id: 'fun',       name: 'Entertainment & streaming',  kind: 'want', amount: 85,   sliderMax: 500,  lowPct: 1,  highPct: 3,  note: 'Streaming, games, cinema and books.' },
  { id: 'shopping',  name: 'Shopping & clothes',         kind: 'want', amount: 190,  sliderMax: 1000, lowPct: 3,  highPct: 5,  note: 'Clothes, shoes and things for the house you chose.' },
  { id: 'travel',    name: 'Travel & days out',          kind: 'want', amount: 240,  sliderMax: 1600, lowPct: 3,  highPct: 6,  note: 'A holiday fund drip-fed monthly, plus days out.' },
  { id: 'care',      name: 'Personal care & gym',        kind: 'want', amount: 110,  sliderMax: 600,  lowPct: 1,  highPct: 3,  note: 'Haircuts, toiletries beyond basics, one gym membership.' },
  { id: 'emergency', name: 'Emergency fund',             kind: 'save', amount: 350,  sliderMax: 2000, lowPct: 5,  highPct: 10, note: 'Until it holds six months of needs; then redirect it.' },
  { id: 'future',    name: 'Investments & retirement',   kind: 'save', amount: 550,  sliderMax: 3000, lowPct: 8,  highPct: 15, note: 'Pension top-ups and a plain index fund, on payday.' }
];

var HL_KIND_LABEL = { need: 'Needs', want: 'Wants', save: 'Savings' };
var HL_KIND_BLURB = {
  need: 'The bills that keep the household running whether the month is kind or not.',
  want: 'The spending that makes life good — planned, so it never ambushes the essentials.',
  save: 'Money sent to work for future you before the month has a chance to spend it.'
};

// timesPerYear is how often the bill actually lands: 52 weekly, 12 monthly,
// 4 quarterly, 2 twice a year, 1 yearly. The Bills view turns each into its
// monthly equivalent and its true yearly cost from these two numbers alone.
var HL_BILLS = [
  { id: 'rent',      name: 'Rent',                    amount: 1380, timesPerYear: 12, cadence: 'monthly',    essential: true },
  { id: 'electric',  name: 'Electricity',             amount: 96,   timesPerYear: 12, cadence: 'monthly',    essential: true },
  { id: 'water',     name: 'Water & sewer',           amount: 162,  timesPerYear: 4,  cadence: 'quarterly',  essential: true },
  { id: 'internet',  name: 'Broadband internet',      amount: 60,   timesPerYear: 12, cadence: 'monthly',    essential: true },
  { id: 'mobiles',   name: 'Mobile phones (×2)',      amount: 70,   timesPerYear: 12, cadence: 'monthly',    essential: true },
  { id: 'carins',    name: 'Car insurance',           amount: 846,  timesPerYear: 2,  cadence: 'twice a year', essential: true },
  { id: 'homeins',   name: 'Home & contents insurance', amount: 1180, timesPerYear: 1, cadence: 'yearly',   essential: true },
  { id: 'proptax',   name: 'Property tax',            amount: 2150, timesPerYear: 1,  cadence: 'yearly',     essential: true },
  { id: 'carreg',    name: 'Car registration & inspection', amount: 310, timesPerYear: 1, cadence: 'yearly', essential: true },
  { id: 'streaming', name: 'Streaming bundle',        amount: 28,   timesPerYear: 12, cadence: 'monthly',    essential: false },
  { id: 'gym',       name: 'Gym membership',          amount: 39,   timesPerYear: 12, cadence: 'monthly',    essential: false },
  { id: 'cleaner',   name: 'House cleaner',           amount: 70,   timesPerYear: 26, cadence: 'every two weeks', essential: false }
];

// Whole dollars with a thousands comma: 1380 -> "$1,380". Cents are noise in a
// monthly plan, so every figure on the site is rounded to the dollar.
function hlMoney(value) {
  var rounded = Math.round(Number(value) || 0);
  var sign = rounded < 0 ? '-$' : '$';
  var digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return sign + digits;
}

// A share as a tidy percentage: 0.559 -> "56%", 0.164 -> "16%".
function hlShare(part, whole) {
  if (!whole) return '0%';
  return Math.round((part / whole) * 100) + '%';
}

// The month a savings plan lands on, counted from today: 25 -> "Mar 2028".
function hlMonthName(monthsAhead) {
  var names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + monthsAhead);
  return names[d.getMonth()] + ' ' + d.getFullYear();
}
