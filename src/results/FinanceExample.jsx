import { useState } from 'react';
import { compareFinances } from '../domain/economics.mjs';
import { RadioField } from '../ui/RadioField.jsx';

const number = new Intl.NumberFormat('ru-RU');
const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 2,
});

const cash = value => value === null ? 'Не рассчитаны' : currency.format(value);

const commercialMetrics = [
  ['Выручка', row => cash(row.revenue)],
  ['Переменные расходы', (row, plan) => cash(row.volume * plan.variable)],
  ['Постоянные расходы деятельности', (_, plan) => cash(plan.fixed)],
  ['Общая условная оплата труда', (_, plan) => cash(plan.labor)],
  ['Общий резерв на социальные платежи', (_, plan) => cash(plan.payrollReserve)],
  ['Учёт и управление', row => cash(row.profile.admin)],
  ['Условный налог', row => cash(row.tax)],
  ['Остаток после модельных расходов', row => cash(row.net)],
  ['Продаж до безубыточности', row => row.breakEven === null ? 'Не достигается' : number.format(row.breakEven)],
];

const budgetMetrics = [
  ['Плановые поступления', row => cash(row.revenue)],
  ['Программа и содержание', row => cash(row.programCost)],
  ['Учёт и управление', row => cash(row.profile.admin)],
  ['Налоги — нужен отдельный расчёт', row => cash(row.tax)],
  ['Остаток до возможных налогов', row => cash(row.net)],
];

function FinanceTable({ example }) {
  const { rows, plan, kind, recommendedKey } = example;
  const metrics = kind === 'commercial' ? commercialMetrics : budgetMetrics;

  return (
    <div className="table-wrap" role="region" aria-label="Финансовые показатели за месяц" tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th scope="col">Показатель</th>
            {rows.map(({ key, name, preliminary }) => (
              <th key={key} scope="col">
                {name}
                {preliminary && <small className="finance-status">Предварительно</small>}
                {key === recommendedKey && <small className="finance-status">Рекомендовано по анкете</small>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metrics.map(([label, read]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {rows.map(row => <td key={row.key}>{read(row, plan)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MonthlyExample({ answers, ranking }) {
  const [demand, setDemand] = useState('plan');
  const example = compareFinances(answers, ranking, demand, { includePreliminary: true });
  const { activity, scale, plan, rows, kind, receipts, spending, explanation, caveats } = example;
  if (!rows.length) return (
    <details className="panel finance-panel">
      <summary>Почему пока нет финансового примера</summary>
      <p>{explanation}</p>
    </details>
  );
  const commercial = kind === 'commercial';
  const title = commercial ? 'Финансовый пример за месяц' : 'Бюджет за месяц · ' + rows[0].name;

  return (
    <details className="panel finance-panel">
      <summary>{title}</summary>
      <div className="finance-content">
        <RadioField
          name="demand"
          label={commercial ? 'Изменить объём продаж' : 'Изменить поступления'}
          options={[["lower", "−20%"], ["plan", "По плану"], ["higher", "+20%"]]}
          value={demand}
          onChange={(_, next) => setDemand(next)}
        />
        <p><strong>Проект: {activity}.</strong> {explanation}</p>
        {commercial && (
          <p aria-live="polite">
            Масштаб: {scale.name}. Продажи: {number.format(rows[0].volume)} по {cash(plan.price)}.
          </p>
        )}
        {!commercial && <p>Масштаб сметы: {scale.name}. Остаток не является доходом учредителей.</p>}
        <FinanceTable example={example} />
        <details className="finance-assumptions">
          <summary>Откуда взялись суммы</summary>
          <ul>
            {!commercial && [...receipts, ...spending].map(({ label, amount }) => (
              <li key={label}>{label} — {cash(amount)} в базовом примере.</li>
            ))}
            {rows.map(row => <li key={row.key}>{row.name}. {row.profile.note}</li>)}
            {caveats.map(caveat => <li key={caveat}>{caveat}</li>)}
          </ul>
        </details>
      </div>
    </details>
  );
}

export function FinanceExample({ answers, ranking }) {
  if (answers.purpose === 'propertyGoal') {
    const possible = ranking.filter(row => !row.excluded.length);
    if (possible.length > 1) return possible.map(row => (
      <MonthlyExample key={row.key} answers={answers} ranking={[row]} />
    ));
  }
  return <MonthlyExample answers={answers} ranking={ranking} />;
}
