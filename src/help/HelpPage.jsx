import { questionSections } from '../questionnaire/fields.js';
import { explanations } from './explanations.js';
import { FormCatalog } from './FormCatalog.jsx';
import { businessWeights, organizationWeights } from '../domain/scoring.mjs';
import './help.css';

function QuestionExplanation({ id, label, expanded }) {
  return (
    <details className="guide-entry" open={expanded || undefined}>
      <summary id={id} tabIndex={0}>
        <span>{label}</span>
      </summary>
      <div className="guide-answer">
        <p>{explanations[id]}</p>
        {id === 'funding' && <a href="https://www.consultant.ru/document/cons_doc_LAW_8743/72232ca1c5a0c2ea869ea0af83291ccf1294adc9/">Закон об АО, статья 39</a>}
      </div>
    </details>
  );
}

export function HelpPage({ question }) {
  return (
    <div className="guide">
      <div className="guide-intro panel">
        <h1 id="page-heading" tabIndex={-1}>Справка по подбору ОПФ</h1>
        <p>Посмотрите, чем отличаются формы и как ответы влияют на подбор.</p>
        <nav aria-label="По справке" className="guide-jumps">
          <a href="#/help/catalog">Каталог форм</a>
          <a href="#/help/questions">Объяснения вопросов</a>
          <a href="#/help/scoring">Баллы и экономика</a>
        </nav>
      </div>
      <FormCatalog />
      <section className="guide-section panel" aria-labelledby="scoring">
        <h2 id="scoring" tabIndex={-1}>Как считаются баллы и экономический результат</h2>
        <p>Сначала проверяются обязательные ограничения. Исключённая форма не станет рекомендацией за счёт баллов. Неизвестный ответ требует уточнения; предварительный вариант явно помечен.</p>
        <p>По каждому критерию задано соответствие k от 0 до 1. Баллы = вес × (2 × k − 1). При полном совпадении добавляется весь вес, при k = 0,5 — ноль, при несовпадении вес вычитается. Итог лежит от −100 до +100.</p>
        <h3>Коммерческие проекты</h3>
        <ul>{businessWeights.map(([name, weight]) => <li key={name}>{name}: вес {weight}.</li>)}</ul>
        <p>Денежный критерий использует долю остатка в выручке: 0% даёт нейтральную оценку, +25% и выше — максимум 20 баллов, −25% и ниже — минус 20. Между ними баллы меняются плавно. Рекомендация считается по базовому примеру; переключение ±20% проверяет устойчивость сметы и не меняет ответы анкеты.</p>
        <h3>НКО и общие задачи</h3>
        <ul>{organizationWeights.map(([name, weight]) => <li key={name}>{name}: вес {weight}.</li>)}</ul>
        <p>Для НКО важна подходящая цель и членство. Больший остаток целевых средств не считается прибылью владельцев и не определяет рейтинг. Для разных задач используются отдельные сметы.</p>
        <h3>Что означают деньги в примере</h3>
        <p>Выручка — цена × продажи. Остаток — поступления минус перечисленные расходы. Для коммерческих форм одинаково учтены материалы, постоянные расходы, условная оплата труда и общий социальный резерв; расходы на организацию и учёт различаются.</p>
        <p>Смета труда равна условным 25% постоянных расходов, социальный резерв — 20% сметы труда. Налоговая нагрузка 6% выручки тоже условна. Это не расчёт фактических налогов, взносов или заработной платы. Вклады в капитал не считаются расходом регистрации.</p>
        <p>Веса, коэффициенты, цены и расходы — открытые учебные допущения, не результат статистической калибровки. Высокий балл не означает такую же вероятность успеха. При близких оценках показаны альтернативы; при одинаковых баллах используется порядок идентификаторов форм.</p>
        <p>Порог безубыточности — сколько продаж покрывает модельные расходы. Сценарии ±20% показывают последствия изменения продаж или поступлений, а не прогноз спроса. В бюджетах налоги отдельно не рассчитаны, поэтому показывается остаток до возможных налогов.</p>
      </section>
      <section className="guide-section" aria-labelledby="questions">
        <h2 id="questions" tabIndex={-1}>Как ответы влияют на подбор</h2>
        <div className="guide-question-groups">
          {questionSections.map(({ title, fields }) => (
            <div className="guide-question-group" key={title}>
              <h3>{title}</h3>
              {fields.map(({ name, label }) => (
                <QuestionExplanation key={name} id={name} label={label} expanded={name === question} />
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
