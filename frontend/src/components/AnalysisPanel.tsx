import type { Analysis, Assumption, AssumptionDecision, AssumptionDecisions, CopyText } from '../types';
import { useState } from 'react';
import SourceCard from './SourceCard';
import QuestionList from './QuestionList';
import RequirementChart from './RequirementChart';
import AssumptionsCard from './AssumptionsCard';
import { getConfidenceMeta } from '../utils/scopeIntelligence';

function AnalysisPanel({
  analysis,
  originalRequest,
  analysedReply,
  highlightedQuote,
  highlightNonce,
  assumptions,
  assumptionDecisions,
  onAssumptionDecision,
  onSelectQuote,
  onCopySingle,
  onPreviewAllQuestions,
  onOpenBrief,
}: {
  analysis: Analysis;
  originalRequest: string;
  analysedReply: string;
  highlightedQuote: string;
  highlightNonce: number;
  assumptions: Assumption[];
  assumptionDecisions: AssumptionDecisions;
  onAssumptionDecision: (id: string, decision: AssumptionDecision) => void;
  onSelectQuote: (quote: string) => void;
  onCopySingle: CopyText;
  onPreviewAllQuestions: () => void;
  onOpenBrief: () => void;
}) {
  const [openSection, setOpenSection] = useState('');

  const toggleSection = (id: string) => {
    setOpenSection((current) => (current === id ? '' : id));
  };

  const showDemoBanner = analysis.isDemoData === true;
  const confirmed = analysis.confirmed || [];
  const unclear = analysis.unclear || [];
  const missing = analysis.missing || [];
  const questions = analysis.questions || [];

  const allFindings = [
    ...confirmed.map((item) => ({
      ...item,
      reason: '',
      tagClass: 'confirmed',
      state: 'confirmed',
      label: 'Confirmed',
      confidence: getConfidenceMeta('confirmed'),
    })),
    ...unclear.map((item) => {
      const qLower = String(item.quote || '').toLowerCase();
      const isConditional =
        /maybe|possibly|might|later|if possible|eventually|thinking|hope|nice to have/.test(
          qLower
        );
      return {
        ...item,
        state: 'unclear',
        label: isConditional ? 'Inferred' : 'Uncertain',
        tagClass: isConditional ? 'inferred' : 'unclear',
        confidence: getConfidenceMeta(isConditional ? 'inferred' : 'unclear'),
      };
    }),
    ...missing.map((item) => ({
      ...item,
      quote: '',
      tagClass: 'missing',
      state: 'missing',
      label: 'Missing',
      confidence: getConfidenceMeta('missing'),
    })),
  ];

  const openDecisionsCount = unclear.length + missing.length;
  const isReady = openDecisionsCount === 0;

  return (
    <div className="stage-stack">
      {showDemoBanner && (
        <div className="demo-banner" role="note">
          <span className="tag missing">Demo Data</span>
          <p>Showing sample preview data only.</p>
        </div>
      )}

      {/* Band 1: Full-width Readiness bar + compact inline counts */}
      <div className={`readiness ${isReady ? 'is-ready' : ''}`}>
        <div className="readiness-body">
          <strong>
            {isReady ? 'Ready for next step' : 'Needs a few answers first'}
          </strong>
          <span>
            {isReady
              ? 'Everything looks clear — open the draft brief to edit or export.'
              : `${openDecisionsCount} ${
                  openDecisionsCount === 1 ? 'detail needs' : 'details need'
                } clarification before committing to scope or timing.`}
          </span>
        </div>

        <div className="readiness-stats" aria-label="Scope counts">
          <span className="tag confirmed">{confirmed.length} Confirmed</span>
          <span className="tag unclear">{unclear.length} Unclear</span>
          <span className="tag missing">{missing.length} Missing</span>
        </div>

        <button
          type="button"
          className="button primary"
          onClick={onOpenBrief}
        >
          Open draft brief →
        </button>
      </div>

      {/* Band 2: Original Request + Project Summary */}
<div className="grid-2-balanced">
  <SourceCard
    originalRequest={originalRequest}
    clientReply={analysedReply}
    highlightedQuote={highlightedQuote}
    highlightNonce={highlightNonce}
    showHint
  />

  <section className="card" aria-labelledby="summary-heading">
    <div className="section-head">
      <h2 id="summary-heading" className="card-heading">
        Project summary
      </h2>
    </div>
    <p className="summary-text">{analysis.summary}</p>
  </section>
</div>

{/* Band 3: What is Unclear + What Needs to Be Built */}
<div className="grid-2-balanced">
  <QuestionList
    questions={questions}
    onCopySingle={onCopySingle}
    onPreviewAll={onPreviewAllQuestions}
  />

  <section className="card" aria-labelledby="build-heading">
    <div className="section-head">
      <h2 id="build-heading" className="card-heading">
        What needs to be built
      </h2>
      {confirmed.length > 0 && (
        <span className="tag confirmed">{confirmed.length} confirmed</span>
      )}
    </div>

    {confirmed.length === 0 ? (
      <p className="helper">
        No confirmed requirements yet. Review the open questions above.
      </p>
    ) : (
      <ul className="simple-build-list">
        {confirmed.map((item) => (
          <li key={item.id} className="simple-build-item">
            <span className="simple-build-dot" aria-hidden="true" />
            <div className="simple-build-copy">
              <strong>{item.title}</strong>
              {item.quote && (
                <button
                  type="button"
                  className="evidence simple-quote-link"
                  onClick={() => onSelectQuote(item.quote)}
                >
                  “{item.quote}”
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    )}
  </section>
</div>

      {/* Band 4: Full-width Advanced Details split into 3 clean expandable sections */}
      <section className="advanced-wrap" aria-label="Advanced Details">
        <p className="advanced-group-label">Advanced Details</p>

        <div className="accordion-group">
          {/* A. Full Requirements Review */}
          <div className="accordion-item">
            <button
              type="button"
              className="accordion-trigger"
              aria-expanded={openSection === 'requirements'}
              onClick={() => toggleSection('requirements')}
            >
              <span className="advanced-toggle-label">
                <span className="advanced-chevron" aria-hidden="true">
                  {openSection === 'requirements' ? '▾' : '▸'}
                </span>
                Requirements &amp; confidence review
              </span>
              <span className="advanced-toggle-hint">
                {allFindings.length} items · Evidence &amp; clarity labels
              </span>
            </button>

            {openSection === 'requirements' && (
              <div className="accordion-body">
                <div className="clarity-legend" aria-label="Clarity categories">
                  <span className="tag confirmed">Confirmed · Explicit quote</span>
                  <span className="tag inferred">Inferred · Tentative</span>
                  <span className="tag unclear">Uncertain · Ambiguous</span>
                  <span className="tag missing">Missing · Not stated</span>
                </div>

                {allFindings.length === 0 ? (
                  <p className="helper">
                    No requirements were extracted from this request.
                  </p>
                ) : (
                  <ul className="review-table">
                    {allFindings.map((item) => (
                      <li key={item.id} className="finding">
                        <span className={`tag ${item.tagClass || item.state}`}>
                          {item.label}
                        </span>
                        <div className="finding-main">
                          <strong>{item.title}</strong>
                          <span
                            className={`confidence-pill confidence-${item.confidence.tone}`}
                            title={item.confidence.detail}
                          >
                            {item.confidence.label}
                          </span>
                          {item.reason && (
                            <p className="finding-reason">{item.reason}</p>
                          )}
                        </div>
                        {item.quote ? (
                          <button
                            type="button"
                            className="evidence"
                            onClick={() => onSelectQuote(item.quote)}
                          >
                            “{item.quote}”
                          </button>
                        ) : (
                          <span className="muted">Not stated in request</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* B. Assumptions to Verify */}
          <div className="accordion-item">
            <button
              type="button"
              className="accordion-trigger"
              aria-expanded={openSection === 'assumptions'}
              onClick={() => toggleSection('assumptions')}
            >
              <span className="advanced-toggle-label">
                <span className="advanced-chevron" aria-hidden="true">
                  {openSection === 'assumptions' ? '▾' : '▸'}
                </span>
                Assumptions to verify
              </span>
              <span className="advanced-toggle-hint">
                {assumptions.length}{' '}
                {assumptions.length === 1 ? 'item' : 'items'} · Accept, clarify
                or reject
              </span>
            </button>

            {openSection === 'assumptions' && (
              <div className="accordion-body">
                <AssumptionsCard
                  assumptions={assumptions}
                  decisions={assumptionDecisions}
                  onDecisionChange={onAssumptionDecision}
                />
              </div>
            )}
          </div>

          {/* C. Requirement Breakdown Charts */}
          <div className="accordion-item">
            <button
              type="button"
              className="accordion-trigger"
              aria-expanded={openSection === 'charts'}
              onClick={() => toggleSection('charts')}
            >
              <span className="advanced-toggle-label">
                <span className="advanced-chevron" aria-hidden="true">
                  {openSection === 'charts' ? '▾' : '▸'}
                </span>
                Requirement breakdown charts
              </span>
              <span className="advanced-toggle-hint">
                Status distribution &amp; question priorities
              </span>
            </button>

            {openSection === 'charts' && (
              <div className="accordion-body">
                <RequirementChart
                  confirmedCount={confirmed.length}
                  unclearCount={unclear.length}
                  missingCount={missing.length}
                  questions={questions}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default AnalysisPanel;
