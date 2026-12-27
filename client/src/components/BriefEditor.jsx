import { useState } from 'react';

function BriefEditor({ brief, onBriefChange }) {
  const [newDeliverable, setNewDeliverable] = useState('');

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

  return (
    <section className="analysis-section" aria-labelledby="brief-editor-heading">
      <div className="section-header">
        <div>
          <h2 id="brief-editor-heading" className="section-title">
            Editable Draft Brief
          </h2>
          <p className="section-subtitle">
            Refine wording below before sharing or exporting your final brief.
          </p>
        </div>
      </div>

      <div className="brief-sheet">
        <div className="editor-field">
          <label htmlFor="brief-title" className="field-label">
            Project Title
          </label>
          <input
            id="brief-title"
            type="text"
            className="editor-input editor-title-input"
            value={brief.title}
            onChange={(event) => handleFieldChange('title', event.target.value)}
          />
        </div>

        <div className="editor-field">
          <label htmlFor="brief-objective" className="field-label">
            Project Objective
          </label>
          <textarea
            id="brief-objective"
            className="editor-textarea"
            rows={3}
            value={brief.objective}
            onChange={(event) =>
              handleFieldChange('objective', event.target.value)
            }
          />
        </div>

        <div className="editor-field">
          <label htmlFor="brief-scope" className="field-label">
            Scope &amp; Boundaries
          </label>
          <textarea
            id="brief-scope"
            className="editor-textarea"
            rows={3}
            value={brief.scopeNotes}
            onChange={(event) =>
              handleFieldChange('scopeNotes', event.target.value)
            }
          />
        </div>

        <div className="editor-field">
          <label htmlFor="brief-timeline" className="field-label">
            Timeline &amp; Budget Notes
          </label>
          <textarea
            id="brief-timeline"
            className="editor-textarea"
            rows={2}
            value={brief.timelineBudget}
            onChange={(event) =>
              handleFieldChange('timelineBudget', event.target.value)
            }
          />
        </div>

        <div className="deliverables-block">
          <div className="deliverables-header">
            <span className="field-label">Deliverables Checklist</span>
            <span className="meta-text">
              {completedCount} of {brief.deliverables.length} complete
            </span>
          </div>

          <ul className="deliverable-list">
            {brief.deliverables.map((item) => (
              <li key={item.id} className="deliverable-item">
                <input
                  type="checkbox"
                  className="deliverable-checkbox"
                  checked={item.done}
                  onChange={() => handleToggleDeliverable(item.id)}
                  aria-label={`Mark deliverable complete: ${item.text}`}
                />
                <input
                  type="text"
                  className={`deliverable-input ${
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
                  className="btn-icon"
                  onClick={() => handleRemoveDeliverable(item.id)}
                  aria-label={`Remove deliverable: ${item.text}`}
                  title="Remove item"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          <form className="deliverable-add-form" onSubmit={handleAddDeliverable}>
            <input
              type="text"
              className="editor-input"
              value={newDeliverable}
              onChange={(event) => setNewDeliverable(event.target.value)}
              placeholder="Add another deliverable..."
              aria-label="New deliverable"
            />
            <button type="submit" className="btn btn-secondary">
              Add
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default BriefEditor;
