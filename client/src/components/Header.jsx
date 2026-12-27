const STEPS = [
  { id: 'welcome', number: '01', label: 'Welcome' },
  { id: 'request', number: '02', label: 'Request' },
  { id: 'analysis', number: '03', label: 'Analysis' },
];

function Header({ stage, hasAnalysis, onNavigate }) {
  const activeIndex = STEPS.findIndex((step) => step.id === stage);

  const canNavigateTo = (stepId) => {
    if (stepId === 'welcome') return true;
    if (stepId === 'request') return true;
    if (stepId === 'analysis') return hasAnalysis;
    return false;
  };

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button
          type="button"
          className="brand brand-button"
          onClick={() => onNavigate('welcome')}
          aria-label="BriefReady home"
        >
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">BriefReady</span>
          <span className="brand-tag">Editorial Briefs</span>
        </button>

        {stage === 'welcome' ? (
          <span className="header-note">Project Scoping Studio</span>
        ) : (
          <nav className="progress-nav" aria-label="Workflow progress">
            <ol className="progress-list">
              {STEPS.map((step, index) => {
                const isActive = step.id === stage;
                const isComplete = index < activeIndex;
                const isClickable = !isActive && canNavigateTo(step.id);

                return (
                  <li key={step.id} className="progress-item">
                    {index > 0 && (
                      <span className="progress-arrow" aria-hidden="true">
                        →
                      </span>
                    )}
                    {isClickable ? (
                      <button
                        type="button"
                        className={`progress-step ${isComplete ? 'is-complete' : ''}`}
                        onClick={() => onNavigate(step.id)}
                      >
                        <span className="progress-num">{step.number}</span>
                        <span className="progress-label">{step.label}</span>
                      </button>
                    ) : (
                      <span
                        className={`progress-step ${isActive ? 'is-active' : 'is-disabled'}`}
                        aria-current={isActive ? 'step' : undefined}
                      >
                        <span className="progress-num">{step.number}</span>
                        <span className="progress-label">{step.label}</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
      </div>
    </header>
  );
}

export default Header;
