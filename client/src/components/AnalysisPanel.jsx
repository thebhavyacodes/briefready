import RequirementChart from './RequirementChart.jsx';
import BriefEditor from './BriefEditor.jsx';
import ExportButton from './ExportButton.jsx';

function AnalysisPanel({
  analysis,
  draftBrief,
  originalRequest,
  onBriefChange,
  onBackToRequest,
}) {
  const showDemoBanner = analysis.isDemoData === true;

  return (
    <div className="analysis-main">
      {showDemoBanner && (
        <div className="demo-banner" role="note">
          <span className="demo-pill">Demo Data</span>
          <p>
            Showing prepared sample analysis data for preview purposes only.
          </p>
        </div>
      )}

      <section className="analysis-section" aria-labelledby="summary-heading">
        <div className="section-header">
          <div>
            <p className="eyebrow">Step 03 · Analysis Overview</p>
            <h1 id="summary-heading" className="section-title-lg">
              Project Analysis
            </h1>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onBackToRequest}
          >
            ← Edit Request
          </button>
        </div>

        <p className="summary-text">{analysis.summary}</p>

        <div className="stat-row">
          <div className="stat-cell stat-cell-confirmed">
            <span className="stat-value">{analysis.confirmed.length}</span>
            <span className="status-badge status-confirmed">Confirmed</span>
          </div>
          <div className="stat-cell stat-cell-unclear">
            <span className="stat-value">{analysis.unclear.length}</span>
            <span className="status-badge status-unclear">Unclear</span>
          </div>
          <div className="stat-cell stat-cell-missing">
            <span className="stat-value">{analysis.missing.length}</span>
            <span className="status-badge status-missing">Missing</span>
          </div>
        </div>
      </section>

      <RequirementChart
        confirmedCount={analysis.confirmed.length}
        unclearCount={analysis.unclear.length}
        missingCount={analysis.missing.length}
        questions={analysis.questions}
      />

      <section className="analysis-section" aria-labelledby="confirmed-heading">
        <div className="section-header">
          <div>
            <h2 id="confirmed-heading" className="section-title">
              Confirmed Requirements
            </h2>
            <p className="section-subtitle">
              Explicitly stated in the client’s original wording.
            </p>
          </div>
          <span className="status-badge status-confirmed">Confirmed</span>
        </div>

        {analysis.confirmed.length === 0 ? (
          <p className="empty-list-note">
            No requirements were explicitly confirmed with supporting quotes in
            this request.
          </p>
        ) : (
          <ul className="finding-list">
            {analysis.confirmed.map((item) => (
              <li key={item.id} className="finding-item finding-confirmed">
                <p className="finding-title">{item.title}</p>
                {item.quote && (
                  <blockquote className="finding-quote">“{item.quote}”</blockquote>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="analysis-section" aria-labelledby="unclear-heading">
        <div className="section-header">
          <div>
            <h2 id="unclear-heading" className="section-title">
              Unclear Requirements
            </h2>
            <p className="section-subtitle">
              Mentioned in the request, but too ambiguous to quote confidently.
            </p>
          </div>
          <span className="status-badge status-unclear">Unclear</span>
        </div>

        {analysis.unclear.length === 0 ? (
          <p className="empty-list-note">
            No ambiguous or conditional requirements were flagged.
          </p>
        ) : (
          <ul className="finding-list">
            {analysis.unclear.map((item) => (
              <li key={item.id} className="finding-item finding-unclear">
                <p className="finding-title">{item.title}</p>
                {item.quote && (
                  <blockquote className="finding-quote">“{item.quote}”</blockquote>
                )}
                <p className="finding-note">{item.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="analysis-section" aria-labelledby="missing-heading">
        <div className="section-header">
          <div>
            <h2 id="missing-heading" className="section-title">
              Missing Information
            </h2>
            <p className="section-subtitle">
              Essential details absent from the client’s message.
            </p>
          </div>
          <span className="status-badge status-missing">Missing</span>
        </div>

        {analysis.missing.length === 0 ? (
          <p className="empty-list-note">
            No missing project details were identified.
          </p>
        ) : (
          <ul className="finding-list">
            {analysis.missing.map((item) => (
              <li key={item.id} className="finding-item finding-missing">
                <p className="finding-title">{item.title}</p>
                <p className="finding-note">{item.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BriefEditor brief={draftBrief} onBriefChange={onBriefChange} />

      <ExportButton
        analysis={analysis}
        draftBrief={draftBrief}
        originalRequest={originalRequest}
      />
    </div>
  );
}

export default AnalysisPanel;
