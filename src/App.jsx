import { useEffect, useRef, useState } from 'react';
import { rank } from './domain/selection.mjs';
import { HelpPage } from './help/HelpPage.jsx';
import { Questionnaire } from './questionnaire/Questionnaire.jsx';
import { Results } from './results/Results.jsx';

const currentRoute = () => window.location.hash;

export function App() {
  const [route, setRoute] = useState(currentRoute);
  const [submission, setSubmission] = useState(null);
  const result = useRef(null);
  const isHelp = route === '#/help' || route.startsWith('#/help/');
  const question = isHelp ? route.slice('#/help/'.length) : '';

  useEffect(() => {
    const onNavigate = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onNavigate);
    return () => window.removeEventListener('hashchange', onNavigate);
  }, []);

  useEffect(() => {
    if (!route) return;
    const heading = document.getElementById(isHelp ? 'page-heading' : 'picker-heading');
    const entry = isHelp && question ? document.getElementById(question) : null;
    if (entry) {
      entry.focus();
      entry.scrollIntoView?.({ block: 'start' });
    } else {
      heading?.focus();
      heading?.scrollIntoView?.({ block: 'start' });
    }
  }, [route, isHelp, question]);

  useEffect(() => {
    if (submission) result.current.focus();
  }, [submission]);

  return (
    <>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="site-name" href="#/">Подбор ОПФ</a>
          <nav className="site-nav" aria-label="Разделы сайта">
            <a href="#/" aria-current={!isHelp ? 'page' : undefined}>Анкета</a>
            <a href="#/help" aria-current={isHelp ? 'page' : undefined}>Справка</a>
          </nav>
        </div>
      </header>
      <main className="shell page-main">
        <div hidden={isHelp}>
          <div className="workspace">
            <Questionnaire
              onChange={() => setSubmission(null)}
              onSubmit={answers => setSubmission({ answers, ranking: rank(answers) })}
            />
            {submission && (
              <div className="result-anchor" role="region" aria-labelledby="result-title" ref={result} tabIndex={-1}>
                <Results answers={submission.answers} ranking={submission.ranking} />
              </div>
            )}
          </div>
        </div>
        {isHelp && <HelpPage question={question} />}
      </main>
    </>
  );
}
