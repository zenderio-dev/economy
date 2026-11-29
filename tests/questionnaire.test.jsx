// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test } from 'vitest';
import { App } from '../src/App.jsx';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

function trigger(label) {
  return screen.getByRole('button', { name: name => name.includes(label) });
}

const profitQuestion = 'Смогут ли учредители получать часть прибыли проекта?';

async function choose(user, label, option) {
  const radioGroup = screen.queryByRole('radiogroup', { name: label });
  if (radioGroup) {
    await user.click(within(radioGroup).getByRole('radio', { name: option, exact: true }));
    return;
  }
  await user.click(trigger(label));
  await user.click(screen.getByRole('option', { name: option, exact: true }));
}

function answerNumber(label, value) {
  fireEvent.change(screen.getByRole('spinbutton', { name: label }), { target: { value } });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Получить рекомендацию' }));
}

const features = 'Что из перечисленного относится к вашему проекту?';
const noFeatures = 'Ничего из перечисленного';
const farming = 'Сами выращиваем сельхозпродукцию или разводим животных';
const property = 'Вместе управляем недвижимостью, которой владеют участники';
const needs = 'Объединяем деньги, чтобы закупать товары или услуги для самих участников';

function feature(name) {
  return screen.getByRole('checkbox', { name, exact: true });
}
const scale = 'Какой масштаб проекта планируете на старте?';
const funding = 'Как планируете привлекать инвесторов?';
const risk = 'Готовы ли учредители отвечать личным имуществом по долгам проекта?';
const business = 'Да, если решат её распределить';
const nonprofit = 'Нет, распределение прибыли между учредителями не предусмотрено';
const noInvestors = 'Не планируем привлекать инвесторов как совладельцев';

async function fillBusiness(user, selectedFeature = noFeatures) {
  await user.click(feature(selectedFeature));
  await choose(user, scale, 'Малый');
  answerNumber('Сколько будет учредителей?', '1');
  await choose(user, funding, noInvestors);
  await choose(user, risk, 'Да, готовы');
  await choose(user, profitQuestion, business);
}

test('требует ответы и показывает рекомендацию и финансовый пример', async () => {
  const user = userEvent.setup();
  render(<App />);

  submit();
  expect(screen.queryByText(/^Рекомендация:/)).toBeNull();
  expect(screen.getByRole('group', { name: features })).toBeTruthy();

  await fillBusiness(user);
  answerNumber('Сколько будет учредителей?', '0');
  submit();
  expect(screen.queryByText(/^Рекомендация:/)).toBeNull();
  answerNumber('Сколько будет учредителей?', '1');
  submit();

  expect(screen.getByRole('heading', { name: /^Рекомендация: ИП/ })).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('region', { name: /^Рекомендация: ИП/ }));
  const comparison = screen.getByRole('region', { name: 'Чем отличаются возможные формы' });
  expect(within(comparison).getByRole('columnheader', { name: 'ООО' })).toBeTruthy();
  await user.click(screen.getByText('Финансовый пример за месяц'));
  await choose(user, 'Изменить объём продаж', '−20%');
  expect(screen.getByText(/Продажи: 96 по/)).toBeTruthy();

  await user.click(screen.getByText('Что изменит выбор формы?'));
  await choose(user, 'Что изменится в проекте?', 'Появится второй владелец');
  await user.click(screen.getByRole('checkbox', { name: /Предположить уставный капитал/ }));
  expect(screen.getByText('ООО — общество с ограниченной ответственностью', { selector: 'strong' })).toBeTruthy();
});

test('отличает ООО, непубличное АО и ПАО в результате', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillBusiness(user);
  await choose(user, risk, 'Нужно ограничить риск');
  submit();
  expect(screen.getByRole('heading', { name: /^Предварительный вариант: ООО/ })).toBeTruthy();
  const capital = 'Сколько готовы внести в уставный капитал?';
  answerNumber(capital, '10000');
  submit();
  expect(screen.getByRole('heading', { name: /^Рекомендация: ООО/ })).toBeTruthy();

  answerNumber(capital, '');
  await choose(user, funding, 'Выпустим акции для определённого круга инвесторов');
  submit();
  expect(screen.getByRole('heading', { name: /^Предварительный вариант: Непубличное АО/ })).toBeTruthy();

  await choose(user, funding, 'Открыто предложим акции неограниченному кругу инвесторов');
  submit();
  expect(screen.getByRole('heading', { name: /^Предварительный вариант: Публичное АО/ })).toBeTruthy();
  expect(screen.getAllByText(/Уточните, сможете ли сформировать коллегиальный орган/).length).toBeGreaterThan(0);
  await user.click(screen.getByText('Финансовый пример за месяц'));
  const finance = screen.getByRole('region', { name: 'Финансовые показатели за месяц' });
  const heading = within(finance).getByRole('columnheader', { name: /^ПАО/ });
  expect(heading.textContent).toContain('Предварительно');

  const board = 'Сможете сформировать орган управления ПАО из пяти или более человек?';
  answerNumber(capital, '100000');
  await choose(user, board, 'Да');
  submit();
  expect(screen.getByRole('heading', { name: /^Рекомендация: Публичное АО/ })).toBeTruthy();

  await choose(user, board, 'Нет');
  submit();
  expect(screen.getByRole('heading', { name: 'Среди проверенных форм подходящей формы нет' })).toBeTruthy();
});

test('добавляет уточнения внизу по данным проекта без ожидания ответа об инвесторах', async () => {
  const user = userEvent.setup();
  render(<App />);

  const visibleNumbers = () => [...document.querySelectorAll('.questionnaire .question-number')].map(node => node.textContent);
  expect(visibleNumbers()).toEqual(['1.', '2.', '3.', '4.', '5.', '6.']);
  const profit = screen.getByRole('radiogroup', { name: profitQuestion });
  expect(profit.compareDocumentPosition(trigger(funding)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Финансовый пример', exact: true })).toBeNull();

  await user.click(feature(noFeatures));
  await choose(user, profitQuestion, business);
  answerNumber('Сколько будет учредителей?', '5');
  expect(visibleNumbers()).toEqual(['1.', '2.', '3.', '4.', '5.', '6.', '7.', '8.', '9.']);

  await choose(user, funding, 'Выпустим акции для определённого круга инвесторов');
  expect(visibleNumbers()).toHaveLength(7);
  await choose(user, profitQuestion, nonprofit);
  expect(visibleNumbers()).toEqual(['1.', '2.', '3.', '4.', '5.', '6.', '7.', '8.', '9.']);
  expect(trigger(funding)).toBeTruthy();
  expect(screen.getByRole('radiogroup', { name: risk })).toBeTruthy();
});

test('использует общие вопросы для КФХ и кооператива', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillBusiness(user, farming);
  const work = 'Сколько учредителей будут лично работать в проекте?';
  const membership = 'Нужны ли официальные члены организации с правом голоса?';
  expect(screen.queryByRole('spinbutton', { name: work })).toBeNull();
  submit();
  expect(screen.getByRole('heading', { name: /^Рекомендация: Крестьянское .*без образования юридического лица/ })).toBeTruthy();
  const comparison = screen.getByRole('region', { name: 'Чем отличаются возможные формы' });
  expect(within(comparison).getByRole('columnheader', { name: 'ИП' })).toBeTruthy();
  answerNumber('Сколько будет учредителей?', '2');
  answerNumber(work, '2');
  submit();
  expect(screen.getByRole('heading', { name: /^Рекомендация: Крестьянское/ })).toBeTruthy();

  await user.click(feature(noFeatures));
  answerNumber('Сколько будет учредителей?', '5');
  answerNumber(work, '4');
  submit();
  expect(screen.queryByRole('heading', { name: /^Рекомендация: Производственный кооператив/ })).toBeNull();
  await choose(user, membership, 'Да, один голос у каждого члена');
  submit();
  expect(screen.getByRole('heading', { name: /^Рекомендация: Производственный кооператив/ })).toBeTruthy();
});

test('выбирает с клавиатуры и возвращает фокус при закрытии', async () => {
  const user = userEvent.setup();
  render(<App />);
  const control = trigger(funding);
  control.focus();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('listbox')).toBeTruthy();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(control));
  await user.keyboard('{ArrowDown}{Home}{Enter}');
  expect(control.textContent).toContain(noInvestors);
});

test('деятельность и членство определяют результат для общих задач', async () => {
  const user = userEvent.setup();
  render(<App />);
  await choose(user, scale, 'Малый');
  answerNumber('Сколько будет учредителей?', '5');
  await user.click(feature(property));
  await choose(user, profitQuestion, nonprofit);
  expect(trigger(funding)).toBeTruthy();
  expect(screen.getByRole('radiogroup', { name: risk })).toBeTruthy();

  submit();
  expect(screen.getByRole('heading', { name: /^Предварительный вариант: Товарищество/ })).toBeTruthy();
  await choose(user, 'Нужны ли официальные члены организации с правом голоса?', 'Да, один голос у каждого члена');
  submit();
  expect(screen.getByRole('heading', { name: /^Рекомендация: Товарищество/ })).toBeTruthy();

  await user.click(feature(needs));
  expect(feature(property).checked).toBe(true);
  expect(feature(needs).checked).toBe(true);
  submit();
  await user.click(screen.getByText('Сравнить формы и посмотреть ограничения'));
  expect(screen.getByRole('heading', { name: 'Потребительский кооператив' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Товарищество собственников недвижимости' })).toBeTruthy();

  await user.click(feature(property));
  submit();
  expect(screen.getByRole('heading', { name: /^Предварительный вариант: Потребительский кооператив/ })).toBeTruthy();
  await choose(user, 'Какой вид кооператива рассматриваете?', 'Потребительское общество для совместных закупок');
  answerNumber('Сколько учредителей — граждане от 16 лет?', '5');
  answerNumber('Сколько учредителей — юридические лица?', '0');
  submit();
  expect(screen.getByRole('heading', { name: /^Рекомендация: Потребительский кооператив/ })).toBeTruthy();
});

test('можно отметить несколько особенностей и снять их одним выбором', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(feature(farming));
  await user.click(feature(property));
  expect(feature(farming).checked).toBe(true);
  expect(feature(property).checked).toBe(true);

  await user.click(feature(noFeatures));
  expect(feature(farming).checked).toBe(false);
  expect(feature(property).checked).toBe(false);
  expect(feature(noFeatures).checked).toBe(true);

  await user.click(feature(needs));
  expect(feature(needs).checked).toBe(true);
  expect(feature(noFeatures).checked).toBe(false);
});

test('по ссылке у вопроса открывает нужное объяснение и сохраняет ответы при возврате', async () => {
  const user = userEvent.setup();
  render(<App />);
  answerNumber('Сколько будет учредителей?', '2');
  await user.click(screen.getByRole('link', { name: /Зачем этот вопрос.*Сколько будет учредителей/ }));

  const heading = await screen.findByRole('heading', { level: 1, name: 'Справка по подбору ОПФ' });
  expect(heading).toBeTruthy();
  const question = document.getElementById('owners');
  expect(question.closest('details').open).toBe(true);
  expect(document.activeElement).toBe(question);
  expect(screen.getByText('Непубличное АО — акционерное общество')).toBeTruthy();
  expect(screen.getByText('Публичное АО (ПАО)')).toBeTruthy();

  await user.click(screen.getByRole('link', { name: 'Анкета' }));
  expect((await screen.findByRole('spinbutton', { name: 'Сколько будет учредителей?' })).value).toBe('2');
});

test('показывает объяснение для каждого вопроса анкеты', async () => {
  window.history.replaceState(null, '', '/#/help/funding');
  render(<App />);
  const details = document.getElementById('funding').closest('details');
  expect(details.open).toBe(true);
  expect(within(details).getByRole('link', { name: /Закон об АО/ })).toBeTruthy();
  const questions = document.querySelectorAll('summary[id]');
  expect(questions).toHaveLength(18);
  for (const entry of questions) {
    expect(entry.closest('details').querySelector('p').textContent.length).toBeGreaterThan(0);
  }
});

test('переключает карточки форм в справке и переходит к объяснениям', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/#/help');
  render(<App />);

  expect(screen.getAllByRole('article')).toHaveLength(7);
  const shared = screen.getByRole('button', { name: 'Закупки и недвижимость' });
  await user.click(shared);
  expect(shared.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(screen.getByRole('heading', { name: 'Товарищество собственников недвижимости' })).toBeTruthy();

  await user.click(screen.getByRole('link', { name: 'Объяснения вопросов' }));
  const heading = screen.getByRole('heading', { name: 'Как ответы влияют на подбор' });
  await waitFor(() => expect(document.activeElement).toBe(heading));
  expect(shared.getAttribute('aria-pressed')).toBe('true');
});


test.each([
  ['Сами проводим занятия, программы или оказываем услуги', 'Нет, членство не нужно', '1', 'Автономная некоммерческая организация'],
  ['Формируем фонд средств для общественно полезных целей', 'Нет, членство не нужно', '1', 'Общественно полезный фонд'],
  ['Представляем общие интересы членов', 'Да, порядок голосования пока не определили', '2', 'Ассоциация или союз'],
  ['Один собственник создаёт и финансирует организацию для оказания услуг', 'Нет, членство не нужно', '1', 'Учреждение'],
  ['Объединяем людей для общественных инициатив', 'Нет, членство не нужно', '3', 'Общественное движение'],
  ['Объединяем людей для общественных инициатив', 'Да, порядок голосования пока не определили', '3', 'Общественная организация'],
])('подбирает НКО: %s, %s', async (goal, membership, owners, form) => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(feature(noFeatures));
  await choose(user, scale, 'Малый');
  answerNumber('Сколько будет учредителей?', owners);
  await choose(user, profitQuestion, nonprofit);
  await choose(user, 'Какую задачу будет решать организация?', goal);
  await choose(user, 'Нужны ли официальные члены организации с правом голоса?', membership);
  if (goal === 'Объединяем людей для общественных инициатив') {
    await choose(user, 'Кто учреждает общественное объединение?', 'Только граждане');
  }
  submit();
  expect(screen.getByRole('heading', { name: `Рекомендация: ${form}` })).toBeTruthy();
});

test('публичные акции и отдельная задача по недвижимости показываются без падения', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillBusiness(user, property);
  answerNumber('Сколько будет учредителей?', '2');
  await choose(user, 'Нужны ли официальные члены организации с правом голоса?', 'Да, порядок голосования пока не определили');
  await choose(user, funding, 'Открыто предложим акции неограниченному кругу инвесторов');
  submit();
  expect(screen.getByRole('heading', { name: /^Предварительный вариант: Публичное АО/ })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Товарищество собственников недвижимости' })).toBeTruthy();
});

test('объясняет конфликт акций и некоммерческой цели и позволяет исправить ответ', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillBusiness(user);
  await choose(user, funding, 'Открыто предложим акции неограниченному кругу инвесторов');
  await choose(user, profitQuestion, nonprofit);
  await choose(user, 'Какую задачу будет решать организация?', 'Формируем фонд средств для общественно полезных целей');
  await choose(user, 'Нужны ли официальные члены организации с правом голоса?', 'Нет, членство не нужно');
  submit();
  expect(screen.getByRole('status').textContent).toMatch(/прибыль останется в проекте/);
  expect(screen.queryByRole('heading', {name: /^Рекомендация:/})).toBeNull();
  await choose(user, funding, noInvestors);
  submit();
  expect(screen.getByRole('heading', {name: 'Рекомендация: Общественно полезный фонд'})).toBeTruthy();
});

test('не завершает подбор при неизвестном распределении прибыли даже с общей недвижимостью', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(feature(property));
  await choose(user, scale, 'Малый');
  answerNumber('Сколько будет учредителей?', '2');
  await choose(user, profitQuestion, 'Пока не решили');
  submit();
  expect(screen.getByRole('status').textContent).toMatch(/Уточните/);
  expect(screen.queryByRole('heading', { name: /^Рекомендация:/ })).toBeNull();
});

test('не подменяет выбранное учреждение другой формой при противоречивом числе собственников', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(feature(noFeatures));
  await choose(user, scale, 'Малый');
  answerNumber('Сколько будет учредителей?', '2');
  await choose(user, profitQuestion, nonprofit);
  await choose(user, 'Какую задачу будет решать организация?', 'Один собственник создаёт и финансирует организацию для оказания услуг');
  await choose(user, 'Нужны ли официальные члены организации с правом голоса?', 'Нет, членство не нужно');
  submit();
  expect(screen.getByRole('status').textContent).toMatch(/единственным собственником/);
  expect(screen.queryByRole('heading', { name: /^Рекомендация:/ })).toBeNull();
});
