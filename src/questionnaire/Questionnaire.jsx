import { useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '../ui/Button.jsx';
import { questionSections, selectPurpose, toSelectionAnswers } from './fields.js';
import { QuestionSection } from './QuestionSection.jsx';
import './questionnaire.css';

export function Questionnaire({ onChange, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const [needsClarification, setNeedsClarification] = useState(false);
  const purpose = selectPurpose(answers);
  let questionNumber = 0;
  const visibleSections = questionSections.map(section => ({
    ...section,
    fields: section.fields
      .filter(({ when }) => !when || when(answers))
      .map(field => ({ ...field, number: ++questionNumber })),
  })).filter(section => section.fields.length);

  function updateAnswer(name, value) {
    setAnswers(current => ({ ...current, [name]: value }));
    setNeedsClarification(false);
    onChange();
  }

  function submit(event) {
    event.preventDefault();
    if (!purpose) {
      setNeedsClarification(true);
      return;
    }
    const formData = new FormData(event.currentTarget);
    const submission = { ...Object.fromEntries(formData), features: formData.getAll('features') };
    onSubmit(toSelectionAnswers(submission, purpose));
  }

  return (
    <Form id="project-questionnaire" className="panel questionnaire" onSubmit={submit}>
      <div className="intro"><h1 id="picker-heading" tabIndex={-1}>Подберите правовую форму</h1></div>
      {visibleSections.map(section => (
        <QuestionSection key={section.title} {...section} answers={answers} onChange={updateAnswer} />
      ))}
      <div className="form-actions">
        {needsClarification && (
          <p className="project-note" role="status">Уточните, смогут ли учредители распределять прибыль. От этого зависит, какие формы сравнивать.</p>
        )}
        <Button type="submit">Получить рекомендацию</Button>
      </div>
    </Form>
  );
}
