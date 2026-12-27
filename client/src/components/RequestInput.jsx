function RequestInput({
  requestText,
  onRequestChange,
  onAnalyse,
  onLoadSample,
  onBack,
  validationError,
  apiError,
  isLoading,
  onRetry,
}) {
  const wordCount = requestText.trim()
    ? requestText.trim().split(/\s+/).length
    : 0;

  return (
    <section className="request-screen" aria-labelledby="request-heading">
      <div className="request-top-bar">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onBack}
          disabled={isLoading}
        >
          ← Back to Welcome
        </button>
      </div>

      <div className="request-intro">
        <p className="eyebrow">Step 02 · Project Request</p>
        <h1 id="request-heading" className="page-title">
          Let’s understand your project.
        </h1>
        <p className="page-subtitle">
          Paste the client’s raw email, message, or discovery notes below. We’ll
          preserve their exact wording alongside your structured analysis.
        </p>
      </div>

      <div className="request-card">
        <div className="request-card-header">
          <label htmlFor="project-request" className="field-label">
            Client project request
          </label>
          <button
            type="button"
            className="btn-link"
            onClick={onLoadSample}
            disabled={isLoading}
          >
            Load example request
          </button>
        </div>

        <textarea
          id="project-request"
          className="request-textarea"
          value={requestText}
          onChange={(event) => onRequestChange(event.target.value)}
          placeholder="Paste the client's message here — emails, Slack threads, or rough discovery notes all work..."
          rows={12}
          disabled={isLoading}
          aria-busy={isLoading}
        />

        {validationError && (
          <p className="inline-error" role="alert">
            {validationError}
          </p>
        )}

        {apiError && (
          <div className="api-error-box" role="alert">
            <div className="api-error-copy">
              <p className="api-error-title">Could not analyse request</p>
              <p className="api-error-message">{apiError}</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRetry}
              disabled={isLoading}
            >
              Try again
            </button>
          </div>
        )}

        <div className="request-card-footer">
          <span className="meta-text" aria-live="polite">
            {isLoading ? (
              <span className="loading-status">
                <span className="btn-spinner" aria-hidden="true" />
                Analysing your request and checking evidence…
              </span>
            ) : (
              <>
                {wordCount === 0
                  ? 'Ready for input'
                  : `${wordCount} ${wordCount === 1 ? 'word' : 'words'}`}
                {' · '}
                Analysed securely via BriefReady backend
              </>
            )}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onAnalyse}
            disabled={isLoading}
          >
            {isLoading ? 'Analysing…' : 'Analyse Request'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default RequestInput;
