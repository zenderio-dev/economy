import { canConsiderCooperative, canConsiderFarm, hasEnoughWorkingMembers } from '../domain/selection.mjs';

function hasSharedFeatures(features = []) {
  return features.includes('property') || features.includes('needs');
}

function selectedActivity(features = []) {
  return features.includes('farming') ? 'farming' : 'general';
}

export function selectPurpose({ profitDistribution, features }) {
  if (profitDistribution === 'yes') return 'business';
  if (profitDistribution && hasSharedFeatures(features)) return 'propertyGoal';
  return profitDistribution === 'no' ? 'social' : null;
}

function hasProjectDetails({ features, owners }) {
  return Boolean(features?.length) && Number(owners) >= 1;
}

function businessDetails(answers) {
  return hasProjectDetails(answers) && selectPurpose(answers) === 'business';
}

function hasFundingAnswer(answers) {
  return businessDetails(answers) && Boolean(answers.funding);
}

function needsBusinessAnswers(answers) {
  const purpose = selectPurpose(answers);
  return purpose === null || purpose === 'business';
}

function votingPreference(membership) {
  if (membership === 'equal') return 'equal';
  if (membership === 'no') return 'noMembers';
  return undefined;
}

const questions = [
  {
    name: 'features',
    label: 'Что из перечисленного относится к вашему проекту?',
    type: 'checkbox',
    exclusiveOption: 'none',
    wide: true,
    options: [
      ['farming', 'Сами выращиваем сельхозпродукцию или разводим животных'],
      ['property', 'Вместе управляем недвижимостью, которой владеют участники'],
      ['needs', 'Объединяем деньги, чтобы закупать товары или услуги для самих участников'],
      ['none', 'Ничего из перечисленного'],
    ],
  },
  {
    name: 'profitDistribution',
    label: 'Смогут ли учредители получать часть прибыли проекта?',
    type: 'radio',
    options: [
      ['yes', 'Да, если решат её распределить'],
      ['no', 'Нет, прибыль пойдёт на работу проекта'],
      ['unknown', 'Пока не решили'],
    ],
  },
  {
    name: 'owners',
    label: 'Сколько будет учредителей?',
    type: 'number',
    min: 1,
    step: 1,
  },
  {
    name: 'funding',
    label: 'Как планируете привлекать инвесторов?',
    wide: true,
    required: needsBusinessAnswers,
    options: [
      ['none', 'Не планируем привлекать инвесторов как совладельцев'],
      ['partners', 'Привлечём инвесторов, способ участия пока не выбрали'],
      ['shares', 'Выпустим акции для определённого круга инвесторов'],
      ['public', 'Открыто предложим акции неограниченному кругу инвесторов'],
      ['unknown', 'Пока не решили, нужны ли инвесторы'],
    ],
  },
  {
    name: 'risk',
    label: 'Готовы ли учредители отвечать личным имуществом по долгам проекта?',
    type: 'radio',
    required: needsBusinessAnswers,
    options: [['yes', 'Да, готовы'], ['no', 'Нужно ограничить риск'], ['unknown', 'Пока не решили']],
  },
  {
    name: 'scale',
    label: 'Какой масштаб проекта планируете на старте?',
    type: 'radio',
    options: [['small', 'Малый'], ['medium', 'Средний'], ['large', 'Крупный']],
  },
  {
    name: 'workingMembers',
    label: 'Сколько учредителей будут лично работать в проекте?',
    type: 'number',
    min: 0,
    max: ({ owners }) => Number(owners),
    step: 1,
    required: false,
    when: answers => hasFundingAnswer(answers) &&
      (canConsiderFarm({ ...answers, activity: selectedActivity(answers.features) }) || canConsiderCooperative(answers)),
  },
  {
    name: 'membership',
    label: 'Нужны ли официальные члены организации с правом голоса?',
    type: 'radio',
    required: false,
    options: [
      ['equal', 'Да, один голос у каждого члена'],
      ['yes', 'Да, порядок голосования пока не определили'],
      ['no', 'Нет, членство не нужно'],
    ],
    when: answers => {
      if (!hasProjectDetails(answers)) return false;
      const purpose = selectPurpose(answers);
      if (purpose === 'business') {
        return hasFundingAnswer(answers) &&
          (hasSharedFeatures(answers.features) || (canConsiderCooperative(answers) && hasEnoughWorkingMembers(answers)));
      }
      return purpose === 'social' || purpose === 'propertyGoal';
    },
  },
];

export const questionSections = [
  { title: 'О проекте', fields: questions.slice(0, 3) },
  { title: 'Инвестиции и ответственность', fields: questions.slice(3, 5) },
  { title: 'Финансовый пример', fields: questions.slice(5, 6) },
  { title: 'Уточнения по проекту', fields: questions.slice(6) },
];

export function toSelectionAnswers({ features, membership, ...answers }, purpose) {
  return {
    ...answers,
    purpose,
    activity: selectedActivity(features),
    sharedFeatures: features.filter(feature => feature === 'property' || feature === 'needs'),
    membership: membership === 'equal' ? 'yes' : membership,
    propertyRights: features.includes('property') ? 'yes' : undefined,
    voting: votingPreference(membership),
  };
}
