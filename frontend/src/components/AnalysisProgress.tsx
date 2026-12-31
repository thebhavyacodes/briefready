export const LOADING_STAGES = [
  'Preparing your request.',
  'Connecting to the analysis service.',
  'Reviewing project requirements.',
  'Preparing your brief.',
];

function AnalysisProgress({ stageIndex, elapsedSeconds, isWakingUp }: { stageIndex: number; elapsedSeconds: number; isWakingUp: boolean }) {
  const safeIndex = Math.min(Math.max(stageIndex, 0), LOADING_STAGES.length - 1);
  const progressPercent = Math.min(
    ((safeIndex + 0.5) / LOADING_STAGES.length) * 100,
    92
  );

  return (
    <div className="analysis-progress" role="status" aria-live="polite">
      <div className="analysis-progress-head">
        <span className="loading-status">
          <span className="btn-spinner" aria-hidden="true" />
          <strong>{LOADING_STAGES[safeIndex]}</strong>
        </span>
        <span className="progress-elapsed">{elapsedSeconds}s elapsed</span>
      </div>

      <div className="progress-track" aria-hidden="true">
        <div
          className="progress-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <ol className="progress-steps">
        {LOADING_STAGES.map((label, index) => {
          const isDone = index < safeIndex;
          const isActive = index === safeIndex;

          return (
            <li
              key={label}
              className={`progress-step-row ${
                isDone ? 'is-done' : isActive ? 'is-active' : ''
              }`}
            >
              <span className="progress-step-dot" aria-hidden="true">
                {isDone ? '✓' : ''}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      {isWakingUp && (
        <p className="wakeup-notice">
          The analysis server may be waking up from sleep, which can take a
          little longer (up to a minute on the first request). Your text is safe
          — please keep this tab open and avoid clicking again.
        </p>
      )}
    </div>
  );
}

export default AnalysisProgress;
