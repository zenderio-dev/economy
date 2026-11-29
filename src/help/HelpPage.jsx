import { questionSections } from '../questionnaire/fields.js';
import { explanations } from './explanations.js';
import { FormCatalog } from './FormCatalog.jsx';
import './help.css';

function QuestionExplanation({ id, label, number, expanded }) {
  return (
    <details className="guide-entry" open={expanded || undefined}>
      <summary id={id} tabIndex={0}>
        <span className="guide-question-number">{number}</span>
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
        </nav>
      </div>
      <FormCatalog />
      <section className="guide-section" aria-labelledby="questions">
        <h2 id="questions" tabIndex={-1}>Как ответы влияют на подбор</h2>
        <div className="guide-question-groups">
          {questionSections.map(({ title, fields }) => (
            <div className="guide-question-group" key={title}>
              <h3>{title}</h3>
              {fields.map(({ name, label, number }) => (
                <QuestionExplanation key={name} id={name} label={label} number={number} expanded={name === question} />
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
