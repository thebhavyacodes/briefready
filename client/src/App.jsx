import { useState } from 'react';
import Header from './components/Header.jsx';
import WelcomePage from './components/WelcomePage.jsx';
import RequestInput from './components/RequestInput.jsx';
import QuestionList from './components/QuestionList.jsx';
import AnalysisPanel from './components/AnalysisPanel.jsx';
import { SAMPLE_REQUEST } from './data/sampleData.js';

const API_URL = 'https://briefready-pqi3.onrender.com/api/analyse';
const PREVIEW_CHAR_LIMIT = 220;

function cloneDraftBrief(brief) {
  return {
    title: brief?.title ?? 'To be confirmed',
    objective: brief?.objective ?? 'To be confirmed',
    scopeNotes: brief?.scopeNotes ?? 'To be confirmed',
    timelineBudget: brief?.timelineBudget ?? 'To be confirmed',
    deliverables: Array.isArray(brief?.deliverables)
      ? brief.deliverables.map((item) => ({ ...item }))
      : [],
  };
}

function isValidAnalysisResponse(data) {
  return Boolean(
    data &&
      typeof data === 'object' &&
      typeof data.summary === 'string' &&
      Array.isArray(data.confirmed) &&
      Array.isArray(data.unclear) &&
      Array.isArray(data.missing) &&
      Array.isArray(data.questions) &&
      data.draftBrief &&
      typeof data.draftBrief === 'object' &&
      Array.isArray(data.draftBrief.deliverables)
  );
}

function getPreviewText(text) {
  if (text.length <= PREVIEW_CHAR_LIMIT) return text;
  const slice = text.slice(0, PREVIEW_CHAR_LIMIT);
  const lastSpace = slice.lastIndexOf(' ');
  return `${lastSpace > 120 ? slice.slice(0, lastSpace) : slice}…`;
}

function App() {
  const [stage, setStage] = useState('welcome');
  const [requestText, setRequestText] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [draftBrief, setDraftBrief] = useState(null);
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRequestExpanded, setIsRequestExpanded] = useState(false);

  const navigateTo = (nextStage) => {
    setStage(nextStage);
    window.scrollTo({ top: 0 });
  };

  const handleRequestChange = (value) => {
    setRequestText(value);
    if (validationError && value.trim()) {
      setValidationError('');
    }
    if (apiError) {
      setApiError('');
    }
  };

  const handleLoadSample = () => {
    setRequestText(SAMPLE_REQUEST);
    setValidationError('');
    setApiError('');
  };

  const handleAnalyse = async () => {
    if (isLoading) return;

    if (!requestText.trim()) {
      setValidationError(
        'Please paste a client request or load the example request before continuing.'
      );
      setApiError('');
      return;
    }

    setValidationError('');
    setApiError('');
    setIsLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rawRequest: requestText }),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        const message =
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : `Analysis failed with status ${response.status}. Please try again.`;
        setApiError(message);
        return;
      }

      if (!isValidAnalysisResponse(data)) {
        setApiError(
          'Received an unexpected response format from the analysis server. Please try again.'
        );
        return;
      }

      // Preserve exact submitted text and clone draftBrief so the original API response is never mutated
      setSubmittedRequest(requestText);
      setAnalysis(data);
      setDraftBrief(cloneDraftBrief(data.draftBrief));
      setIsRequestExpanded(false);
      navigateTo('analysis');
    } catch {
      setApiError(
        'Unable to reach the BriefReady server at http://localhost:3001. Check that the backend server is running and try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const wordCount = submittedRequest.trim()
    ? submittedRequest.trim().split(/\s+/).length
    : 0;

  const isLongRequest = submittedRequest.length > PREVIEW_CHAR_LIMIT;
  const displayedRequest =
    isLongRequest && !isRequestExpanded
      ? getPreviewText(submittedRequest)
      : submittedRequest;

  return (
    <div className="app-shell">
      <Header
        stage={stage}
        hasAnalysis={Boolean(analysis)}
        onNavigate={navigateTo}
      />

      <main className="app-main">
        {stage === 'welcome' && (
          <WelcomePage onStart={() => navigateTo('request')} />
        )}

        {stage === 'request' && (
          <RequestInput
            requestText={requestText}
            onRequestChange={handleRequestChange}
            onAnalyse={handleAnalyse}
            onLoadSample={handleLoadSample}
            onBack={() => navigateTo('welcome')}
            validationError={validationError}
            apiError={apiError}
            isLoading={isLoading}
            onRetry={handleAnalyse}
          />
        )}

        {stage === 'analysis' && analysis && draftBrief && (
          <div className="workspace">
            <aside className="workspace-sidebar" aria-label="Source and follow-up">
              <div className="sidebar-sticky">
                <section
                  className="sidebar-card"
                  aria-labelledby="original-request-heading"
                >
                  <div className="sidebar-card-header">
                    <div>
                      <p className="eyebrow">Source Document</p>
                      <h2 id="original-request-heading" className="sidebar-card-title">
                        Original Request
                      </h2>
                    </div>
                    <span className="meta-text">
                      {wordCount} {wordCount === 1 ? 'word' : 'words'}
                    </span>
                  </div>

                  <div className="source-preview-body">{displayedRequest}</div>

                  {isLongRequest && (
                    <button
                      type="button"
                      className="btn-link source-toggle"
                      aria-expanded={isRequestExpanded}
                      onClick={() => setIsRequestExpanded((prev) => !prev)}
                    >
                      {isRequestExpanded ? 'Collapse request' : 'View full request'}
                    </button>
                  )}
                </section>

                <QuestionList questions={analysis.questions} />
              </div>
            </aside>

            <AnalysisPanel
              analysis={analysis}
              draftBrief={draftBrief}
              originalRequest={submittedRequest}
              onBriefChange={setDraftBrief}
              onBackToRequest={() => navigateTo('request')}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
