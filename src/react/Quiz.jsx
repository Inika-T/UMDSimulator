// The trivia final: multiple choice, one question at a time, then your score. questions: [{ q, a: [right, ...wrong] }].
// onFinish(score) runs when you close the results.
import { useMemo, useState } from 'react';

const shuffled = (list) => [...list].sort(() => Math.random() - 0.5);

function Question({ number, total, question, onAnswer }) {
  // shuffle once per question, not on every render
  const options = useMemo(() => shuffled(question.a), [question]);
  return (
    <>
      <h2>Question {number} of {total}</h2>
      <p>{question.q}</p>
      <div className="actions" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        {/* a double click must not answer the next question too: only the first click of a pair counts */}
        {options.map((o) => <button key={o} onClick={(e) => { if (e.detail <= 1) onAnswer(o === question.a[0]); }}>{o}</button>)}
      </div>
    </>
  );
}

export function Quiz({ questions, onScore, onDone }) {
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  if (at >= questions.length) {
    return (
      <>
        <h2>UMD trivia final</h2>
        <div className="big">{score} / {questions.length}</div>
        <div className="actions"><button className="primary" onClick={onDone}>Done</button></div>
      </>
    );
  }
  const answer = (right) => { const s = score + (right ? 1 : 0); setScore(s); onScore(s); setAt(at + 1); };
  // key: a new question is a new component, so its shuffled options and focus start fresh
  return <Question key={at} number={at + 1} total={questions.length} question={questions[at]} onAnswer={answer} />;
}
