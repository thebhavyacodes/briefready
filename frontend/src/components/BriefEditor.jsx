import { useState } from 'react';
import ExportButton from './ExportButton.jsx';
import AcceptanceCriteria from './AcceptanceCriteria.jsx';

function BriefEditor({
  brief,
  onBriefChange,
  analysis,
  originalRequest,
  hasReplyApplied,
  criteriaByDeliverable,
  onUpdateCriteria,
  assumptions,
  assumptionDecisions,
  scopeComparison,
  approvalStatus,
  onPreviewBrief,
  onOpenApproval,
  onOpenReply,
}) {
  const [newDeliverable, setNewDeliverable] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleFieldChange = (field, value) => {
    onBriefChange({
      ...brief,
      [field]: value,
    });
  };

  const handleToggleDeliverable = (id) => {
    const updated = brief.deliverables.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    handleFieldChange('deliverables', updated);
  };

  const handleEditDeliverable = (id, text) => {
    const updated = brief.deliverables.map((item) =>
      item.id === id ? { ...item, text } : item
    );
    handleFieldChange('deliverables', updated);
  };

  const handleRemoveDeliverable = (id) => {
    const updated = brief.deliverables.filter((item) => item.id !== id);
    handleFieldChange('deliverables', updated);
  };

  const handleAddDeliverable = (event) => {
    event.preventDefault();
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;

    const updated = [
      ...brief.deliverables,
      {
        id: `d-${Date.now()}`,
        text: trimmed,
        done: false,
      },
    ];
    handleFieldChange('deliverables', updated);
    setNewDeliverable('');
  };

  const completedCount = brief.deliverables.filter((item) => item.done).length;
  const openItems =
    (analysis?.unclear?.length || 0) + (analysis?.missing?.length || 0);

  return (
    <div className="stage-stack">
      <section className="card editor" aria-label="Brief editor">
        <div className="topline editor-head">
          <h2>Project brief</h2>
          <span
            className={`tag ${
              hasReplyApplied || openItems === 0 ? 'confirmed' : 'unclear'
            }`}
          >
            {hasReplyApplied
              ? 'Client reply applied'
              : openItems === 0
                ? 'Ready to share'
                : 'Review required'}
          </span>
        </div>

        {/* Full-width balanced 2-column brief layout */}
        <div className="brief-grid">
          <div className="brief-col">
            <label className="field" htmlFor="brief-title">
              Project title
              <input
                id="brief-title"
                type="text"
                value={brief.title}
                onChange={(event) =>
                  handleFieldChange('title', event.target.value)
                }
              />
            </label>

            <label className="field" htmlFor="brief-objective">
              Objective
              <textarea
                id="brief-objective"
                rows={2}
                value={brief.objective}
                onChange={(event) =>
                  handleFieldChange('objective', event.target.value)
                }
              />
            </label>

            <div className="field-pair">
              <label className="field" htmlFor="brief-timeline">
                Timeline &amp; budget
                <textarea
                  id="brief-timeline"
                  rows={2}
                  value={brief.timelineBudget}
                  onChange={(event) =>
                    handleFieldChange('timelineBudget', event.target.value)
                  }
                />
              </label>

              <label className="field" htmlFor="brief-scope">
                Scope &amp; boundaries
                <textarea
                  id="brief-scope"
                  rows={2}
                  value={brief.scopeNotes}
                  onChange={(event) =>
                    handleFieldChange('scopeNotes', event.target.value)
                  }
                />
              </label>
            </div>
          </div>

          <div className="deliverables-col">
            <div className="topline deliverables-head">
              <h3 className="card-subheading">What needs to be built</h3>
              <span className="helper deliverables-progress">
                {completedCount} of {brief.deliverables.length} done
              </span>
            </div>

            {brief.deliverables.length === 0 ? (
              <p className="helper">
                No deliverables listed yet. Add items below.
              </p>
            ) : (
              <ul className="checklist">
                {brief.deliverables.map((item) => (
                  <li key={item.id} className="checklist-item">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => handleToggleDeliverable(item.id)}
                      aria-label={`Mark deliverable complete: ${item.text}`}
                    />
                    <input
                      type="text"
                      className={`checklist-text-input ${
                        item.done ? 'is-complete' : ''
                      }`}
                      value={item.text}
                      onChange={(event) =>
                        handleEditDeliverable(item.id, event.target.value)
                      }
                      aria-label="Edit deliverable"
                    />
                    <button
                      type="button"
                      className="btn-remove"
                      onClick={() => handleRemoveDeliverable(item.id)}
                      aria-label={`Remove deliverable: ${item.text}`}
                      title="Remove item"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form
              className="deliverable-add-form"
              onSubmit={handleAddDeliverable}
            >
              <input
                type="text"
                value={newDeliverable}
                onChange={(event) => setNewDeliverable(event.target.value)}
                placeholder="Add another deliverable..."
                aria-label="New deliverable"
              />
              <button type="submit" className="button">
                Add
              </button>
            </form>
          </div>
        </div>

        <div className="actions editor-actions">
          <button
            type="button"
            className="button primary"
            onClick={onOpenApproval}
          >
            Approval preview
          </button>

          <button type="button" className="button" onClick={onPreviewBrief}>
            Copy brief
          </button>

          <ExportButton
            analysis={analysis}
            draftBrief={brief}
            originalRequest={originalRequest}
            acceptanceCriteria={criteriaByDeliverable}
            assumptions={assumptions}
            assumptionDecisions={assumptionDecisions}
            scopeComparison={scopeComparison}
            approvalStatus={approvalStatus}
          />

          <button type="button" className="button" onClick={onOpenReply}>
            Add client reply →
          </button>
        </div>
      </section>

      <div className="accordion-group">
        <div className="accordion-item">
          <button
            type="button"
            className="accordion-trigger"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            <span className="advanced-toggle-label">
              <span className="advanced-chevron" aria-hidden="true">
                {showAdvanced ? '▾' : '▸'}
              </span>
              Advanced Details · Acceptance criteria
            </span>
            <span className="advanced-toggle-hint">
              {brief.deliverables.length}{' '}
              {brief.deliverables.length === 1 ? 'deliverable' : 'deliverables'}
            </span>
          </button>

          {showAdvanced && (
            <div className="accordion-body">
              <AcceptanceCriteria
                deliverables={brief.deliverables}
                criteriaByDeliverable={criteriaByDeliverable}
                onUpdateCriteria={onUpdateCriteria}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BriefEditor;
