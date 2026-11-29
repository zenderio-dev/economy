import { isEligible } from './candidate.mjs';

// All values are illustrative assumptions for a monthly sales plan.
const activities = {
  service: { name: 'студия услуг', price: 2500, units: 45, variable: 450, fixed: 42000 },
  trade: { name: 'магазин товаров', price: 1800, units: 120, variable: 1050, fixed: 54000 },
  production: { name: 'мастерская', price: 1500, units: 80, variable: 550, fixed: 45000 },
  farming: { name: 'сельскохозяйственный проект', price: 1500, units: 80, variable: 550, fixed: 45000 },
  general: { name: 'условный проект', price: 1800, units: 120, variable: 1050, fixed: 54000 },
  special: { name: 'условный проект', price: 2000, units: 60, variable: 700, fixed: 48000 },
};

const scales = {
  small: { name: 'малый', volume: 1, expenses: 1 },
  medium: { name: 'средний', volume: 4, expenses: 3 },
  large: { name: 'крупный', volume: 12, expenses: 8 },
};

const formProfiles = [
  { key: 'ip', name: 'ИП', admin: 1500, contributions: 5000 },
  { key: 'llc', name: 'ООО', admin: 5000, contributions: 0 },
  { key: 'jsc', name: 'Непубличное АО', admin: 15000, contributions: 0 },
];

const demandIndex = { lower: 0, plan: 1, higher: 2 };

export function calculate(plan, profile) {
  const fixedCosts = plan.fixed + profile.admin + profile.contributions;
  const startup = plan.initial + profile.setup + plan.working;
  const taxRate = profile.rate / 100;
  const taxesRevenue = profile.base === 'revenue';
  const netContribution = plan.price - plan.variable - (taxesRevenue ? plan.price * taxRate : 0);
  const breakEven = netContribution > 0 ? Math.ceil(fixedCosts / netContribution - 1e-9) : null;

  function at(volume) {
    const revenue = plan.price * volume;
    const operatingCost = plan.variable * volume + fixedCosts;
    const beforeTax = revenue - operatingCost;
    const tax = taxRate * (taxesRevenue ? revenue : Math.max(0, beforeTax));
    return { volume, revenue, operatingCost, beforeTax, tax, net: beforeTax - tax };
  }

  const base = at(plan.units);
  return {
    ...base,
    startup,
    breakEven,
    netContribution,
    margin: base.revenue ? base.net / base.revenue * 100 : null,
    utilization: plan.capacity ? plan.units / plan.capacity * 100 : null,
    payback: base.net > 0 && startup > 0 ? startup / base.net : null,
    firstYear: base.net * 12 - startup,
    scenarios: [at(Math.floor(plan.units * .8)), base, at(Math.ceil(plan.units * 1.2))],
  };
}

export function buildExample(answers) {
  const { name: activity, ...base } = activities[answers.activity];
  const scale = scales[answers.scale];
  const plan = {
    ...base,
    units: base.units * scale.volume,
    fixed: base.fixed * scale.expenses,
    initial: 0,
    working: 0,
    capacity: 0,
  };
  const profiles = formProfiles.map(profile => ({
    ...profile,
    admin: profile.admin * scale.expenses,
    setup: 0,
    rate: 6,
    base: 'revenue',
  }));
  return { activity, scale, plan, profiles };
}

export function compareFinances(answers, ranking, demand = 'plan', { includePreliminary = false } = {}) {
  const { activity, scale, plan, profiles } = buildExample(answers);
  const candidates = new Map(ranking.filter(row => includePreliminary ? !row.excluded.length : isEligible(row)).map(row => [row.key, row]));
  const showsPublicJointStock = candidates.has('pao');
  const rows = profiles.flatMap(profile => {
    const isPublicJointStock = profile.key === 'jsc' && showsPublicJointStock;
    const key = isPublicJointStock ? 'pao' : profile.key;
    const candidate = candidates.get(key);
    if (!candidate) return [];
    const name = isPublicJointStock ? 'ПАО' : profile.name;
    const baseline = calculate(plan, profile);
    return [{ ...baseline, ...baseline.scenarios[demandIndex[demand]], profile, name, preliminary: !isEligible(candidate) }];
  });
  return { activity, scale, plan: { ...plan, units: rows[0]?.volume ?? plan.units }, rows };
}
