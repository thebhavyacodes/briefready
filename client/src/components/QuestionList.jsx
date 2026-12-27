import { useState } from 'react';

function QuestionList({ questions }) {
  const [copiedId, setCopiedId] = useState(null);

  const copyText = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }

    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1800);
  };

  const handleCopyAll = () => {
    const formatted = questions
      .map((q, index) => `${index + 1}. [${q.priority}] ${q.text}`)
      .join('\n');
    copyText(formatted, 'all');
  };

  return (
    <section className="sidebar-card" aria-labelledby="questions-heading">
      <div className="sidebar-card-header">
        <div>
          <p className="eyebrow">Follow-Up</p>
          <h2 id="questions-heading" className="sidebar-card-title">
            Client Questions
          </h2>
        </div>
        {questions.length > 0 && (
          <button
            type="button"
            className="btn-link sidebar-copy-all"
            onClick={handleCopyAll}
          >
            {copiedId === 'all' ? 'Copied all' : 'Copy all'}
          </button>
        )}
      </div>

      {questions.length === 0 ? (
        <p className="meta-text">No client questions to follow up on.</p>
      ) : (
        <ol className="compact-question-list">
          {questions.map((question) => (
            <li key={question.id} className="compact-question-item">
              <div className="compact-question-top">
                <span
                  className={`priority-tag priority-${question.priority.toLowerCase()}`}
                >
                  {question.priority}
                </span>
                <button
                  type="button"
                  className="btn-copy-inline"
                  onClick={() => copyText(question.text, question.id)}
                  aria-label={`Copy question: ${question.text}`}
                >
                  {copiedId === question.id ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="compact-question-text">{question.text}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default QuestionList;
