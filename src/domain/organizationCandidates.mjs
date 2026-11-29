import { candidate, isUnconfirmed } from './candidate.mjs';

const nonprofitRules = {
  ano: {
    goal: 'services',
    purpose: 'АНО может оказывать некоммерческие услуги.',
    membership: 'no',
    membershipConflict: 'АНО не имеет членства.',
  },
  fund: {
    goal: 'charity',
    purpose: 'Имущество фонда используется для общественно полезной цели.',
    membership: 'no',
    membershipConflict: 'Фонд не имеет членства.',
  },
  association: {
    goal: 'interests',
    purpose: 'Ассоциация помогает участникам представлять общие интересы.',
    membership: 'yes',
    membershipConflict: 'Ассоциация основана на членстве.',
  },
  publicorg: {
    goal: 'movement',
    purpose: 'Общественная организация подходит для деятельности с постоянным членством.',
    membership: 'yes',
    membershipConflict: 'Общественная организация основана на членстве.',
  },
  movement: {
    goal: 'movement',
    purpose: 'Общественное движение позволяет объединиться без постоянного членства.',
    membership: 'no',
    membershipConflict: 'Общественное движение не имеет членства.',
  },
  institution: {
    goal: 'services',
    purpose: 'Учреждение может оказывать некоммерческие услуги.',
    membership: 'no',
    membershipConflict: 'Учреждение не имеет членства.',
  },
};

const nonprofitKeys = Object.keys(nonprofitRules);

export function nonprofitCandidates(answers) {
  const founders = Number(answers.owners);
  const hasMixedFounders = answers.founderType === 'mixed';
  const maximumIndividualFounders = answers.founderType === 'legal' ? 0 : founders - Number(hasMixedFounders);
  const ownerFundedServices = answers.socialGoal === 'services' && answers.membership === 'no' &&
    founders === 1 && answers.fundingSource === 'owner';
  const keys = ownerFundedServices
    ? ['institution', ...nonprofitKeys.filter(key => key !== 'institution')]
    : nonprofitKeys;

  return keys.map(key => {
    const rule = nonprofitRules[key];
    const matchesGoal = answers.socialGoal === rule.goal;
    const isPublicAssociation = key === 'publicorg' || key === 'movement';
    const needsMixedFounderCheck = matchesGoal && isPublicAssociation && hasMixedFounders && maximumIndividualFounders >= 3;
    const mixedFoundersRequirement =
      'Среди учредителей нужны как минимум три гражданина. Организации-учредители должны быть общественными объединениями.';

    return candidate(key, [
      [matchesGoal, rule.purpose],
      [key === 'institution' && ownerFundedServices, 'Единственный собственник будет финансировать работу.'],
    ], [
      [Boolean(answers.socialGoal) && !matchesGoal, 'Назначение формы не соответствует основной задаче.'],
      [!isUnconfirmed(answers.membership) && answers.membership !== rule.membership, rule.membershipConflict],
      [answers.fundingSource === 'fees' && answers.membership === 'no', 'Членские взносы предполагают членство. Уточните источник средств.'],
      [key === 'institution' && founders !== 1, 'Учреждение создаёт один собственник.'],
      [key === 'association' && founders < 2, 'Для ассоциации нужно не менее двух учредителей.'],
      [matchesGoal && isPublicAssociation && maximumIndividualFounders < 3,
        'Для общественного объединения нужны как минимум три учредителя-физлица.'],
      [needsMixedFounderCheck && answers.publicFoundersFit === 'no', mixedFoundersRequirement],
      [answers.distribution === 'yes', 'Вы указали, что хотите распределять прибыль между учредителями. Рассмотрите коммерческий проект.'],
    ], [
      [!answers.socialGoal, 'Уточните основную задачу организации.'],
      [isUnconfirmed(answers.membership), 'Уточните, нужно ли членство с правом голоса.'],
      [matchesGoal && isPublicAssociation && !answers.founderType && founders >= 3, mixedFoundersRequirement],
      [needsMixedFounderCheck && isUnconfirmed(answers.publicFoundersFit), mixedFoundersRequirement],
    ]);
  });
}

export function sharedCandidates({ sharedGoal, sharedFeatures = [], membership, propertyRights, owners, consumerType, consumerIndividuals, consumerOrganizations }) {
  const hasMembers = membership === 'yes';
  const managesProperty = sharedGoal === 'property' || sharedFeatures.includes('property');
  const sharesResources = sharedGoal === 'needs' || sharedFeatures.includes('needs');
  const multipleOwners = Number(owners) > 1;
  const society = consumerType === 'society';
  const hasCounts = Boolean(consumerIndividuals?.trim() && consumerOrganizations?.trim());
  const individuals = Number(consumerIndividuals);
  const organizations = Number(consumerOrganizations);
  const countsMatch = hasCounts && individuals + organizations === Number(owners);
  const compositionFits = countsMatch && (individuals >= 5 || organizations >= 3);
  const canConsiderConsumer = sharesResources && hasMembers && multipleOwners;
  return [
    candidate('property', [
      [managesProperty, 'Участники хотят вместе управлять недвижимостью.'],
      [managesProperty && propertyRights === 'yes', 'Участники владеют этой недвижимостью.'],
    ], [
      [membership === 'no', 'ТСН основано на членстве.'],
      [!managesProperty, 'Для ТСН нужна цель совместного управления недвижимостью.'],
      [!multipleOwners, 'Для товарищества нужны несколько собственников недвижимости.'],
      [managesProperty && propertyRights === 'no', 'Для этой формы участники должны владеть недвижимостью.'],
    ], [
      [sharedFeatures.includes('property') && sharedFeatures.includes('needs') && !sharedGoal, 'Уточните основную общую задачу: недвижимость или закупки.'],
      [managesProperty && isUnconfirmed(membership), 'Уточните, нужно ли участникам членство с правом голоса.'],
      [managesProperty && hasMembers && multipleOwners && isUnconfirmed(propertyRights),
        'Подтвердите права участников на недвижимость.'],
    ]),
    candidate('consumer', [
      [sharesResources, 'Участники объединяются для общих закупок или других потребностей.'],
      [sharesResources && society && compositionFits, 'Указанный состав соответствует минимуму для потребительского общества.'],
    ], [
      [membership === 'no', 'Кооператив основан на членстве.'],
      [!sharesResources, 'Для управления недвижимостью сначала рассмотрите ТСН или специальный вид жилищного кооператива.'],
      [!multipleOwners, 'Кооператив объединяет нескольких участников.'],
      [canConsiderConsumer && society && countsMatch && !compositionFits,
        'Для потребительского общества нужны не менее пяти граждан от 16 лет и (или) трёх юридических лиц.'],
    ], [
      [sharedFeatures.includes('property') && sharedFeatures.includes('needs') && !sharedGoal, 'Уточните основную общую задачу: недвижимость или закупки.'],
      [sharesResources && isUnconfirmed(membership), 'Уточните, нужно ли участникам членство с правом голоса.'],
      [canConsiderConsumer && !society, 'Уточните вид кооператива: для разных видов действуют свои требования к учредителям.'],
      [canConsiderConsumer && society && !hasCounts, 'Уточните, сколько среди учредителей граждан от 16 лет и сколько юридических лиц.'],
      [canConsiderConsumer && society && hasCounts && !countsMatch,
        'Сверьте состав: граждане от 16 лет и юридические лица должны составлять указанное число учредителей.'],
    ]),
  ];
}
