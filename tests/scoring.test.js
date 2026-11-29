import { test, expect } from 'vitest';
import { rank, isEligible, decisionFor } from '../src/domain/selection.mjs';
import { businessWeights, organizationWeights } from '../src/domain/scoring.mjs';
import { compareFinances } from '../src/domain/economics.mjs';
import { selectPurpose, toSelectionAnswers } from '../src/questionnaire/fields.js';

const base = { purpose: 'business', owners: '2', activity: 'farming', workingMembers: '2', risk: 'yes', funding: 'none', capitalAmount: '10000', scale: 'small' };

test('рейтинг воспроизводим, объясняется вкладами и учитывает денежную оценку', () => {
  expect(businessWeights.reduce((sum, [, weight]) => sum + weight, 0)).toBe(100);
  expect(organizationWeights.reduce((sum, [, weight]) => sum + weight, 0)).toBe(100);
  const rows = rank(base);
  expect(rows).toEqual(rank(base));
  const farm = rows.find(row => row.key === 'farm');
  expect(farm.financial.net).toBe(13800);
  expect(farm.score).toBe(89.2); // 80 points for fit, plus 9.2 for an 11.5% model margin
  for (const row of rows) {
    expect(row.score).toBeCloseTo(row.breakdown.reduce((sum, part) => sum + part.delta, 0), 1);
    expect(row.score).toBeGreaterThanOrEqual(-100);
    expect(row.score).toBeLessThanOrEqual(100);
  }
  expect(rows[0].score).toBe(Math.max(...rows.filter(isEligible).map(row => row.score)));
});

test('баллы не отменяют акции, капитал, личное участие и неизвестные обязательные условия', () => {
  for (const changes of [
    { funding: 'shares' }, { funding: 'public', capitalAmount: '100000', publicBoard: 'no' },
    { capitalAmount: '0', risk: 'no' }, { funding: 'unknown' }, { workingMembers: '0', risk: 'no', capitalAmount: '' },
  ]) {
    const rows = rank({ ...base, ...changes });
    const { best } = decisionFor(rows);
    if (best) expect(isEligible(best)).toBe(true);
    for (const row of compareFinances({ ...base, ...changes }, rows).rows) {
      expect(isEligible(rows.find(candidate => candidate.key === row.key))).toBe(true);
    }
  }
  expect(decisionFor([])).toEqual({ best: null, needsClarification: false });
});

test('неопределённое распределение прибыли не превращается в подтверждение ТСН', () => {
  for (const features of [['property'], ['needs'], ['farming'], ['none']]) {
    expect(selectPurpose({ profitDistribution: 'unknown', features })).toBeNull();
  }
});

test('основная общая задача разделяет закупки и недвижимость', () => {
  const raw = { features: ['property', 'needs'], sharedGoal: 'property', membership: 'equal', owners: '2', profitDistribution: 'no', scale: 'small' };
  const answers = toSelectionAnswers(raw, selectPurpose(raw));
  expect(answers.sharedFeatures).toEqual(['property']);
  expect(rank(answers).find(isEligible)?.key).toBe('property');
  const undecided = { ...answers, sharedGoal: undefined, sharedFeatures: ['property', 'needs'] };
  expect(rank(undecided).every(row => !isEligible(row))).toBe(true);
});

test('сопоставимая смета включает одинаковые труд и резерв для всех коммерческих форм', () => {
  const financial = compareFinances(base, rank(base));
  expect(financial.plan.labor).toBe(8750);
  expect(financial.plan.payrollReserve).toBe(1750);
  const farm = financial.rows.find(row => row.key === 'farm');
  const llc = financial.rows.find(row => row.key === 'llc');
  expect(farm.net - llc.net).toBe(1500); // only the known model difference in administration
  expect(financial.rows.every(row => row.profile.contributions === 0)).toBe(true);
});

test('масштаб меняет бюджет НКО и ТСН, а текущие показатели соответствуют сценарию', () => {
  const fund = { purpose: 'social', owners: '2', socialGoal: 'charity', membership: 'no', fundingSource: 'donations', scale: 'small' };
  const small = compareFinances(fund, rank(fund));
  const largeAnswers = { ...fund, scale: 'large' };
  const large = compareFinances(largeAnswers, rank(largeAnswers));
  expect(large.rows[0].revenue).toBeGreaterThan(small.rows[0].revenue);
  const lower = compareFinances(fund, rank(fund), 'lower').rows[0];
  expect(lower.net).toBe(-4000);
  expect(lower.fundingGap).toBe(4000);
  expect(lower.coverage).toBe(96);
  const property = { purpose: 'propertyGoal', owners: '2', sharedGoal: 'property', membership: 'yes', propertyRights: 'yes', scale: 'small' };
  const bigger = { ...property, scale: 'large' };
  expect(compareFinances(bigger, rank(bigger)).rows[0].revenue).toBe(96000);
  expect(compareFinances(property, rank(property)).rows[0].revenue).toBe(12000);
  const trade = { ...base, activity: 'trade', owners: '1', workingMembers: undefined };
  const current = compareFinances(trade, rank(trade), 'lower').rows[0];
  expect(current.margin).toBeCloseTo(current.net / current.revenue * 100);
});
