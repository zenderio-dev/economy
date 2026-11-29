import { buildExample, calculate } from './economics.mjs';
import { financeProfiles } from './financeProfiles.mjs';

export const businessWeights = [
  ['Деятельность', 25], ['Владельцы и финансирование', 25], ['Участие и управление', 20],
  ['Масштаб', 10], ['Результат учебной сметы', 20],
];
export const organizationWeights = [['Основная задача', 60], ['Членство', 20], ['Источник средств', 10], ['Масштаб', 10]];
const clamp = value => Math.max(0, Math.min(1, value));

function businessFits(answers, key, financial) {
  const farming = answers.activity === 'farming';
  const special = ['farm', 'soloFarm', 'coop'].includes(key);
  const activity = special ? (farming || key === 'coop' ? 1 : 0) : farming ? (key === 'ip' ? .65 : .8) : 1;
  const shares = answers.funding === 'shares' || answers.funding === 'public';
  let ownership = shares ? (['jsc', 'pao'].includes(key) ? 1 : 0)
    : answers.funding === 'partners' ? ({ llc: 1, jsc: .85, farm: .7, coop: .75 }[key] ?? 0)
      : Number(answers.owners) === 1 ? ({ ip: 1, soloFarm: 1, llc: .8, jsc: .5, pao: .4 }[key] ?? .5)
        : ({ farm: 1, coop: 1, llc: 1, jsc: .75, pao: .6 }[key] ?? 0);
  if (answers.funding === 'unknown') ownership = .5;
  const works = Number(answers.workingMembers) === Number(answers.owners) && Boolean(answers.workingMembers);
  const governance = key === 'coop' ? answers.voting === 'equal' ? 1 : .5
    : key === 'farm' ? works ? 1 : .5
      : answers.voting === 'equal' ? ({ llc: .8, jsc: .6, pao: .6 }[key] ?? 1) : 1;
  const sizes = {
    small: { ip: 1, soloFarm: 1, farm: 1, coop: .9, llc: .85, jsc: .5, pao: .3 },
    medium: { ip: .7, soloFarm: .7, farm: .85, coop: 1, llc: 1, jsc: .85, pao: .7 },
    large: { ip: .4, soloFarm: .4, farm: .6, coop: .8, llc: .9, jsc: 1, pao: 1 },
  };
  // A zero margin gives neutral points; +/-25% reaches the +/-20-point bound.
  const margin = financial?.margin ?? 0;
  return [activity, ownership, governance, sizes[answers.scale]?.[key] ?? .5, clamp(.5 + margin / 50)];
}

function organizationFits(answers, key) {
  const institution = key === 'institution';
  const goal = !answers.socialGoal && answers.purpose === 'social' ? .5
    : institution && answers.fundingSource !== 'owner' ? .7 : 1;
  const funding = ['property', 'consumer'].includes(key) ? 1 : !answers.fundingSource ? .5 : institution ? answers.fundingSource === 'owner' ? 1 : .5
    : key === 'ano' ? answers.fundingSource === 'owner' ? .6 : 1
      : .9;
  const sizes = {
    small: { ano: 1, institution: .85, fund: .8, association: .9, publicorg: .9, movement: 1 },
    medium: {}, large: { ano: .9, movement: .8 },
  };
  return [goal, answers.membership === 'yes' || answers.membership === 'no' ? 1 : .5, funding, sizes[answers.scale]?.[key] ?? 1];
}

export function scoreCandidates(answers, candidates) {
  const business = answers.purpose !== 'social' && answers.purpose !== 'propertyGoal';
  const commercialKeys = candidates.filter(row => financeProfiles[row.key]?.kind === 'commercial').map(row => row.key);
  const example = business && commercialKeys.length ? buildExample(answers, commercialKeys) : null;
  const financials = new Map(example?.profiles.map(profile => [profile.key, calculate(example.plan, profile)]) ?? []);
  return candidates.map(row => {
    const financial = financials.get(row.key);
    const isBusiness = business && financeProfiles[row.key]?.kind === 'commercial';
    const weights = isBusiness ? businessWeights : organizationWeights;
    const fits = isBusiness ? businessFits(answers, row.key, financial) : organizationFits(answers, row.key);
    const breakdown = weights.map(([label, weight], index) => ({
      label, weight, fit: fits[index], delta: Math.round(weight * (2 * fits[index] - 1) * 10) / 10,
    }));
    return { ...row, secondary: business && !isBusiness, score: Math.round(breakdown.reduce((total, item) => total + item.delta, 0) * 10) / 10,
      breakdown, financial: financial ? { net: financial.net, margin: financial.margin } : null };
  });
}
