import type { Assumption, AssumptionDecisions, AssumptionDecision } from '../types';
const DECISION_OPTIONS = [
  { value: 'accepted', label: 'Accepted', tone: 'confirmed' },
  { value: 'clarification', label: 'Needs clarification', tone: 'unclear' },
  { value: 'rejected', label: 'Rejected', tone: 'missing' },
] as const;

function AssumptionsCard({ assumptions, decisions, onDecisionChange }: {
  assumptions: Assumption[];
  decisions: AssumptionDecisions;
  onDecisionChange: (id: string, decision: AssumptionDecision) => void;
}) {
  const acceptedCount = assumptions.filter(
    (item) => decisions[item.id] === 'accepted'
  ).length;
  const rejectedCount = assumptions.filter(
    (item) => decisions[item.id] === 'rejected'
  ).length;
  const pendingCount = assumptions.length - acceptedCount - rejectedCount;

  return (
    <section className="card" aria-labelledby="assumptions-heading">
      <div className="section-head">
        <div>
          <p className="eyebrow">Verification checklist</p>
          <h2 id="assumptions-heading" className="card-heading">
            Assumptions to verify
          </h2>
          <p className="helper">
            Inferred, ambiguous, or missing details are never treated as
            confirmed client decisions. Mark each item as you review with your
            client.
          </p>
        </div>
        {assumptions.length > 0 && (
          <span className={`tag ${pendingCount === 0 ? 'confirmed' : 'unclear'}`}>
            {pendingCount} pending review
          </span>
        )}
      </div>

      {assumptions.length === 0 ? (
        <p className="helper">
          No open assumptions or missing items require verification right now.
        </p>
      ) : (
        <ul className="assumptions-list">
          {assumptions.map((item) => {
            const currentDecision = decisions[item.id] || 'clarification';

            return (
              <li key={item.id} className="assumption-row">
                <div className="assumption-copy">
                  <div className="assumption-head">
                    <span
                      className={`tag ${
                        item.category === 'Inferred'
                          ? 'inferred'
                          : item.category === 'Missing'
                            ? 'missing'
                            : 'unclear'
                      }`}
                    >
                      {item.category}
                    </span>
                    <strong>{item.title}</strong>
                  </div>

                  {item.basis && (
                    <p className="assumption-basis">{item.basis}</p>
                  )}
                  <p className="finding-reason">{item.explanation}</p>
                </div>

                <div
                  className="decision-toggle"
                  role="group"
                  aria-label={`Verification status for ${item.title}`}
                >
                  {DECISION_OPTIONS.map((option) => {
                    const isSelected = currentDecision === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        className={`decision-btn ${
                          isSelected ? `is-selected is-${option.tone}` : ''
                        }`}
                        aria-pressed={isSelected}
                        onClick={() => onDecisionChange(item.id, option.value)}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default AssumptionsCard;
