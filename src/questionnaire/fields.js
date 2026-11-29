import { canConsiderCooperative, canConsiderFarm, hasEnoughWorkingMembers, needsCapitalAnswer } from '../domain/selection.mjs';

function hasSharedFeatures(features = []) {
  return features.includes('property') || features.includes('needs');
}

function selectedActivity(features = []) {
  return features.includes('farming') ? 'farming' : 'general';
}

export function selectPurpose({ profitDistribution, features }) {
  if (profitDistribution === 'yes') return 'business';
  if (profitDistribution === 'no' && hasSharedFeatures(features)) return 'propertyGoal';
  return profitDistribution === 'no' ? 'social' : null;
}

function needsBusinessAnswers(answers) {
  const purpose = selectPurpose(answers);
  return !answers.profitDistribution || purpose === 'business';
}

function votingPreference(membership) {
  if (membership === 'equal') return 'equal';
  if (membership === 'no') return 'noMembers';
  return undefined;
}

const confirmationOptions = [['yes', 'Да'], ['no', 'Нет'], ['unknown', 'Пока не знаю']];
const isSocial = answers => selectPurpose(answers) === 'social';
const isPublicAssociation = answers => isSocial(answers) && answers.socialGoal === 'movement';
const needsConsumerDetails = answers => selectPurpose(answers) === 'propertyGoal' &&
  answers.features.includes('needs') && Number(answers.owners) > 1 && ['yes', 'equal'].includes(answers.membership);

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
      ['no', 'Нет, распределение прибыли между учредителями не предусмотрено'],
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
    name: 'scale',
    label: 'Какой масштаб проекта планируете на старте?',
    type: 'radio',
    options: [['small', 'Малый'], ['medium', 'Средний'], ['large', 'Крупный']],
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
        return hasSharedFeatures(answers.features) || (canConsiderCooperative(answers) &&
          (!answers.workingMembers || hasEnoughWorkingMembers(answers)));
      }
      return purpose === 'social' || purpose === 'propertyGoal';
    },
  },
];

const conditionFields = [
  {
    name: 'sharedGoal', label: 'Какая общая задача сейчас основная?',
    options: [['property', 'Содержание общей недвижимости'], ['needs', 'Совместные закупки']],
    required: false,
    when: answers => selectPurpose(answers) === 'propertyGoal' && answers.features.includes('property') && answers.features.includes('needs'),
  },
  {
    name: 'fundingSource', label: 'Откуда поступят основные средства организации?',
    options: [['services', 'Оплата услуг'], ['donations', 'Пожертвования и гранты'], ['fees', 'Членские взносы'], ['owner', 'Средства собственника']],
    required: false, when: answers => isSocial(answers) && answers.socialGoal !== 'ownerServices',
  },
  {
    name: 'capitalAmount',
    label: 'Сколько готовы внести в уставный капитал?',
    help: 'Если сумма пока неизвестна, оставьте поле пустым.',
    type: 'number',
    min: 0,
    step: 1,
    unit: '₽',
    required: false,
    when: answers => selectPurpose(answers) === 'business' && needsCapitalAnswer(answers),
  },
  {
    name: 'publicBoard',
    label: 'Сможете сформировать орган управления ПАО из пяти или более человек?',
    type: 'radio',
    options: confirmationOptions,
    required: false,
    when: answers => selectPurpose(answers) === 'business' && answers.funding === 'public',
  },
  {
    name: 'socialGoal',
    label: 'Какую задачу будет решать организация?',
    options: [
      ['services', 'Сами проводим занятия, программы или оказываем услуги'],
      ['charity', 'Формируем фонд средств для общественно полезных целей'],
      ['interests', 'Представляем общие интересы членов'],
      ['movement', 'Объединяем людей для общественных инициатив'],
      ['ownerServices', 'Один собственник создаёт и финансирует организацию для оказания услуг'],
    ],
    required: false,
    when: isSocial,
  },
  {
    name: 'founderType',
    label: 'Кто учреждает общественное объединение?',
    options: [['citizens', 'Только граждане'], ['legal', 'Только организации'], ['mixed', 'Граждане и организации']],
    required: false,
    when: isPublicAssociation,
  },
  {
    name: 'publicFoundersFit',
    label: 'Среди учредителей есть минимум три гражданина, а все организации — общественные объединения?',
    type: 'radio',
    options: confirmationOptions,
    required: false,
    when: answers => isPublicAssociation(answers) && answers.founderType === 'mixed' && Number(answers.owners) >= 4,
  },
  {
    name: 'consumerType',
    label: 'Какой вид кооператива рассматриваете?',
    options: [['society', 'Потребительское общество для совместных закупок'], ['other', 'Другой вид кооператива'], ['unknown', 'Пока не решили']],
    required: false,
    when: needsConsumerDetails,
  },
  ...[
    ['consumerIndividuals', 'Сколько учредителей — граждане от 16 лет?'],
    ['consumerOrganizations', 'Сколько учредителей — юридические лица?'],
  ].map(([name, label]) => ({
    name, label, type: 'number', min: 0, max: ({ owners }) => Number(owners), step: 1, required: false,
    when: answers => needsConsumerDetails(answers) && answers.consumerType === 'society',
  })),
];

export const questionSections = [
  { title: 'О проекте', fields: questions.slice(0, 4) },
  { title: 'Инвестиции и ответственность', fields: questions.slice(4, 6) },
  { title: 'Уточнения по проекту', fields: [...questions.slice(6), ...conditionFields] },
];

export function toSelectionAnswers({ features, membership, socialGoal, ...answers }, purpose) {
  const privateInstitution = socialGoal === 'ownerServices';
  return {
    ...answers,
    purpose,
    activity: selectedActivity(features),
    socialGoal: privateInstitution ? 'services' : socialGoal,
    fundingSource: privateInstitution ? 'owner' : answers.fundingSource,
    sharedFeatures: features.filter(feature => (feature === 'property' || feature === 'needs') &&
      (purpose !== 'propertyGoal' || !answers.sharedGoal || feature === answers.sharedGoal)),
    membership: membership === 'equal' ? 'yes' : membership,
    propertyRights: features.includes('property') ? 'yes' : undefined,
    voting: votingPreference(membership),
  };
}
