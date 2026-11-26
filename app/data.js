// data.js — the budget's raw material: spending categories with a realistic
// sample household filled in, the recurring-bills list, and the guide's
// reference figures. Nothing here computes; planner.js does the maths.

export const SAMPLE_INCOME = 4850;

export const GROUPS = [
  { id: 'needs', label: 'Needs', target: 50, blurb: 'The bills you must pay to live and work.' },
  { id: 'wants', label: 'Wants', target: 30, blurb: 'The spending that makes life nicer, and flexes first.' },
  { id: 'savings', label: 'Savings & extra debt', target: 20, blurb: 'Money sent to future you before it can drift away.' },
];

// default is the sample household's monthly amount in dollars.
export const CATEGORIES = [
  { id: 'rent', group: 'needs', name: 'Rent or mortgage', def: 1450, typical: '25–35% of take-home', note: 'The biggest line for most households; a move or a housemate changes the whole budget.' },
  { id: 'groceries', group: 'needs', name: 'Groceries', def: 620, typical: '$450–$750 for two adults', note: 'Food cooked at home. Eating out lives under Wants, so the split stays honest.' },
  { id: 'utilities', group: 'needs', name: 'Utilities & phone', def: 210, typical: '$180–$280', note: 'Electricity, water, internet and mobile plans, averaged over the year.' },
  { id: 'transport', group: 'needs', name: 'Transport', def: 240, typical: '$200–$400 with a car', note: 'Fuel, transit passes, parking and routine maintenance.' },
  { id: 'insurance', group: 'needs', name: 'Insurance', def: 180, typical: '$150–$250', note: 'Health, car and home cover, spread monthly even when billed yearly.' },
  { id: 'debt-min', group: 'needs', name: 'Minimum debt payments', def: 150, typical: 'Whatever the statements demand', note: 'Only the required minimums. Anything extra belongs under Savings & extra debt.' },
  { id: 'eating-out', group: 'wants', name: 'Eating out & coffee', def: 220, typical: '$120–$300', note: 'Restaurants, takeaway and the coffee run.' },
  { id: 'shopping', group: 'wants', name: 'Shopping & clothes', def: 180, typical: '$100–$250', note: 'Non-essentials, gadgets and wardrobe top-ups.' },
  { id: 'entertainment', group: 'wants', name: 'Entertainment & hobbies', def: 90, typical: '$50–$150', note: 'Cinema, games, sport and days out.' },
  { id: 'subscriptions', group: 'wants', name: 'Subscriptions', def: 45, typical: '$25–$60', note: 'Streaming, music and apps. Audit this list twice a year; it creeps.' },
  { id: 'personal', group: 'wants', name: 'Personal care', def: 70, typical: '$40–$100', note: 'Haircuts, toiletries beyond the basics, gym classes.' },
  { id: 'emergency', group: 'savings', name: 'Emergency fund', def: 250, typical: 'Until it holds 3–6 months of needs', note: 'The cushion that keeps a broken boiler off a credit card.' },
  { id: 'retirement', group: 'savings', name: 'Retirement top-up', def: 200, typical: '10–15% of income in total', note: 'On top of any pension your employer already deducts.' },
  { id: 'debt-extra', group: 'savings', name: 'Extra debt payoff', def: 100, typical: 'Every spare dollar, highest rate first', note: 'Overpayments aimed at the most expensive balance.' },
];

// Recurring bills: amount is what leaves the account each time it is billed.
export const BILLS = [
  { name: 'Rent or mortgage', amount: 1450, per: 'month' },
  { name: 'Car insurance', amount: 660, per: '6 months' },
  { name: 'Phone plan', amount: 85, per: 'month' },
  { name: 'Internet', amount: 60, per: 'month' },
  { name: 'Gym membership', amount: 35, per: 'month' },
  { name: 'Car registration & inspection', amount: 220, per: 'year' },
  { name: 'Streaming bundle (annual plan)', amount: 139, per: 'year' },
  { name: 'Home contents insurance', amount: 240, per: 'year' },
  { name: 'Cloud backup & software', amount: 60, per: 'year' },
  { name: 'Holiday gifts fund', amount: 600, per: 'year' },
];

export const PER_MONTHS = { month: 1, '6 months': 6, year: 12 };
