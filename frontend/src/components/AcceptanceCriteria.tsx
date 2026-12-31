import type { FormEvent } from 'react';
import type { ChecklistItem, CriteriaMap, UpdateCriteria } from '../types';
import { useState } from 'react';
import { generateAcceptanceCriteria } from '../utils/scopeIntelligence';

function AcceptanceCriteria({
  deliverables,
  criteriaByDeliverable,
  onUpdateCriteria,
}: {
  deliverables: ChecklistItem[];
  criteriaByDeliverable: CriteriaMap;
  onUpdateCriteria: UpdateCriteria;
}) {
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});

  const handleToggleCriterion = (deliverableId: string, criterionId: string) => {
    const existing = criteriaByDeliverable[deliverableId] || [];
    const updated = existing.map((item) =>
      item.id === criterionId ? { ...item, done: !item.done } : item
    );
    onUpdateCriteria(deliverableId, updated);
  };

  const handleEditCriterion = (deliverableId: string, criterionId: string, text: string) => {
    const existing = criteriaByDeliverable[deliverableId] || [];
    const updated = existing.map((item) =>
      item.id === criterionId ? { ...item, text } : item
    );
    onUpdateCriteria(deliverableId, updated);
  };

  const handleDeleteCriterion = (deliverableId: string, criterionId: string) => {
    const existing = criteriaByDeliverable[deliverableId] || [];
    const updated = existing.filter((item) => item.id !== criterionId);
    onUpdateCriteria(deliverableId, updated);
  };

  const handleAddCriterion = (event: FormEvent, deliverableId: string) => {
    event.preventDefault();
    const raw = draftInputs[deliverableId] || '';
    const trimmed = raw.trim();
    if (!trimmed) return;

    const existing = criteriaByDeliverable[deliverableId] || [];
    const updated = [
      ...existing,
      {
        id: `ac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        done: false,
      },
    ];
    onUpdateCriteria(deliverableId, updated);
    setDraftInputs((prev) => ({ ...prev, [deliverableId]: '' }));
  };

  const handleGenerateForDeliverable = (deliverable: ChecklistItem) => {
    const generated = generateAcceptanceCriteria(deliverable.text);
    onUpdateCriteria(deliverable.id, generated);
  };

  return (
    <section className="card" aria-labelledby="acceptance-criteria-heading">
      <div className="section-head">
        <div>
          <p className="eyebrow">Quality definition</p>
          <h2 id="acceptance-criteria-heading" className="card-heading">
            Acceptance criteria
          </h2>
          <p className="helper">
            Suggested measurable completion conditions generated from each
            deliverable. Checking criteria does not automatically mark the
            deliverable completed — final sign-off stays with you.
          </p>
        </div>
        <span className="tag">Editable checklist</span>
      </div>

      {deliverables.length === 0 ? (
        <p className="helper">
          Add deliverables in the Project brief above to generate acceptance
          criteria.
        </p>
      ) : (
        <div className="criteria-groups">
          {deliverables.map((deliverable) => {
            const criteria = criteriaByDeliverable[deliverable.id] || [];
            const doneCount = criteria.filter((c) => c.done).length;

            return (
              <div key={deliverable.id} className="criteria-card">
                <div className="criteria-card-head">
                  <div className="criteria-title-wrap">
                    <strong>{deliverable.text || 'Untitled deliverable'}</strong>
                    <span className="helper criteria-count">
                      {criteria.length === 0
                        ? 'No criteria yet'
                        : `${doneCount} of ${criteria.length} criteria checked`}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="text-button criteria-regen"
                    onClick={() => handleGenerateForDeliverable(deliverable)}
                  >
                    {criteria.length === 0
                      ? 'Generate criteria'
                      : 'Reset suggestions'}
                  </button>
                </div>

                {criteria.length > 0 && (
                  <ul className="checklist criteria-list">
                    {criteria.map((criterion) => (
                      <li key={criterion.id} className="checklist-item">
                        <input
                          type="checkbox"
                          checked={criterion.done}
                          onChange={() =>
                            handleToggleCriterion(deliverable.id, criterion.id)
                          }
                          aria-label={`Mark criterion complete: ${criterion.text}`}
                        />
                        <input
                          type="text"
                          className={`checklist-text-input ${
                            criterion.done ? 'is-complete' : ''
                          }`}
                          value={criterion.text}
                          onChange={(event) =>
                            handleEditCriterion(
                              deliverable.id,
                              criterion.id,
                              event.target.value
                            )
                          }
                          aria-label="Edit acceptance criterion"
                        />
                        <button
                          type="button"
                          className="btn-remove"
                          onClick={() =>
                            handleDeleteCriterion(deliverable.id, criterion.id)
                          }
                          aria-label={`Delete criterion: ${criterion.text}`}
                          title="Delete criterion"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form
                  className="deliverable-add-form criteria-add-form"
                  onSubmit={(event) => handleAddCriterion(event, deliverable.id)}
                >
                  <input
                    type="text"
                    value={draftInputs[deliverable.id] || ''}
                    onChange={(event) =>
                      setDraftInputs((prev) => ({
                        ...prev,
                        [deliverable.id]: event.target.value,
                      }))
                    }
                    placeholder="Add a measurable criterion..."
                    aria-label={`Add criterion for ${deliverable.text}`}
                  />
                  <button type="submit" className="button button-sm">
                    Add
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AcceptanceCriteria;
