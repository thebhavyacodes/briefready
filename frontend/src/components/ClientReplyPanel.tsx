import type { AnalysisProgressState, DraftBrief, RequirementCounts, ScopeComparison } from '../types';
import { useState } from 'react';
import SourceCard from './SourceCard';
import AnalysisProgress from './AnalysisProgress';

const CATEGORY_META = {
  added: { label: 'Added', tone: 'confirmed' },
  modified: { label: 'Modified', tone: 'unclear' },
  removed: { label: 'Removed', tone: 'missing' },
  unchanged: { label: 'Unchanged', tone: '' },
};

function ChangeRow({ title, before, after }: { title: string; before?: string; after?: string }) {
  const unchanged = String(before || '').trim() === String(after || '').trim();
  return (
    <div className="change">
      <div className="change-header">
        <strong>{title}</strong>
        <span className={`tag ${unchanged ? '' : 'confirmed'}`}>
          {unchanged ? 'Unchanged' : 'Updated'}
        </span>
      </div>
      <div className="change-cell change-before">
        <small>Before</small>
        <p>{before || 'To be confirmed'}</p>
      </div>
      <div className="change-cell change-after">
        <small>After</small>
        <p>{after || 'To be confirmed'}</p>
      </div>
    </div>
  );
}

function ClientReplyPanel({
  originalRequest,
  analysedReply,
  replyText,
  onReplyChange,
  onReanalyse,
  onOpenQuestions,
  onViewBrief,
  openQuestionCount,
  previousDraft,
  currentBrief,
  previousCounts,
  currentCounts,
  scopeComparison,
  highlightedQuote,
  highlightNonce,
  isLoading,
  loadingStage = 0,
  elapsedSeconds = 0,
  isWakingUp = false,
  validationError,
  apiError,
}: AnalysisProgressState & {
  originalRequest: string;
  analysedReply: string;
  replyText: string;
  onReplyChange: (value: string) => void;
  onReanalyse: () => void;
  onOpenQuestions: () => void;
  onViewBrief: () => void;
  openQuestionCount: number;
  previousDraft: DraftBrief | null;
  currentBrief: DraftBrief;
  previousCounts: RequirementCounts | null;
  currentCounts: RequirementCounts | null;
  scopeComparison: ScopeComparison | null;
  highlightedQuote: string;
  highlightNonce: number;
  isLoading: boolean;
  validationError: string;
  apiError: string;
}) {
  const [changeFilter, setChangeFilter] = useState('changes');
  const [openSection, setOpenSection] = useState('');
  const hasAppliedReply = Boolean(analysedReply && previousDraft);

  const toggleSection = (id: string) => {
    setOpenSection((current) => (current === id ? '' : id));
  };

  const prevDeliverablesSummary = previousDraft
    ? previousDraft.deliverables.length > 0
      ? previousDraft.deliverables.map((d) => `• ${d.text}`).join('\n')
      : 'None listed'
    : '';

  const nextDeliverablesSummary =
    currentBrief.deliverables.length > 0
      ? currentBrief.deliverables.map((d) => `• ${d.text}`).join('\n')
      : 'None listed';

  const visibleItems = scopeComparison
    ? changeFilter === 'all'
      ? scopeComparison.items
      : changeFilter === 'changes'
        ? scopeComparison.items.filter((item) => item.category !== 'unchanged')
        : scopeComparison.items.filter((item) => item.category === changeFilter)
    : [];

  return (
    <div className="stage-stack">
      {/* Band 1: Balanced two-column row (Reply Input + Source Document) */}
      <div className="grid-2-balanced reply-top-grid">
        <section className="card" aria-labelledby="reply-editor-heading">
          <div className="section-head">
            <h2 id="reply-editor-heading" className="card-heading">
              Add a client reply
            </h2>
            {openQuestionCount > 0 && (
              <button
                type="button"
                className="text-button"
                onClick={onOpenQuestions}
                disabled={isLoading}
              >
                View {openQuestionCount} open{' '}
                {openQuestionCount === 1 ? 'question' : 'questions'} →
              </button>
            )}
          </div>

          <p className="helper reply-intro">
            Paste the client’s response to update your brief and compare what
            changed.
          </p>

          <label htmlFor="client-reply-input" className="sr-only">
            Client’s reply message
          </label>
          <textarea
            id="client-reply-input"
            rows={5}
            value={replyText}
            onChange={(event) => onReplyChange(event.target.value)}
            placeholder="Paste the client's follow-up message here..."
            disabled={isLoading}
            aria-busy={isLoading}
          />

          {validationError && (
            <p className="inline-error" role="alert">
              {validationError}
            </p>
          )}

          {isLoading && (
            <AnalysisProgress
              stageIndex={loadingStage}
              elapsedSeconds={elapsedSeconds}
              isWakingUp={isWakingUp}
            />
          )}

          {apiError && !isLoading && (
            <div className="api-error-box" role="alert">
              <div className="api-error-copy">
                <p className="api-error-title">Could not analyse reply</p>
                <p className="api-error-message">{apiError}</p>
              </div>
              <button
                type="button"
                className="button button-sm"
                onClick={onReanalyse}
                disabled={isLoading}
              >
                Retry
              </button>
            </div>
          )}

          <div className="actions reply-actions">
            <button
              type="button"
              className="button primary"
              onClick={onReanalyse}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span
                    className="btn-spinner btn-spinner-light"
                    aria-hidden="true"
                  />
                  Re-analysing…
                </>
              ) : hasAppliedReply ? (
                'Re-analyse reply →'
              ) : (
                'Analyse with client reply →'
              )}
            </button>
            {hasAppliedReply && (
              <button
                type="button"
                className="button"
                onClick={onViewBrief}
                disabled={isLoading}
              >
                Open updated brief →
              </button>
            )}
          </div>
        </section>

        <SourceCard
          originalRequest={originalRequest}
          clientReply={analysedReply}
          highlightedQuote={highlightedQuote}
          highlightNonce={highlightNonce}
        />
      </div>

      {/* Band 2: Concise full-width scope change summary */}
      {hasAppliedReply && scopeComparison && (
        <>
          <section className="card" aria-labelledby="scope-intelligence-heading">
            <div className="section-head">
              <div>
                <h2 id="scope-intelligence-heading" className="card-heading">
                  Scope change summary
                </h2>
              </div>
              <span className="tag confirmed">Reply analysed</span>
            </div>

            <div className="change-stats-grid" aria-label="Change counts">
              <div className="change-stat">
                <b>{scopeComparison.summary.totalChanges}</b>
                <span>Total changes</span>
              </div>
              <div className="change-stat is-added">
                <b>{scopeComparison.summary.added}</b>
                <span>New requirements</span>
              </div>
              <div className="change-stat is-modified">
                <b>{scopeComparison.summary.modified}</b>
                <span>Modified</span>
              </div>
              <div className="change-stat is-removed">
                <b>{scopeComparison.summary.removed}</b>
                <span>Removed</span>
              </div>
            </div>

            {previousCounts && currentCounts && (
              <div className="comparison-metrics">
                <span className="tag confirmed">
                  Confirmed: {previousCounts.confirmed} →{' '}
                  {currentCounts.confirmed}
                </span>
                <span className="tag unclear">
                  Unclear: {previousCounts.unclear} → {currentCounts.unclear}
                </span>
                <span className="tag missing">
                  Missing: {previousCounts.missing} → {currentCounts.missing}
                </span>
              </div>
            )}
          </section>

          {/* Band 3: 3 independent full-width Advanced Details sections */}
          <section className="advanced-wrap" aria-label="Advanced Details">
            <p className="advanced-group-label">Advanced Details</p>

            <div className="accordion-group">
              {/* A. Potential Impact Review */}
              <div className="accordion-item">
                <button
                  type="button"
                  className="accordion-trigger"
                  aria-expanded={openSection === 'impact'}
                  onClick={() => toggleSection('impact')}
                >
                  <span className="advanced-toggle-label">
                    <span className="advanced-chevron" aria-hidden="true">
                      {openSection === 'impact' ? '▾' : '▸'}
                    </span>
                    Potential impact review
                  </span>
                  <span className="advanced-toggle-hint">
                    Scope, timeline, budget, deliverables &amp; complexity
                  </span>
                </button>

                {openSection === 'impact' && (
                  <div className="accordion-body">
                    <p className="helper accordion-note">
                      Qualitative signals only — no costs or deadlines are
                      invented.
                    </p>
                    <div className="impact-grid">
                      {scopeComparison.impacts.map((impact) => (
                        <div key={impact.area} className="impact-card">
                          <div className="impact-card-head">
                            <strong>{impact.area}</strong>
                            <span
                              className={`tag ${
                                impact.level === 'Potential increase' ||
                                impact.level === 'Review required'
                                  ? 'missing'
                                  : impact.level === 'Updated'
                                    ? 'unclear'
                                    : ''
                              }`}
                            >
                              {impact.level}
                            </span>
                          </div>
                          <p className="finding-reason">{impact.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* B. Detailed Requirement Changes */}
              <div className="accordion-item">
                <button
                  type="button"
                  className="accordion-trigger"
                  aria-expanded={openSection === 'changes'}
                  onClick={() => toggleSection('changes')}
                >
                  <span className="advanced-toggle-label">
                    <span className="advanced-chevron" aria-hidden="true">
                      {openSection === 'changes' ? '▾' : '▸'}
                    </span>
                    Requirement changes &amp; follow-up questions
                  </span>
                  <span className="advanced-toggle-hint">
                    {scopeComparison.summary.totalChanges} changed · Filter by
                    type
                  </span>
                </button>

                {openSection === 'changes' && (
                  <div className="accordion-body">
                    <div className="topline change-filter-bar">
                      <div
                        className="filter-pills"
                        role="tablist"
                        aria-label="Filter requirement changes"
                      >
                        {[
                          { id: 'changes', label: `Changes (${scopeComparison.summary.totalChanges})` },
                          { id: 'added', label: `Added (${scopeComparison.summary.added})` },
                          { id: 'modified', label: `Modified (${scopeComparison.summary.modified})` },
                          { id: 'removed', label: `Removed (${scopeComparison.summary.removed})` },
                          { id: 'unchanged', label: `Unchanged (${scopeComparison.summary.unchanged})` },
                          { id: 'all', label: 'All' },
                        ].map((pill) => (
                          <button
                            key={pill.id}
                            type="button"
                            role="tab"
                            aria-selected={changeFilter === pill.id}
                            className={`filter-pill ${
                              changeFilter === pill.id ? 'is-active' : ''
                            }`}
                            onClick={() => setChangeFilter(pill.id)}
                          >
                            {pill.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {visibleItems.length === 0 ? (
                      <p className="helper">
                        No requirements fall under this filter.
                      </p>
                    ) : (
                      <div className="changes-list">
                        {visibleItems.map((item) => {
                          const meta = CATEGORY_META[item.category] || {
                            label: item.category,
                            tone: '',
                          };
                          return (
                            <div key={item.id} className="change">
                              <div className="change-header">
                                <strong>{item.name}</strong>
                                <span className={`tag ${meta.tone}`}>
                                  {meta.label}
                                </span>
                              </div>
                              <div className="change-cell change-before">
                                <small>Previous version</small>
                                <p>{item.previousVersion}</p>
                              </div>
                              <div
                                className={`change-cell ${
                                  item.category === 'added' ||
                                  item.category === 'modified'
                                    ? 'change-after'
                                    : ''
                                }`}
                              >
                                <small>Updated version</small>
                                <p>{item.updatedVersion}</p>
                              </div>
                              <p className="change-impact-note">
                                <strong>Potential impact:</strong> {item.impact}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {scopeComparison.clarificationQuestions.length > 0 && (
                      <div className="impact-block">
                        <h3 className="card-subheading">
                          Questions to confirm before accepting changes
                        </h3>
                        <ol className="clarify-list">
                          {scopeComparison.clarificationQuestions.map((qText) => (
                            <li key={qText}>{qText}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* C. Brief Before / After Diff */}
              <div className="accordion-item">
                <button
                  type="button"
                  className="accordion-trigger"
                  aria-expanded={openSection === 'diff'}
                  onClick={() => toggleSection('diff')}
                >
                  <span className="advanced-toggle-label">
                    <span className="advanced-chevron" aria-hidden="true">
                      {openSection === 'diff' ? '▾' : '▸'}
                    </span>
                    Brief comparison (before &amp; after)
                  </span>
                  <span className="advanced-toggle-hint">
                    Title, objective, timeline, scope &amp; deliverables
                  </span>
                </button>

                {openSection === 'diff' && previousDraft && (
                  <div className="accordion-body">
                    <div className="changes-list">
                      <ChangeRow
                        title="Project title"
                        before={previousDraft.title}
                        after={currentBrief.title}
                      />
                      <ChangeRow
                        title="Objective"
                        before={previousDraft.objective}
                        after={currentBrief.objective}
                      />
                      <ChangeRow
                        title="Timeline & budget notes"
                        before={previousDraft.timelineBudget}
                        after={currentBrief.timelineBudget}
                      />
                      <ChangeRow
                        title="Scope & boundaries"
                        before={previousDraft.scopeNotes}
                        after={currentBrief.scopeNotes}
                      />
                      <ChangeRow
                        title="Deliverables"
                        before={prevDeliverablesSummary}
                        after={nextDeliverablesSummary}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default ClientReplyPanel;
