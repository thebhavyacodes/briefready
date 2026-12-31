import type { MouseEvent } from 'react';
import type { Analysis, ApprovalStatus, Assumption, AssumptionDecisions, CopyText, CriteriaMap, DraftBrief, ScopeComparison } from '../types';
import { useEffect, useRef } from 'react';
import ExportButton from './ExportButton';
import { formatApprovalSummaryPlainText } from '../utils/scopeIntelligence';

function ApprovalPreviewDialog({
  open,
  onClose,
  analysis,
  draftBrief,
  originalRequest,
  criteriaByDeliverable,
  assumptions,
  assumptionDecisions,
  scopeComparison,
  approvalStatus,
  onCopyText,
}: {
  open: boolean;
  onClose: () => void;
  analysis: Analysis | null;
  draftBrief: DraftBrief | null;
  originalRequest: string;
  criteriaByDeliverable: CriteriaMap;
  assumptions: Assumption[];
  assumptionDecisions: AssumptionDecisions;
  scopeComparison: ScopeComparison | null;
  approvalStatus: ApprovalStatus | null;
  onCopyText: CopyText;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  if (!analysis || !draftBrief || !approvalStatus) return null;

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) onClose();
  };

  const handleCopyApproval = () => {
    const text = formatApprovalSummaryPlainText({
      analysis,
      draftBrief,
      criteriaByDeliverable,
      assumptions,
      assumptionDecisions,
      scopeComparison,
      approvalStatus,
    });
    onCopyText(text);
  };

  const confirmed = analysis.confirmed || [];
  const questions = analysis.questions || [];
  const deliverables = draftBrief.deliverables || [];

  return (
    <dialog
      ref={dialogRef}
      className="editorial-dialog approval-dialog"
      aria-labelledby="approval-dialog-title"
      onCancel={onClose}
      onClick={handleBackdropClick}
    >
      <div className="dialog-top">
        <button
          type="button"
          className="quiet"
          onClick={onClose}
          aria-label="Close approval preview"
        >
          Close ×
        </button>
      </div>

      <div className="approval-doc">
        <div className="approval-banner">
          <div>
            <p className="eyebrow">Client review &amp; approval document</p>
            <h2 id="approval-dialog-title" className="approval-title">
              {draftBrief.title || 'Untitled Project Brief'}
            </h2>
          </div>
          <span className={`tag ${approvalStatus.tone}`}>
            {approvalStatus.label}
          </span>
        </div>

        <p className="approval-disclaimer">{approvalStatus.disclaimer}</p>

        <section className="approval-section">
          <h3>Project objective</h3>
          <p>{draftBrief.objective || 'To be confirmed'}</p>
        </section>

        <section className="approval-section">
          <h3>Confirmed scope ({confirmed.length})</h3>
          {confirmed.length === 0 ? (
            <p className="helper">
              No requirements have been explicitly confirmed with supporting
              quotes yet.
            </p>
          ) : (
            <ul className="approval-list">
              {confirmed.map((item) => (
                <li key={item.id}>
                  <strong>{item.title}</strong>
                  {item.quote && (
                    <span className="approval-quote"> — “{item.quote}”</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="approval-section">
          <h3>Deliverables &amp; acceptance criteria ({deliverables.length})</h3>
          {deliverables.length === 0 ? (
            <p className="helper">No deliverables listed yet.</p>
          ) : (
            <div className="approval-deliverables">
              {deliverables.map((deliv) => {
                const criteria = criteriaByDeliverable[deliv.id] || [];
                return (
                  <div key={deliv.id} className="approval-deliv-item">
                    <div className="approval-deliv-head">
                      <strong>{deliv.text}</strong>
                      <span className={`tag ${deliv.done ? 'confirmed' : ''}`}>
                        {deliv.done ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                    {criteria.length > 0 && (
                      <ul className="approval-criteria-list">
                        {criteria.map((c) => (
                          <li key={c.id}>
                            {c.done ? '☑' : '☐'} {c.text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="approval-section">
          <h3>Assumptions requiring confirmation ({assumptions.length})</h3>
          {assumptions.length === 0 ? (
            <p className="helper">No open assumptions to confirm.</p>
          ) : (
            <ul className="approval-list">
              {assumptions.map((item) => {
                const decision = assumptionDecisions[item.id] || 'clarification';
                const label =
                  decision === 'accepted'
                    ? 'Accepted'
                    : decision === 'rejected'
                      ? 'Rejected'
                      : 'Needs clarification';
                const tone =
                  decision === 'accepted'
                    ? 'confirmed'
                    : decision === 'rejected'
                      ? 'missing'
                      : 'unclear';
                return (
                  <li key={item.id} className="approval-assumption-row">
                    <span className={`tag ${tone}`}>{label}</span>
                    <span>
                      <strong>{item.title}:</strong> {item.explanation}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="approval-section">
          <h3>Unresolved questions ({questions.length})</h3>
          {questions.length === 0 ? (
            <p className="helper">No unresolved client questions remain.</p>
          ) : (
            <ol className="approval-questions">
              {questions.map((q) => (
                <li key={q.id}>
                  <span className="approval-q-priority">[{q.priority}]</span>{' '}
                  {q.text}
                </li>
              ))}
            </ol>
          )}
        </section>

        {scopeComparison && (
          <section className="approval-section">
            <h3>Recent scope changes</h3>
            <div className="comparison-metrics">
              <span className="tag">
                Total: {scopeComparison.summary.totalChanges}
              </span>
              <span className="tag confirmed">
                Added: {scopeComparison.summary.added}
              </span>
              <span className="tag unclear">
                Modified: {scopeComparison.summary.modified}
              </span>
              <span className="tag missing">
                Removed: {scopeComparison.summary.removed}
              </span>
            </div>
          </section>
        )}

        <div className="field-pair approval-meta-grid">
          <section className="approval-section">
            <h3>Timeline &amp; budget notes</h3>
            <p>{draftBrief.timelineBudget || 'To be confirmed'}</p>
          </section>
          <section className="approval-section">
            <h3>Scope &amp; boundaries</h3>
            <p>{draftBrief.scopeNotes || 'To be confirmed'}</p>
          </section>
        </div>

        <div className="actions approval-actions">
          <button
            type="button"
            className="button primary"
            onClick={handleCopyApproval}
          >
            Copy approval summary
          </button>

          <ExportButton
            analysis={analysis}
            draftBrief={draftBrief}
            originalRequest={originalRequest}
            acceptanceCriteria={criteriaByDeliverable}
            assumptions={assumptions}
            assumptionDecisions={assumptionDecisions}
            scopeComparison={scopeComparison}
            approvalStatus={approvalStatus}
          />

          <button type="button" className="button" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default ApprovalPreviewDialog;
