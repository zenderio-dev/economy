import { candidate, isUnconfirmed } from './candidate.mjs';
import { nonprofitCandidates, sharedCandidates } from './organizationCandidates.mjs';
import { scoreCandidates } from './scoring.mjs';

export { forms } from './forms.mjs';
export { isEligible } from './candidate.mjs';

const capitalFormatter = new Intl.NumberFormat('ru-RU');
const clarifyFunding = 'Уточните, нужны ли инвесторам права совладельцев или акции.';

function requiresShares({ funding }) {
  return funding === 'shares' || funding === 'public';
}

function needsCoOwners({ owners, funding }) {
  return Number(owners) > 1 || funding === 'partners';
}

export function companyCapitalMinimum(funding) {
  return funding === 'public' ? 100_000 : 10_000;
}

export function needsCapitalAnswer(answers) {
  return needsCoOwners(answers) || requiresShares(answers) || ['no', 'unknown'].includes(answers.risk);
}

function capitalRules(capitalAmount, minimum, name) {
  const known = typeof capitalAmount === 'string' && capitalAmount.trim() !== '' && Number.isFinite(Number(capitalAmount));
  const formatted = capitalFormatter.format(minimum);
  return {
    met: known && Number(capitalAmount) >= minimum,
    blocked: [known && Number(capitalAmount) < minimum, `На уставный капитал ${name} нужно от ${formatted} ₽.`],
    pending: [!known, `Уточните, доступно ли на уставный капитал ${name} хотя бы ${formatted} ₽.`],
  };
}

function businessCandidates(answers) {
  const { funding, risk, capitalAmount, publicBoard } = answers;
  const coOwners = needsCoOwners(answers);
  const shares = requiresShares(answers);
  const publicOffering = funding === 'public';
  const llcCapital = capitalRules(capitalAmount, companyCapitalMinimum('partners'), 'ООО');
  const stockName = publicOffering ? 'ПАО' : 'непубличного АО';
  const stockCapital = capitalRules(capitalAmount, companyCapitalMinimum(funding), stockName);
  const unknownFunding = [funding === 'unknown', clarifyFunding];

  return [
    candidate('ip', [
      [!coOwners && funding === 'none', 'Проектом будет владеть один человек, доли и акции инвесторам не нужны.'],
      [risk === 'yes', 'Личная имущественная ответственность для вас допустима.'],
    ], [
      [coOwners, 'Нужно юридически оформить совладение.'],
      [shares, 'Нужны акции.'],
      [risk === 'no', 'Вы хотите ограничить личный имущественный риск.'],
    ], [
      unknownFunding,
      [isUnconfirmed(risk), 'Уточните, подходит ли вам личная имущественная ответственность.'],
    ]),
    candidate('llc', [
      [coOwners && !shares, 'Участие владельцев можно оформить через доли.'],
      [risk === 'no', 'Вам важно ограничить личный имущественный риск.'],
      [llcCapital.met, 'Указанного бюджета достаточно для минимального уставного капитала ООО.'],
      [funding === 'partners', 'Если инвесторам достаточно долей, подойдёт ООО.'],
    ], [
      [Number(answers.owners) > 50, 'Лимит ООО — 50 участников.'],
      [shares, 'ООО не выпускает акции. Если инвесторам нужны акции, рассматривается АО.'],
      llcCapital.blocked,
    ], [unknownFunding, llcCapital.pending]),
    candidate(publicOffering ? 'pao' : 'jsc', [
      [shares, publicOffering ? 'Вам нужно публичное размещение акций.' : 'Участие инвесторов нужно оформить акциями.'],
      [Number(answers.owners) > 50, 'Число владельцев превышает предел для ООО.'],
      [funding === 'partners', 'Если участие нужно будет оформить акциями, рассмотрите непубличное АО.'],
      [stockCapital.met, `Указанного бюджета достаточно для минимального уставного капитала ${stockName}.`],
    ], [
      stockCapital.blocked,
      [publicOffering && publicBoard === 'no', 'Для ПАО нужен коллегиальный орган управления из пяти и более человек.'],
    ], [
      unknownFunding,
      stockCapital.pending,
      [publicOffering && isUnconfirmed(publicBoard), 'Уточните, сможете ли сформировать коллегиальный орган управления ПАО из пяти и более человек.'],
    ]),
  ];
}

export function canConsiderFarm(answers) {
  return answers.activity === 'farming' && Number(answers.owners) > 1 && !requiresShares(answers);
}

export function canConsiderCooperative(answers) {
  return Number(answers.owners) >= 5 && !requiresShares(answers);
}

function soloFarmCandidate({ funding, risk }) {
  return candidate('soloFarm', [
    [true, 'Вы планируете самостоятельно вести сельское хозяйство.'],
    [risk === 'yes', 'Личная имущественная ответственность для вас допустима.'],
  ], [
    [funding === 'partners', 'Одиночное хозяйство не оформляет совместное владение с инвестором.'],
    [requiresShares({ funding }), 'КФХ не выпускает акции.'],
    [risk === 'no', 'Для этого способа ведения хозяйства сохраняется личная имущественная ответственность.'],
  ], [
    [funding === 'unknown', clarifyFunding],
    [isUnconfirmed(risk), 'Уточните, подходит ли вам личная имущественная ответственность.'],
  ]);
}

function farmCandidate(answers) {
  const { risk, funding } = answers;
  const workKnown = hasWorkingMemberCount(answers);
  const everyoneWorks = allFoundersWork(answers);
  const possible = canConsiderFarm(answers);
  return candidate('farm', [
    [true, 'Основная деятельность проекта — сельское хозяйство.'],
    [everyoneWorks, 'Члены хозяйства будут лично участвовать в его деятельности.'],
  ], [
    [Number(answers.owners) <= 1, 'Для КФХ как юридического лица требуется совместное хозяйство.'],
    [workKnown && !everyoneWorks, 'Для КФХ требуется личное участие членов.'],
    [risk === 'no', 'Для членов КФХ предусмотрена субсидиарная ответственность.'],
    [requiresShares(answers), 'КФХ не выпускает акции.'],
  ], [
    [possible && !workKnown, 'Укажите, сколько учредителей будут лично участвовать в хозяйстве.'],
    [everyoneWorks && isUnconfirmed(risk), 'Уточните готовность принять субсидиарную ответственность.'],
    [funding === 'unknown', clarifyFunding],
  ]);
}

function hasWorkingMemberCount({ workingMembers }) {
  return typeof workingMembers === 'string' && workingMembers.trim() !== '';
}

function allFoundersWork(answers) {
  return hasWorkingMemberCount(answers) && Number(answers.workingMembers) === Number(answers.owners);
}

export function hasEnoughWorkingMembers(answers) {
  const members = Number(answers.owners);
  const workers = Number(answers.workingMembers);
  return hasWorkingMemberCount(answers) && workers <= members && (members - workers) * 4 <= workers;
}

function cooperativeCandidate(answers) {
  const { voting, risk, funding } = answers;
  const members = Number(answers.owners);
  const workers = Number(answers.workingMembers);
  const countKnown = hasWorkingMemberCount(answers);
  const workFits = hasEnoughWorkingMembers(answers);
  const possible = canConsiderCooperative(answers);
  return candidate('coop', [
    [workFits, 'Указанное число лично работающих членов соответствует проверяемой норме.'],
    [voting === 'equal', 'Вам подходит один голос на каждого члена.'],
  ], [
    [countKnown && workers > members, 'Число работающих членов превышает общее число членов.'],
    [countKnown && workers <= members && !workFits, 'Число неработающих лично членов превышает 25% числа лично работающих членов.'],
    [voting === 'noMembers', 'Производственный кооператив предполагает членство.'],
    [voting === 'capital', 'В производственном кооперативе у каждого члена один голос независимо от размера пая.'],
    [risk === 'no', 'Члены кооператива несут субсидиарную ответственность в установленных пределах.'],
    [requiresShares(answers), 'Производственный кооператив не выпускает акции.'],
  ], [
    [possible && !countKnown, 'Уточните число лично работающих членов кооператива.'],
    [possible && workFits && voting !== 'equal' && voting !== 'capital' && voting !== 'noMembers', 'Уточните, подходит ли правило «один член — один голос».'],
    [workFits && voting !== 'capital' && voting !== 'noMembers' && isUnconfirmed(risk), 'Уточните готовность принять субсидиарную ответственность.'],
    [funding === 'unknown', clarifyFunding],
  ]);
}

function candidatesFor(answers) {
  switch (answers.purpose) {
    case 'social': return nonprofitCandidates(answers);
    case 'propertyGoal': return sharedCandidates(answers);
    default: {
      const rows = [];
      if (answers.activity === 'farming') {
        rows.push(Number(answers.owners) === 1 ? soloFarmCandidate(answers) : farmCandidate(answers));
      }
      if (Number(answers.owners) >= 5) rows.push(cooperativeCandidate(answers));
      const shared = answers.sharedFeatures?.length
        ? sharedCandidates(answers).filter(row =>
          answers.sharedFeatures.includes(row.key === 'consumer' ? 'needs' : 'property'))
        : [];
      for (const row of shared) {
        row.pending.push('Уточните, относится ли эта общая задача к отдельному проекту участников.');
      }
      return [...rows, ...businessCandidates(answers), ...shared];
    }
  }
}

function sortStatus(row) {
  if (row.excluded.length) return 2;
  return Number(row.pending.length > 0);
}

export function decisionFor(ranking) {
  const [first] = ranking;
  if (!first) return { best: null, needsClarification: false };
  return {
    best: sortStatus(first) === 0 ? first : null,
    needsClarification: sortStatus(first) === 1,
  };
}

export function rank(answers) {
  return scoreCandidates(answers, candidatesFor(answers)).sort((left, right) =>
    sortStatus(left) - sortStatus(right) || Number(left.secondary) - Number(right.secondary) || right.score - left.score || left.key.localeCompare(right.key));
}
