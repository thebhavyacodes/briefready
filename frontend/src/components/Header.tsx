function Header({ onGoHome, onOpenProcessing }: { onGoHome: () => void; onOpenProcessing: () => void }) {
  return (
    <header className="site-header">
      <div className="masthead">
        <button
          type="button"
          className="brand brand-button"
          onClick={onGoHome}
          aria-label="BriefReady home"
        >
          <i aria-hidden="true" />
          BriefReady
          <span>Editorial Briefs</span>
        </button>

        <button
          type="button"
          className="quiet privacy"
          onClick={onOpenProcessing}
          aria-label="View how requests are processed"
        >
          <span className="dot" aria-hidden="true" />
          Live AI
          <span aria-hidden="true">ⓘ</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
