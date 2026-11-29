import { useState } from 'react';
import { companyCapitalMinimum, decisionFor, forms, needsCapitalAnswer, rank } from '../domain/selection.mjs';
import { SelectField } from '../ui/SelectField.jsx';

const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});

function alternativeAnswers(answers) {
  const options = [];
  if (answers.funding === 'unknown') {
    options.push(
      ['withoutOwners', 'Финансирование без новых совладельцев', { funding: 'none' }],
      ['withOwners', 'Инвесторы входят в число владельцев', { funding: 'partners' }],
      ['shares', 'Инвесторам нужны акции', { funding: 'shares' }],
      ['public', 'Хотим разместить акции публично', { funding: 'public' }],
    );
  }
  if (answers.funding === 'none' && Number(answers.owners) === 1) {
    options.push(['owners', 'Появится второй владелец', { owners: '2', workingMembers: undefined }]);
    if (answers.risk === 'yes') {
      options.push(['risk', 'Захотим ограничить личный риск', { risk: 'no' }]);
    }
  }
  if (['none', 'partners'].includes(answers.funding)) {
    options.push(['shares', 'Понадобятся акции для инвесторов', { funding: 'shares' }]);
  }
  if (answers.funding !== 'unknown' && needsCapitalAnswer(answers)) {
    const minimum = companyCapitalMinimum(answers.funding);
    if (Number(answers.capitalAmount ?? 0) < minimum) {
      options.push(['capital', `Доступен капитал ${currency.format(minimum)}`, { capitalAmount: String(minimum) }]);
    }
  }
  return options;
}

function describe(ranking) {
  const decision = decisionFor(ranking);
  if (decision.best) return forms[decision.best.key][0];
  return decision.needsClarification ? 'Нужно уточнить условия' : 'Подходящей формы нет';
}

function changedReasons(current, alternative) {
  const baseline = decisionFor(current).best;
  const next = decisionFor(alternative).best;
  if (baseline && baseline.key === next?.key) return next.reasons;

  const changedForm = baseline && alternative.find(row => row.key === baseline.key);
  const lostReasons = changedForm ? [...changedForm.excluded, ...changedForm.pending] : [];
  const nextReasons = next?.reasons ?? [...alternative[0].excluded, ...alternative[0].pending];
  return [...new Set([...lostReasons, ...nextReasons])];
}

export function ScenarioComparison({ answers, ranking }) {
  const [choice, setChoice] = useState('');
  const [assumeMinimum, setAssumeMinimum] = useState(false);
  const options = alternativeAnswers(answers);
  if (!options.length) return null;

  const selected = options.find(([key]) => key === choice);
  const scenario = selected ? { ...answers, ...selected[2] } : null;
  const needsBudget = scenario && needsCapitalAnswer(scenario) && !scenario.capitalAmount?.trim();
  const minimum = scenario && companyCapitalMinimum(scenario.funding);
  const alternative = scenario && rank(needsBudget && assumeMinimum
    ? { ...scenario, capitalAmount: String(minimum) }
    : scenario);

  return (
    <details className="panel decision-scenario">
      <summary>Что изменит выбор формы?</summary>
      <div className="scenario-body">
        <p>Проверьте другое условие. Исходные ответы анкеты сохранятся.</p>
        <SelectField
          name="scenario"
          label="Что изменится в проекте?"
          value={choice}
          options={options.map(([key, label]) => [key, label])}
          onChange={(_, next) => {
            setChoice(next);
            setAssumeMinimum(false);
          }}
        />
        {needsBudget && (
          <label className="scenario-assumption">
            <input type="checkbox" checked={assumeMinimum} onChange={event => setAssumeMinimum(event.target.checked)} />
            <span>Предположить уставный капитал {currency.format(minimum)} только для этого сценария</span>
          </label>
        )}
        {alternative && (
          <div aria-live="polite">
            <div className="scenario-outcomes">
              <div className="scenario-outcome"><span>Исходный вариант</span><strong>{describe(ranking)}</strong></div>
              <div className="scenario-outcome"><span>Если условия изменятся</span><strong>{describe(alternative)}</strong></div>
            </div>
            <ul className="scenario-reasons">
              {changedReasons(ranking, alternative).map(reason => <li key={reason}>{reason}</li>)}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
