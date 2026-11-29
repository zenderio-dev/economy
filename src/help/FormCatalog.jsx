import { useState } from 'react';
import { forms } from '../domain/forms.mjs';
import { guidance } from '../domain/guidance.mjs';

const groups = [
  { key: 'business', label: 'Бизнес', forms: ['ip', 'llc', 'jsc', 'pao', 'soloFarm', 'farm', 'coop'] },
  { key: 'nonprofit', label: 'Общественные задачи', forms: ['ano', 'fund', 'association', 'publicorg', 'movement', 'institution'] },
  { key: 'shared', label: 'Закупки и недвижимость', forms: ['property', 'consumer'] },
];

function FormCard({ form }) {
  const [name, description] = forms[form];
  const [source, url] = guidance[form].source;

  return (
    <article className="guide-form-card">
      <h3>{name}</h3>
      <p>{description}</p>
      <a href={url}>{source}</a>
    </article>
  );
}

export function FormCatalog() {
  const [group, setGroup] = useState(groups[0]);

  return (
    <section className="guide-section" aria-labelledby="catalog">
      <h2 id="catalog" tabIndex={-1}>Формы, которые подбирает анкета</h2>
      <div className="guide-filters" role="group" aria-label="Разделы каталога">
        {groups.map(option => (
          <button
            type="button"
            key={option.key}
            aria-pressed={group.key === option.key}
            aria-controls="guide-form-grid"
            onClick={() => setGroup(option)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="guide-form-grid" id="guide-form-grid">
        {group.forms.map(form => <FormCard key={form} form={form} />)}
      </div>
    </section>
  );
}
