import { CheckboxField } from '../ui/CheckboxField.jsx';
import { NumberField } from '../ui/NumberField.jsx';
import { RadioField } from '../ui/RadioField.jsx';
import { SelectField } from '../ui/SelectField.jsx';

const controls = { checkbox: CheckboxField, number: NumberField, radio: RadioField, select: SelectField };

export function QuestionSection({ title, fields, answers, onChange }) {
  return (
    <section className="form-section">
      <h2>{title}</h2>
      <div className="form-grid">
        {fields.map(({ when, type = 'select', max, required, number, ...field }) => {
          const Control = controls[type];
          const maximum = typeof max === 'function' ? max(answers) : max;
          const isRequired = typeof required === 'function' ? required(answers) : required;
          return (
            <Control
              key={field.name}
              {...field}
              max={maximum}
              required={isRequired}
              value={answers[field.name] ?? ''}
              onChange={onChange}
              labelPrefix={<span className="question-number" aria-hidden="true">{number}.</span>}
              labelAside={<a className="question-link" href={'#/help/' + field.name} aria-label={'Зачем этот вопрос? ' + field.label}>?</a>}
            />
          );
        })}
      </div>
    </section>
  );
}
