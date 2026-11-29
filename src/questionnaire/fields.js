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

function commercialFields(answers) {
  const purpose = selectPurpose(answers);
  return purpose === null || purpose === 'business';
}

export const questions = [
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
    name: 'scale',
    label: 'Какой масштаб проекта планируете на старте?',
    type: 'radio',
    options: [['small', 'Малый'], ['medium', 'Средний'], ['large', 'Крупный']],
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
    when: commercialFields,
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
    when: commercialFields,
    options: [['yes', 'Да, готовы'], ['no', 'Нужно ограничить риск'], ['unknown', 'Пока не решили']],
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
    name: 'workingMembers',
    label: 'Сколько учредителей будут лично работать в проекте?',
    type: 'number',
    min: 0,
    max: ({ owners }) => Number(owners),
    step: 1,
    required: false,
    when: answers => selectPurpose(answers) === 'business' &&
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
      const purpose = selectPurpose(answers);
      if (purpose === 'business') {
        return hasSharedFeatures(answers.features) || (canConsiderCooperative(answers) && hasEnoughWorkingMembers(answers));
      }
      return purpose === 'social' || purpose === 'propertyGoal';
    },
  },
];

const numberedQuestions = questions.map((field, index) => ({ ...field, number: index + 1 }));

export const questionSections = [
  { title: 'Проект и учредители', fields: numberedQuestions.slice(0, 3) },
  { title: 'Деньги и ответственность', fields: numberedQuestions.slice(3, 6) },
  { title: 'Участие в проекте', fields: numberedQuestions.slice(6) },
];

export function toSelectionAnswers({ features, membership, ...answers }, purpose) {
  return {
    ...answers,
    purpose,
    activity: selectedActivity(features),
    sharedFeatures: features.filter(feature => feature === 'property' || feature === 'needs'),
    membership: membership === 'equal' ? 'yes' : membership,
    propertyRights: features.includes('property') ? 'yes' : undefined,
    voting: membership === 'equal' ? 'equal' : membership === 'no' ? 'noMembers' : undefined,
  };
}
