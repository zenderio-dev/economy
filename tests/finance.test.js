import { test, expect } from 'vitest';
import { rank, isEligible } from '../src/domain/selection.mjs';
import { buildExample, calculate, compareFinances } from '../src/domain/economics.mjs';

const base = {
  purpose: 'business', owners: '5', risk: 'yes', workingMembers: '5', voting: 'equal', activity: 'production',
  scale: 'small', control: '0', admin: '0', capitalAmount: '10000',
  funding: 'none',
};
const example = changes => {
  const answers = { ...base, ...changes };
  const ranking = rank(answers);
  return { ...compareFinances(answers, ranking), ranking };
};

test('рекомендуемая форма присутствует первой во всех основных финансовых ветках', () => {
  const cases = [
    [{ purpose: 'business', owners: '1', activity: 'trade' }, 'ip'],
    [{ purpose: 'business', risk: 'no' }, 'llc'],
    [{ purpose: 'business', funding: 'shares' }, 'jsc'],
    [{ purpose: 'business', funding: 'public', capitalAmount: '100000', publicBoard: 'yes' }, 'pao'],
    [{ purpose: 'business', activity: 'farming' }, 'farm'],
    [{ purpose: 'business' }, 'coop'],
    [{ purpose: 'social', socialGoal: 'services', membership: 'no', fundingSource: 'services' }, 'ano'],
    [{ purpose: 'social', socialGoal: 'services', membership: 'no', fundingSource: 'owner', owners: '1' }, 'institution'],
    [{ purpose: 'social', socialGoal: 'charity', membership: 'no', fundingSource: 'donations' }, 'fund'],
    [{ purpose: 'social', socialGoal: 'interests', membership: 'yes', fundingSource: 'fees' }, 'association'],
    [{ purpose: 'social', socialGoal: 'movement', membership: 'yes', fundingSource: 'fees', founderType: 'citizens' }, 'publicorg'],
    [{ purpose: 'social', socialGoal: 'movement', membership: 'no', fundingSource: 'donations', founderType: 'citizens' }, 'movement'],
    [{ purpose: 'propertyGoal', sharedGoal: 'property', membership: 'yes', propertyRights: 'yes' }, 'property'],
    [{ purpose: 'propertyGoal', sharedGoal: 'needs', membership: 'yes', consumerType: 'society', consumerIndividuals: '5', consumerOrganizations: '0' }, 'consumer'],
  ];
  for (const [answers, key] of cases) {
    const model = example(answers);
    expect(model.ranking[0].key, key).toBe(key);
    expect(model.rows[0].key, key).toBe(key);
    expect(model.rows.map(row => row.key)).toEqual(model.ranking.filter(isEligible).map(row => row.key));
    expect(model.rows.every(row => Number.isFinite(row.net))).toBe(true);
  }
});

test('КФХ использует один сельхозплан с альтернативами, без случайной подстановки мастерской', () => {
  const farm = example({ purpose: 'business', activity: 'farming' });
  expect(farm.activity).toBe('производство сельхозпродукции');
  expect(farm.rows.map(row => row.name)).toEqual(['КФХ', 'Производственный кооператив', 'ООО', 'Непубличное АО']);
  expect(farm.rows.map(row => row.revenue)).toEqual([120000, 120000, 120000, 120000]);
  expect(farm.rows[0].net).toBe(13800); // 120000 - 50000 - 35000 - 8750 labour - 1750 reserve - 3500 admin - 7200
  const resale = example({ purpose: 'business', activity: 'trade' });
  expect(resale.activity).toBe('магазин товаров');
  expect(resale.rows.some(row => row.key === 'farm')).toBe(false);
});

test('смета НКО сохраняет источник средств и не подменяет неизвестный налог нулевой ставкой', () => {
  const model = example({ purpose: 'social', socialGoal: 'charity', membership: 'no', fundingSource: 'donations' });
  expect(model.kind).toBe('budget');
  expect(model.receipts).toEqual([{ label: 'Пожертвования и гранты', amount: 120000 }]);
  const row = model.rows[0];
  expect(row.programCost).toBe(93000);
  expect(row.net).toBe(20000);
  expect(row.tax).toBeNull();
  expect(row.scenarios.map(item => item.net)).toEqual([-4000, 20000, 44000]);
  expect(example({ purpose: 'social', socialGoal: 'charity', membership: 'no', fundingSource: 'fees' }).rows).toEqual([]);
});

test('ТСН и закупочный кооператив получают разные сметы, зависящие от участников', () => {
  const property = example({ purpose: 'propertyGoal', owners: '2', sharedGoal: 'property', membership: 'yes', propertyRights: 'yes' });
  expect(property.rows[0].revenue).toBe(12000);
  expect(property.rows[0].net).toBe(1000);
  const consumer = example({ purpose: 'propertyGoal', sharedGoal: 'needs', membership: 'yes', consumerType: 'society', consumerIndividuals: '5', consumerOrganizations: '0' });
  expect(consumer.activity).toBe('совместная закупка для участников');
  expect(consumer.rows[0].revenue).toBe(12500);
  expect(consumer.rows[0].net).toBe(0);
});

test('размер, управление и вид деятельности меняют сопоставимую смету', () => {
  const small = example({ purpose: 'business' });
  const large = example({ purpose: 'business', scale: 'large' });
  const director = example({ purpose: 'business', control: '1' });
  expect(large.plan.units).toBe(small.plan.units * 12);
  expect(large.plan.fixed).toBe(small.plan.fixed * 8);
  expect(director.rows.find(row => row.key === 'coop').profile.admin).toBe(31000);
  expect(example({ purpose: 'business', activity: 'service' }).activity).toBe('студия услуг');
});

test('при отсутствии допустимой формы нет таблицы альтернатив и есть объяснение', () => {
  const pending = example({ funding: 'public', capitalAmount: '100000', publicBoard: 'unknown' });
  expect(pending.rows).toEqual([]);
  expect(pending.explanation).toMatch(/подтвердите/);
  const blocked = example({ funding: 'public', capitalAmount: '100000', publicBoard: 'no' });
  expect(blocked.rows).toEqual([]);
  expect(blocked.explanation).toMatch(/ни одна/);
});

test('безубыточность проверена с обеих сторон порога; невыполнимый вклад не даёт фиктивного порога', () => {
  const { plan, profiles } = buildExample(base);
  const llc = profiles.find(row => row.key === 'llc');
  const result = calculate(plan, llc);
  expect(result.breakEven).toBe(74);
  expect(calculate({ ...plan, units: 73 }, llc).net).toBe(-720);
  expect(calculate({ ...plan, units: 74 }, llc).net).toBe(140);
  expect(calculate({ ...plan, variable: plan.price }, llc).breakEven).toBeNull();
  expect(calculate({ ...plan, units: 0 }, llc).margin).toBeNull();
});

test('масштаб меняет расчёт, рекомендация имеет максимальный балл среди допустимых форм', () => {
  for (const [activity, key] of [['farming', 'farm'], ['production', 'coop']]) {
    const simple = example({ activity });
    const complex = example({ activity, scale: 'large', control: '2' });
    expect(simple.ranking[0].key).toBe(key);
    expect(complex.ranking[0].score).toBe(Math.max(...complex.ranking.filter(isEligible).map(row => row.score)));
    expect(complex.rows[0].profile.admin).toBeGreaterThan(simple.rows[0].profile.admin);
  }
});

test('согласует допустимые формы и финансы на 1080 комбинациях коммерческих ответов', () => {
  let checked = 0;
  for (const activity of ['service', 'trade', 'production', 'special', 'farming'])
      for (const scale of ['small', 'large'])
        for (const control of ['0', '1', '2'])
          for (const risk of ['yes', 'no'])
            for (const owners of ['1', '5', '51'])
              for (const funding of ['none', 'shares', 'public'])
                  for (const capitalAmount of ['0', '100000']) {
                  const model = example({ activity, scale, control, risk, owners, funding, publicBoard: 'yes', capitalAmount });
                  const allowed = model.ranking.filter(isEligible).map(row => row.key);
                  expect(model.rows.map(row => row.key)).toEqual(allowed);
                  for (const row of model.rows) {
                    expect(row.net).toBeCloseTo(row.revenue - row.operatingCost - row.tax, 6);
                    expect(Number.isFinite(row.net)).toBe(true);
                  }
                  checked += 1;
                }
  expect(checked).toBe(1080);
});
