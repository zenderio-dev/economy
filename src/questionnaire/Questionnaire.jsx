import { useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '../ui/Button.jsx';
import { questionSections, selectPurpose, toSelectionAnswers } from './fields.js';
import { QuestionSection } from './QuestionSection.jsx';
import './questionnaire.css';

export function Questionnaire({ onChange, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const [notice, setNotice] = useState('');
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
    setNotice('');
    onChange();
  }

  function submit(event) {
    event.preventDefault();
    if (answers.profitDistribution === 'no' && answers.socialGoal === 'ownerServices' && Number(answers.owners) !== 1) {
      setNotice('Для выбранного варианта с единственным собственником нужен один учредитель. Измените число учредителей или выберите другую задачу организации.');
      return;
    }
    const offersOwnership = ['partners', 'shares', 'public'].includes(answers.funding);
    if (answers.profitDistribution === 'no' && offersOwnership) {
      setNotice('Вы указали, что прибыль останется в проекте, и планируете сделать инвесторов совладельцами. Уточните, нужен ли коммерческий проект с совладением или финансирование без передачи части бизнеса.');
      return;
    }
    if (!purpose || (answers.profitDistribution === 'unknown' && offersOwnership)) {
      setNotice('Уточните, смогут ли учредители распределять прибыль. От этого зависит, какие формы сравнивать.');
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
        {notice && <p className="project-note" role="status">{notice}</p>}
        <Button type="submit">Получить рекомендацию</Button>
      </div>
    </Form>
  );
}
