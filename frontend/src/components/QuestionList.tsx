import type { CopyText, Question } from '../types';
import { useState } from 'react';

const TOP_VISIBLE_COUNT = 3;
const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

function QuestionList({ questions, onCopySingle, onPreviewAll }: { questions: Question[]; onCopySingle: CopyText; onPreviewAll: () => void }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const sortedQuestions = [...questions].sort((a, b) => {
    const rankA = PRIORITY_ORDER[a.priority] ?? 3;
    const rankB = PRIORITY_ORDER[b.priority] ?? 3;
    return rankA - rankB;
  });

  const hasExtra = sortedQuestions.length > TOP_VISIBLE_COUNT;
  const visibleQuestions =
    hasExtra && !showAll
      ? sortedQuestions.slice(0, TOP_VISIBLE_COUNT)
      : sortedQuestions;
  const hiddenCount = sortedQuestions.length - TOP_VISIBLE_COUNT;

  const handleSingleCopy = async (question: Question) => {
    const ok = await onCopySingle(question.text);
    if (ok) {
      setCopiedId(question.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === question.id ? null : current));
      }, 1800);
    }
  };

  return (
    <section className="card" aria-labelledby="questions-heading">
      <div className="topline">
        <h2 id="questions-heading" className="card-heading">
          What is still unclear
        </h2>
        {sortedQuestions.length > 0 && (
          <span className="helper source-wordcount">
            {sortedQuestions.length}
          </span>
        )}
      </div>

      {sortedQuestions.length === 0 ? (
        <p className="helper">No open questions right now.</p>
      ) : (
        <>
          <ol className="questions">
            {visibleQuestions.map((question, index) => (
              <li key={question.id} className="question">
                <span className="rank" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="question-body">
                  <strong>{question.text}</strong>
                  <div className="question-meta">
                    <span
                      className={`priority-tag priority-${String(
                        question.priority || 'medium'
                      ).toLowerCase()}`}
                    >
                      {question.priority}
                    </span>
                    <button
                      type="button"
                      className="btn-copy-inline"
                      onClick={() => handleSingleCopy(question)}
                      aria-label={`Copy question: ${question.text}`}
                    >
                      {copiedId === question.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div className="questions-footer">
            {hasExtra && (
              <button
                type="button"
                className="text-button"
                aria-expanded={showAll}
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll
                  ? 'Show top 3 only'
                  : `Show ${hiddenCount} more ${
                      hiddenCount === 1 ? 'question' : 'questions'
                    }`}
              </button>
            )}

            <button
              type="button"
              className="text-button question-copy"
              onClick={onPreviewAll}
            >
              Copy all questions →
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default QuestionList;
