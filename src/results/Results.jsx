import { decisionFor, forms, isEligible } from '../domain/selection.mjs';
import { guidance } from '../domain/guidance.mjs';
import { CommercialComparison } from './CommercialComparison.jsx';
import { FinanceExample } from './FinanceExample.jsx';
import { ScenarioComparison } from './ScenarioComparison.jsx';
import './results.css';

function NextSteps({ steps, source: [label, url] }) {
  return (
    <>
      <h3>Что делать дальше</h3>
      <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
      <p><a href={url}>{label}</a></p>
    </>
  );
}

function Comparison({ ranking, expanded }) {
  return (
    <details className="comparison" open={expanded || undefined}>
      <summary>Сравнить формы и посмотреть ограничения</summary>
      <div className="comparison-grid">
        {ranking.map(row => (
          <article className="comparison-card" key={row.key}>
            <h3>{forms[row.key][0]}</h3>
            <p className="status-label" data-status={row.excluded.length ? 'blocked' : row.pending.length ? 'pending' : 'confirmed'}>
              {row.excluded.length ? 'Есть препятствие' : row.pending.length ? 'Нужно уточнить' : 'Подходит по ответам'}
            </p>
            <ul>{(isEligible(row) ? row.reasons : [...row.excluded, ...row.pending]).map(reason => <li key={reason}>{reason}</li>)}</ul>
          </article>
        ))}
      </div>
    </details>
  );
}

function Recommendation({ best, needsClarification, preliminary }) {
  const choice = best ?? preliminary;
  if (!choice) {
    return (
      <>
        <h2 id="result-title">{needsClarification ? 'Нужно уточнить условия' : 'Среди проверенных форм подходящей формы нет'}</h2>
        <p className="result-lead">
          {needsClarification ? 'В сравнении ниже указано, какие сведения нужны для рекомендации.' : 'В сравнении ниже указаны причины, по которым формы не подходят.'}
        </p>
        <p><a href="#project-questionnaire">Вернуться к ответам</a></p>
      </>
    );
  }

  const [name, description] = forms[choice.key];
  const info = guidance[choice.key];

  return (
    <>
      <h2 id="result-title">{best ? "Рекомендация" : "Предварительный вариант"}: {name}</h2>
      <p className="result-lead">{description}</p>
      {choice.reasons.length > 0 && (
        <div>
          <h3>Почему подходит</h3>
          <ul>{choice.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
        </div>
      )}
      {preliminary && (
        <div>
          <h3>Что нужно подтвердить</h3>
          <ul>{preliminary.pending.map(reason => <li key={reason}>{reason}</li>)}</ul>
        </div>
      )}
      <p>{info.economics}</p>
    </>
  );
}

export function Results({ answers, ranking }) {
  const { best, needsClarification } = decisionFor(ranking);
  const first = ranking[0];
  const singlePossible = ranking.filter(row => row.excluded.length === 0).length === 1;
  const company = ['llc', 'jsc', 'pao'].includes(first.key);
  const preliminary = !best && needsClarification && (
    singlePossible || (company && answers.purpose === 'business' && answers.funding !== 'unknown')
  ) ? first : null;
  const choice = best ?? preliminary;

  return (
    <div className="result-stack">
      <article className="panel result-panel" aria-labelledby="result-title">
        <Recommendation best={best} needsClarification={needsClarification} preliminary={preliminary} />
        {answers.activity === 'special' && (
          <p className="result-note">Проверьте, нужны ли для выбранной деятельности лицензия или специальная форма.</p>
        )}
        {answers.purpose === 'business' && <CommercialComparison ranking={ranking} />}
        {choice && (
          <div className="result-guidance">
            <NextSteps steps={guidance[choice.key].steps} source={guidance[choice.key].source} />
          </div>
        )}
        <Comparison ranking={ranking} expanded={!choice} />
      </article>
      {answers.purpose === 'business' && <ScenarioComparison answers={answers} ranking={ranking} />}
      <FinanceExample answers={answers} ranking={ranking} />
    </div>
  );
}
