import { decisionFor, forms, isEligible } from '../domain/selection.mjs';
import { guidance } from '../domain/guidance.mjs';
import { CommercialComparison } from './CommercialComparison.jsx';
import { FinanceExample } from './FinanceExample.jsx';
import { ScenarioComparison } from './ScenarioComparison.jsx';
import { compareFinances } from '../domain/economics.mjs';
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
            <p>Баллы: <strong>{row.score}</strong> из диапазона −100…100.</p>
            <details className="score-details"><summary>Из чего сложилась оценка</summary>
              <ul>{row.breakdown.map(item => <li key={item.label}>{item.label}: {item.delta > 0 ? '+' : ''}{item.delta} (вес {item.weight}, соответствие {Math.round(item.fit * 100)}%)</li>)}</ul>
            </details>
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
      <p><strong>Оценка соответствия: {choice.score} балла.</strong> Чем выше сумма, тем лучше совпадение с ответами и условиями учебной модели. Это не вероятность успеха.</p>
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
  if (!first) return <p className="panel">Заполните анкету, чтобы сравнить формы.</p>;
  const singlePossible = ranking.filter(row => row.excluded.length === 0).length === 1;
  const company = ['llc', 'jsc', 'pao'].includes(first.key);
  const preliminary = !best && needsClarification && (
    singlePossible || (company && answers.purpose === 'business' && answers.funding !== 'unknown')
  ) ? first : null;
  const choice = best ?? preliminary;
  const finances = answers.purpose === 'business' ? compareFinances(answers, ranking) : null;
  const economicBest = finances?.rows.reduce((highest, row) => !highest || row.net > highest.net ? row : highest, null);
  const moneyCandidate = economicBest && ranking.find(row => row.key === economicBest.key);
  const advantages = best && moneyCandidate && best.key !== moneyCandidate.key
    ? best.breakdown.map(part => ({ label: part.label, difference: Math.round((part.delta - (moneyCandidate.breakdown.find(other => other.label === part.label)?.delta ?? 0)) * 10) / 10 }))
      .filter(part => part.difference > 0) : [];
  const gap = best && ranking.find(row => isEligible(row) && row.key !== best.key);

  return (
    <div className="result-stack">
      <article className="panel result-panel" aria-labelledby="result-title">
        <Recommendation best={best} needsClarification={needsClarification} preliminary={preliminary} />
        {choice && (
          <div className="result-guidance">
            <h3>Почему выбран этот вариант</h3>
            <p>Сначала исключаются несовместимые формы. Затем складываются баллы за ответы; обязательное условие нельзя компенсировать высоким баллом. <a href="#/help/scoring">Как считается оценка</a>.</p>
            {gap && <p>Оценка ближайшей допустимой альтернативы ({forms[gap.key][0]}): {gap.score}. {Math.abs(best.score - gap.score) <= 5 ? 'Оценки близки: сравните условия обеих форм, однозначного преимущества модель не показывает.' : ''}</p>}
            {economicBest && <p>Наибольший остаток среди подтверждённых форм в базовом примере — у {economicBest.name}: {new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(economicBest.net)}. {economicBest.key === best?.key ? 'По анкете и денежному примеру лидирует одна форма.' : 'Денежный результат — один из критериев; выбор также учитывает деятельность, участников, устройство управления и масштаб.'}</p>}
            {advantages.length > 0 && <p>Преимущества выбранной формы перед вариантом с наибольшим остатком по критериям модели: {advantages.map(part => `${part.label} (+${part.difference} балла)`).join('; ')}. Денежная разница видна в финансовом примере ниже.</p>}
            {economicBest && economicBest.net < 0 && <p>Все подтверждённые варианты дают дефицит в этой смете. Смена формы сама по себе не делает такой проект прибыльным: проверьте продажи и затраты.</p>}
          </div>
        )}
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
