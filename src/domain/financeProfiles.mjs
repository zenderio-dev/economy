// Monthly teaching assumptions, not market quotes, statutory fees or tax rates.
export const financeProfiles = {
  ip: { name: 'ИП', admin: 1500, contributions: 0, kind: 'commercial', note: 'Простой учёт предпринимателя. Труд и социальный резерв включены в общую одинаковую смету; личные обязательства рассчитываются отдельно.' },
  llc: { name: 'ООО', admin: 5000, kind: 'commercial', note: 'Учёт и оформление решений участников. Выплаты участникам и налоги на них считаются отдельно.' },
  jsc: { name: 'Непубличное АО', admin: 15000, kind: 'commercial', note: 'В сумму условно включены корпоративные процедуры и учёт прав на акции.' },
  pao: { name: 'ПАО', admin: 22000, kind: 'commercial', note: 'Дополнительная условная смета на публичный статус, раскрытие информации и корпоративные процедуры.' },
  soloFarm: { name: 'КФХ без юрлица', admin: 1500, contributions: 0, kind: 'commercial', note: 'Для одиночного хозяйства приняты те же условные расходы на учёт и резерв на взносы, что и для ИП.' },
  farm: { name: 'КФХ', admin: 3500, contributions: 0, kind: 'commercial', note: 'Учёт совместного хозяйства. Труд и социальный резерв включены в общую смету; сезонность и обязательства каждого члена проверяются отдельно.' },
  coop: { name: 'Производственный кооператив', admin: 6000, kind: 'commercial', note: 'Учёт паёв, решений членов и трудового участия. Общая оплата труда и резерв уже учтены одинаково с компаниями; выплаты конкретным членам зависят от договорённостей.' },
  ano: { name: 'АНО', admin: 5000, kind: 'budget', note: 'Услуги и целевые программы без распределения остатка между учредителями.' },
  fund: { name: 'Общественно полезный фонд', admin: 7000, kind: 'budget', note: 'Смета программы и сопровождение целевых средств. Остаток сохраняется для уставных задач.' },
  institution: { name: 'Учреждение', admin: 6500, kind: 'budget', note: 'Смета услуг и содержания. Подтип учреждения и условия финансирования проверяются отдельно.' },
  association: { name: 'Ассоциация / союз', admin: 4500, kind: 'budget', note: 'Обеспечение общих задач членов; поступления не превращаются в прибыль для учредителей.' },
  publicorg: { name: 'Общественная организация', admin: 4000, kind: 'budget', note: 'Членские и общественные программы. Вознаграждение работников допустимо планировать как расход.' },
  movement: { name: 'Общественное движение', admin: 3500, kind: 'budget', note: 'Общественные мероприятия без постоянного членства и распределения прибыли.' },
  property: { name: 'ТСН', admin: 3000, kind: 'budget', note: 'Платежи на содержание имущества. Экономия остаётся в бюджете; стоимость недвижимости не является месячным доходом.' },
  consumer: { name: 'Потребительский кооператив', admin: 3500, kind: 'budget', note: 'Целевой сбор на закупки и организационные расходы. Собранные деньги не обозначаются выручкой от продажи товаров.' },
};

export const scales = {
  small: { name: 'малый', volume: 1, expenses: 1 },
  medium: { name: 'средний', volume: 4, expenses: 3 },
  large: { name: 'крупный', volume: 12, expenses: 8 },
};

export const activities = {
  service: { name: 'студия услуг', price: 2500, units: 45, variable: 450, fixed: 42000 },
  trade: { name: 'магазин товаров', price: 1800, units: 120, variable: 1050, fixed: 54000 },
  production: { name: 'мастерская', price: 1500, units: 80, variable: 550, fixed: 45000 },
  general: { name: 'условный проект', price: 1800, units: 120, variable: 1050, fixed: 54000 },
  special: { name: 'условный коммерческий проект', price: 2000, units: 60, variable: 700, fixed: 48000 },
};

export const farmingActivities = {
  service: { name: 'сельскохозяйственные услуги', price: 4000, units: 30, variable: 1000, fixed: 40000 },
  trade: { name: 'реализация собственной сельхозпродукции', price: 1200, units: 100, variable: 500, fixed: 35000 },
  production: { name: 'производство сельхозпродукции', price: 1200, units: 100, variable: 500, fixed: 35000 },
  special: { name: 'условное сельскохозяйственное хозяйство', price: 1200, units: 100, variable: 500, fixed: 35000 },
};

export const budgetActivities = {
  services: { name: 'некоммерческие услуги', price: 2000, units: 50, variable: 700, fixed: 45000 },
  charity: { name: 'общественно полезная программа', price: 3000, units: 40, variable: 1700, fixed: 25000 },
  interests: { name: 'поддержка общих интересов участников', price: 4000, units: 25, variable: 1500, fixed: 40000 },
  movement: { name: 'общественные мероприятия', price: 3000, units: 30, variable: 1600, fixed: 30000 },
};

// These receipts are the selected funding plan, never a claim of entitlement to a grant.
export const fundingSources = {
  donations: 'Пожертвования и гранты',
  fees: 'Членские взносы',
  services: 'Поступления от платных услуг',
  owner: 'Средства собственника',
};
