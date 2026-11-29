import { isEligible } from './candidate.mjs';
import { activities, budgetActivities, financeProfiles, farmingActivities, fundingSources, scales } from './financeProfiles.mjs';

export function calculate(plan, profile) {
  const fixedCosts = plan.fixed + (plan.labor ?? 0) + (plan.payrollReserve ?? 0) + profile.admin + profile.contributions;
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

const sum = items => items.reduce((total, item) => total + item.amount, 0);
const money = value => Math.round((value + Number.EPSILON) * 100) / 100;
const entries = pairs => pairs.map(([label, amount]) => ({ label, amount: money(amount) }));

function managementCost(key, control) {
  if (control === '1') return key === 'jsc' || key === 'pao' ? 35000 : 25000;
  if (control === '2') return key === 'jsc' || key === 'pao' ? 60000 : 40000;
  return 0;
}

function commercialExample(answers, keys) {
  const scale = scales[answers.scale] ?? scales.small;
  const farming = answers.activity === 'farming';
  const source = farming ? farmingActivities : activities;
  const key = farming ? 'production' : answers.activity ?? 'general';
  const base = source[key] ?? source.special;
  const { name: activity, ...numbers } = base;
  const fixed = base.fixed * scale.expenses;
  const labor = money(fixed * .25);
  const plan = { ...numbers, units: base.units * scale.volume, fixed, labor, payrollReserve: money(labor * .2), initial: 0, working: 0, capacity: 0 };
  const profiles = keys.map(key => ({
    ...financeProfiles[key], key,
    admin: financeProfiles[key].admin * scale.expenses + managementCost(key, answers.control),
    contributions: financeProfiles[key].contributions ?? 0,
    setup: 0, rate: 6, base: 'revenue',
  }));
  return {
    kind: 'commercial', activity, scale, plan, profiles,
    explanation: 'Для всех форм одинаковы продажи, материалы, оплата труда и общий резерв на социальные платежи. Различаются условные расходы на организацию и учёт.',
    caveats: [
      'Все суммы заданы для обучения, а не взяты из рыночной статистики. 6% от выручки — одинаковая условная нагрузка, а не выбранный налоговый режим.',
      'Общая смета труда условно равна 25% постоянных расходов, резерв на социальные платежи — 20% этой сметы. Это одинаковые учебные суммы для всех форм, а не расчёт зарплаты каждого участника или страховых обязательств.',
      'НДС, амортизация, кредиты, стартовые вложения и выплаты владельцам отдельно не рассчитаны. Остаток не равен полной экономической прибыли или личному доходу.',
      ...(farming ? ['Это условный месяц сельхоздеятельности. Сезонность, урожайность и допустимость ЕСХН проверяются отдельно; КФХ не получает налоговый режим автоматически.'] : []),
      ...(answers.activity === 'special' ? ['Деятельность пока не определена: исходные числа особенно условны. Уточните продукт и разрешительные условия.'] : []),
    ],
  };
}

function budgetExample(answers, keys) {
  const scale = scales[answers.scale] ?? scales.small;
  const mainKey = keys[0];
  const participants = Math.max(1, Number(answers.owners) || 5);
  let activity, receipts, spending;
  const caveats = [
    'Это пример сметы (плана поступлений и расходов), а не прогноз финансирования. Налоги не рассчитаны: показан остаток до возможных налогов, а не освобождение от них.',
    'Для целевых поступлений отдельно проверяются назначение, условия предоставления, расходования и раздельный учёт. Платные услуги не приравниваются к пожертвованиям.',
  ];
  if (answers.purpose === 'social') {
    const base = budgetActivities[answers.socialGoal] ?? budgetActivities.services;
    activity = answers.socialGoal ? base.name : 'условная некоммерческая программа';
    receipts = [[fundingSources[answers.fundingSource] ?? 'Плановые поступления', base.price * base.units * scale.volume]];
    spending = [['Расходы на программу / услуги', base.variable * base.units * scale.volume], ['Содержание организации', base.fixed * scale.expenses]];
    caveats.push('Число учредителей не приравнивается к числу клиентов, благополучателей или доноров. Объём программы здесь задан отдельно в примере.');
  } else if (answers.purpose === 'propertyGoal') {
    const property = mainKey === 'property';
    activity = property ? 'совместное содержание недвижимости' : 'совместная закупка для участников';
    receipts = [[property ? `Платежи ${participants} участников × 6000 ₽` : `Целевой сбор ${participants} участников × 2500 ₽`, participants * (property ? 6000 : 2500)]];
    spending = property
      ? [['Содержание и обслуживание имущества', participants * 3500], ['Резерв на ремонт', participants * 500]]
      : [['Закупка для участников', participants * 1600], ['Организация и доставка', 1000]];
    caveats.push('Для простоты число плательщиков здесь равно указанному числу участников. Реальные собственники, площадь, тарифы и состав членов определяются отдельно.');
    receipts = receipts.map(([label, amount]) => [label + `; коэффициент объёма работ ×${scale.expenses}`, amount * scale.expenses]);
    spending = spending.map(([label, amount]) => [label, amount * scale.expenses]);
    caveats.push('Для имущества и закупок масштаб меняет условный объём работ на одного участника и смету, а не число учредителей.');
  }
  return {
    kind: 'budget', activity, receipts: entries(receipts), spending: entries(spending),
    scale,
    profiles: keys.map(key => ({ ...financeProfiles[key], key, admin: financeProfiles[key].admin * scale.expenses, contributions: 0 })),
    explanation: 'Смета показывает, хватит ли плановых поступлений на работу и содержание организации.',
    caveats,
  };
}

export function buildExample(answers, keys = ['ip', 'llc', 'jsc']) {
  for (const key of keys) if (!financeProfiles[key]) throw new Error(`Missing financial profile: ${key}`);
  return keys.every(key => financeProfiles[key].kind === 'commercial')
    ? commercialExample(answers, keys) : budgetExample(answers, keys);
}

function calculateBudget(example, profile) {
  const revenue = money(sum(example.receipts));
  const programCost = money(sum(example.spending));
  const operatingCost = money(programCost + profile.admin);
  const net = money(revenue - operatingCost);
  return {
    key: profile.key, name: profile.name, profile, revenue, programCost, operatingCost,
    tax: null, net, fundingGap: money(Math.max(0, -net)),
    coverage: operatingCost > 0 ? revenue / operatingCost * 100 : null,
    scenarios: [.8, 1, 1.2].map(factor => {
      const receipts = money(revenue * factor);
      return { revenue: receipts, net: money(receipts - operatingCost) };
    }),
  };
}

const demandIndex = { lower: 0, plan: 1, higher: 2 };

export function compareFinances(answers, ranking, demand = 'plan', { includePreliminary = false } = {}) {
  const commercial = answers.purpose === 'business';
  const candidates = ranking.filter(row => financeProfiles[row.key]?.kind === (commercial ? 'commercial' : 'budget') &&
    (includePreliminary ? row.excluded.length === 0 : isEligible(row)));
  if (!candidates.length) return {
    kind: 'unavailable', rows: [],
    explanation: ranking.some(row => !row.excluded.length && row.pending.length)
      ? 'Сначала подтвердите обязательные условия. После этого можно сравнить расходы.'
      : 'При этих ответах в расчёт не попадает ни одна подходящая форма.',
  };
  const comparable = answers.purpose === 'propertyGoal' ? candidates.slice(0, 1) : candidates;
  const keys = comparable.map(row => row.key);
  const example = buildExample(answers, keys);
  const rows = example.profiles.map(profile => {
    const baseline = example.kind === 'commercial'
      ? calculate(example.plan, profile)
      : calculateBudget(example, profile);
    const scenario = baseline.scenarios[demandIndex[demand] ?? 1];
    const current = { ...baseline, ...scenario };
    return {
      ...baseline,
      ...scenario,
      margin: current.revenue ? current.net / current.revenue * 100 : null,
      ...(example.kind === 'budget' ? {
        fundingGap: money(Math.max(0, -current.net)),
        coverage: current.operatingCost > 0 ? current.revenue / current.operatingCost * 100 : null,
      } : { firstYear: current.net * 12 - current.startup }),
      key: profile.key,
      name: profile.name,
      profile,
      preliminary: !isEligible(comparable.find(row => row.key === profile.key)),
    };
  });
  return {
    ...example,
    ...(commercial ? { plan: { ...example.plan, units: rows[0].volume } } : {}),
    rows,
    recommendedKey: comparable.find(isEligible)?.key,
  };
}
