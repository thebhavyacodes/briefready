import type { AnalysisProgressState } from '../types';
import AnalysisProgress from './AnalysisProgress';

function RequestInput({
  requestText,
  onRequestChange,
  onAnalyse,
  onLoadSample,
  onOpenProcessing,
  validationError,
  apiError,
  isLoading,
  loadingStage = 0,
  elapsedSeconds = 0,
  isWakingUp = false,
  onRetry,
}: AnalysisProgressState & {
  requestText: string;
  onRequestChange: (value: string) => void;
  onAnalyse: () => void;
  onLoadSample: () => void;
  onOpenProcessing: () => void;
  validationError: string;
  apiError: string;
  isLoading: boolean;
  onRetry: () => void;
}) {
  const wordCount = requestText.trim()
    ? requestText.trim().split(/\s+/).length
    : 0;

  return (
    <div className="layout request-layout">
      <div className="stack">
        <section className="card" aria-labelledby="request-card-heading">
          <div className="topline request-card-head">
            <div>
              <p className="eyebrow">Client email or note</p>
              <h2 id="request-card-heading" className="card-heading">
                Project request
              </h2>
            </div>
            <button
              type="button"
              className="text-button"
              onClick={onLoadSample}
              disabled={isLoading}
            >
              Load example request
            </button>
          </div>

          <label htmlFor="project-request" className="sr-only">
            Client project request
          </label>
          <textarea
            id="project-request"
            className="request-textarea"
            value={requestText}
            onChange={(event) => onRequestChange(event.target.value)}
            placeholder="Paste the client's message here — emails, Slack threads, or rough discovery notes all work..."
            rows={10}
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
                <p className="api-error-title">Could not analyse request</p>
                <p className="api-error-message">{apiError}</p>
              </div>
              <button
                type="button"
                className="button button-sm"
                onClick={onRetry}
                disabled={isLoading}
              >
                Retry
              </button>
            </div>
          )}

          <div className="request-footer">
            <span className="helper">
              {isLoading
                ? 'Please wait — duplicate submissions are disabled.'
                : wordCount === 0
                  ? 'Exact wording will be preserved for evidence checking.'
                  : `${wordCount} ${wordCount === 1 ? 'word' : 'words'} · Ready to analyse`}
            </span>

            <button
              type="button"
              className="button primary"
              onClick={onAnalyse}
              disabled={isLoading}
              aria-disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span
                    className="btn-spinner btn-spinner-light"
                    aria-hidden="true"
                  />
                  Analysing…
                </>
              ) : (
                'Analyse request →'
              )}
            </button>
          </div>
        </section>
      </div>

      <aside className="stack">
        <section className="card" aria-labelledby="processing-card-heading">
          <h3 id="processing-card-heading" className="card-subheading">
            Processing details
          </h3>
          <p className="helper">Live backend route</p>
          <p className="route-flow route-flow-compact">
            Browser → Express backend → Gemini or OpenRouter
          </p>
          <p className="helper">
            The backend sends the request to Gemini and uses OpenRouter as a
            fallback when configured. API keys stay on the server.
          </p>
          <button
            type="button"
            className="text-button processing-link"
            onClick={onOpenProcessing}
          >
            How it works →
          </button>
        </section>
      </aside>
    </div>
  );
}

export default RequestInput;
