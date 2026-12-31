function WelcomePage({ onStart }: { onStart: () => void }) {
  return (
    <section className="welcome-screen" aria-labelledby="welcome-heading">
      <div className="welcome-hero">
        <p className="eyebrow">BriefHinge · Project Scoping</p>
        <h1 id="welcome-heading" className="welcome-title">
          A clearer start to every project.
        </h1>
        <p className="welcome-subtitle">
          Organise client expectations, define project scope and identify what
          needs clarification before work begins.
        </p>

        <div className="welcome-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={onStart}
          >
            Let’s get started →
          </button>
          <span className="meta-text">
            No account required · Ready in seconds
          </span>
        </div>
      </div>

      <section
        className="how-it-works"
        aria-labelledby="how-it-works-heading"
      >
        <div className="how-it-works-header">
          <p className="eyebrow">How It Works</p>
          <h2 id="how-it-works-heading" className="section-title">
            Three clear steps from initial conversation to ready brief.
          </h2>
        </div>

        <ol className="steps-grid">
          <li className="step-card">
            <span className="step-number">01</span>
            <h3 className="step-title">Share your request</h3>
            <p className="step-desc">
              Paste a client email, message, or project note in their original
              words to preserve every detail.
            </p>
          </li>

          <li className="step-card">
            <span className="step-number">02</span>
            <h3 className="step-title">Review the analysis</h3>
            <p className="step-desc">
              Explore structured requirements, open questions, and helpful
              details to confirm together with your client.
            </p>
          </li>

          <li className="step-card">
            <span className="step-number">03</span>
            <h3 className="step-title">Build your brief</h3>
            <p className="step-desc">
              Refine scope, objectives, and deliverables inside an editable
              document ready to share and export as a PDF.
            </p>
          </li>
        </ol>
      </section>
    </section>
  );
}

export default WelcomePage;
