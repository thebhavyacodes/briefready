import type {
  Analysis, AssumptionDecision, AssumptionDecisions, ChecklistItem, CriteriaMap,
  DraftBrief, Preview, Question, RequirementCounts,
} from './types';
import { useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import WelcomePage from './components/WelcomePage';
import RequestInput from './components/RequestInput';
import SourceCard from './components/SourceCard';
import QuestionList from './components/QuestionList';
import AnalysisPanel from './components/AnalysisPanel';
import BriefEditor from './components/BriefEditor';
import ClientReplyPanel from './components/ClientReplyPanel';
import PreviewDialog from './components/PreviewDialog';
import ApprovalPreviewDialog from './components/ApprovalPreviewDialog';
import {
  computeScopeComparison,
  deriveAssumptionsToVerify,
  generateAcceptanceCriteria,
  computeApprovalStatus,
} from './utils/scopeIntelligence';
import { SAMPLE_REQUEST } from './data/sampleData';

const API_BASE_URL = import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? 'http://localhost:3001' : 'https://briefready-pqi3.onrender.com');
const API_URL = `${API_BASE_URL.replace(/\/+$/, '')}/api/analyse`;
const REQUEST_TIMEOUT_MS = 65000;
const WAKE_UP_NOTICE_SECONDS = 8;

type Stage = 'welcome' | 'request' | 'review' | 'brief' | 'reply';

const WORKFLOW_STEPS = [
  { id: 'request', number: '01', stepText: 'Step 1 of 4', label: 'Request' },
  { id: 'review', number: '02', stepText: 'Step 2 of 4', label: 'Scope review' },
  { id: 'brief', number: '03', stepText: 'Step 3 of 4', label: 'Draft brief' },
  { id: 'reply', number: '04', stepText: 'Step 4 of 4', label: 'Client reply' },
] as const;

const STAGE_SUBTITLES = {
  request: 'Start with the client’s original message or load the example request.',
  review: 'Review what the client confirmed, what needs clarification, and what is missing.',
  brief: 'Edit the brief and check deliverables before copying or exporting a PDF.',
  reply: 'Paste the client’s follow-up reply to re-analyse and compare what changed.',
};

function cloneDraftBrief(brief: DraftBrief): DraftBrief {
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasTextFields(value: unknown, ...fields: string[]) {
  return isRecord(value) && fields.every((field) => typeof value[field] === 'string');
}

function isValidAnalysisResponse(data: unknown): data is Analysis {
  if (!isRecord(data) || !isRecord(data.draftBrief)) return false;
  const brief = data.draftBrief;
  return (
    typeof data.summary === 'string' &&
    typeof data.isDemoData === 'boolean' &&
    Array.isArray(data.confirmed) &&
    data.confirmed.every((item: unknown) => hasTextFields(item, 'id', 'title', 'quote')) &&
    Array.isArray(data.unclear) &&
    data.unclear.every((item: unknown) => hasTextFields(item, 'id', 'title', 'quote', 'reason')) &&
    Array.isArray(data.missing) &&
    data.missing.every((item: unknown) => hasTextFields(item, 'id', 'title', 'reason')) &&
    Array.isArray(data.questions) &&
    data.questions.every((item: unknown) => isRecord(item) &&
      hasTextFields(item, 'id', 'text') &&
      (item.priority === 'High' || item.priority === 'Medium' || item.priority === 'Low') &&
      (item.relatedStatus === 'Unclear' || item.relatedStatus === 'Missing')) &&
    hasTextFields(brief, 'title', 'objective', 'scopeNotes', 'timelineBudget') &&
    Array.isArray(brief.deliverables) &&
    brief.deliverables.every((item: unknown) =>
      isRecord(item) && hasTextFields(item, 'id', 'text') && typeof item.done === 'boolean')
  );
}

function formatBriefPlainText(brief: DraftBrief) {
  const deliverablesText =
    brief.deliverables.length > 0
      ? brief.deliverables
          .map((item) => `${item.done ? '[x]' : '[ ]'} ${item.text}`)
          .join('\n')
      : 'None listed yet.';

  return [
    brief.title,
    `Objective\n${brief.objective}`,
    `Deliverables\n${deliverablesText}`,
    `Timeline & budget notes\n${brief.timelineBudget}`,
    `Scope & boundaries\n${brief.scopeNotes}`,
  ].join('\n\n');
}

function formatQuestionsPlainText(questions: Question[]) {
  return questions
    .map((q, index) => `${index + 1}. [${q.priority}] ${q.text}`)
    .join('\n');
}

function buildInitialCriteriaMap(deliverables: ChecklistItem[]): CriteriaMap {
  const map: CriteriaMap = {};
  for (const item of deliverables) {
    if (item && item.id) {
      map[item.id] = generateAcceptanceCriteria(item.text);
    }
  }
  return map;
}

function App() {
  const [stage, setStage] = useState<Stage>('welcome');
  const [requestText, setRequestText] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [draftBrief, setDraftBrief] = useState<DraftBrief | null>(null);

  // Client reply state & before/after snapshots
  const [replyText, setReplyText] = useState('');
  const [analysedReply, setAnalysedReply] = useState('');
  const [previousAnalysis, setPreviousAnalysis] = useState<Analysis | null>(null);
  const [previousDraft, setPreviousDraft] = useState<DraftBrief | null>(null);
  const [previousCounts, setPreviousCounts] = useState<RequirementCounts | null>(null);

  // Assumptions verification & Acceptance criteria state
  const [assumptionDecisions, setAssumptionDecisions] = useState<AssumptionDecisions>({});
  const [criteriaByDeliverable, setCriteriaByDeliverable] = useState<CriteriaMap>({});
  const [approvalOpen, setApprovalOpen] = useState(false);

  // Loading & error state
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const [replyValidationError, setReplyValidationError] = useState('');
  const [replyApiError, setReplyApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isWakingUp, setIsWakingUp] = useState(false);

  // Synchronous ref guard prevents rapid double-clicks before React re-renders
  const inFlightRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Clean up any in-flight request if component unmounts
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Advance clear loading stage messages and track elapsed time while waiting
  useEffect(() => {
    if (!isLoading) {
      setLoadingStage(0);
      setElapsedSeconds(0);
      setIsWakingUp(false);
      return undefined;
    }

    setLoadingStage(0);
    setElapsedSeconds(0);
    setIsWakingUp(false);

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedSeconds(elapsed);

      if (elapsed >= WAKE_UP_NOTICE_SECONDS) {
        setIsWakingUp(true);
      }

      if (elapsed >= 12) {
        setLoadingStage(3);
      } else if (elapsed >= 5) {
        setLoadingStage(2);
      } else if (elapsed >= 1) {
        setLoadingStage(1);
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [isLoading]);

  // Evidence highlighting, dialog & toast state
  const [highlightedQuote, setHighlightedQuote] = useState('');
  const [highlightNonce, setHighlightNonce] = useState(0);
  const [dialog, setDialog] = useState<Preview | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const announce = (message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
    }, 3200);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      announce('Copied to clipboard');
      return true;
    } catch {
      try {
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(temp);
        if (copied) {
          announce('Copied to clipboard');
          return true;
        }
      } catch {
        // Handled by caller fallback
      }
      announce('Text selected — press Ctrl+C or Command+C to copy.');
      return false;
    }
  };

  const navigateTo = (nextStage: Stage) => {
    if (nextStage !== 'welcome' && nextStage !== 'request' && !analysis) {
      return;
    }
    setStage(nextStage);
    window.scrollTo({ top: 0 });
  };

  const handleRequestChange = (value: string) => {
    setRequestText(value);
    if (validationError && value.trim()) setValidationError('');
    if (apiError) setApiError('');
  };

  const handleLoadSample = () => {
    setRequestText(SAMPLE_REQUEST);
    setValidationError('');
    setApiError('');
  };

  const formatRequestError = (err: unknown) => {
    if (err instanceof Error && err.name === 'AbortError') {
      return 'The analysis request timed out. If the hosted server was waking up, wait a moment and click Retry.';
    }
    if (err instanceof TypeError) {
      return 'Unable to reach the analysis service. Please check your internet connection or wait a moment if the server is waking up, then click Retry.';
    }
    return (
      (err instanceof Error && err.message) ||
      'Unable to complete the analysis right now. Your text has been preserved — please click Retry.'
    );
  };

  const callAnalyseApi = async (rawRequest: string) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    let response: Response;
    let data: unknown;
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawRequest }),
        signal: controller.signal,
      });
      const rawBody = await response.text();
      try {
        data = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        data = null;
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }

    if (!response.ok) {
      const backendMessage =
        isRecord(data) && typeof data.error === 'string' && data.error.trim()
          ? data.error.trim()
          : '';

      if (response.status === 429) {
        throw new Error(
          backendMessage ||
            'The AI service is temporarily busy (rate limit reached). Please wait a moment and click Retry.'
        );
      }

      if (
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504
      ) {
        throw new Error(
          backendMessage ||
            'The analysis service is temporarily unavailable or still waking up. Please try again in a moment.'
        );
      }

      if (response.status >= 500) {
        throw new Error(
          backendMessage ||
            'The server ran into an issue while analysing your request. Your text is preserved — please click Retry.'
        );
      }

      throw new Error(
        backendMessage ||
          `Request could not be processed (status ${response.status}). Please review your input and try again.`
      );
    }

    if (!isValidAnalysisResponse(data)) {
      throw new Error(
        'Received an incomplete or invalid response from the analysis service. Please click Retry.'
      );
    }

    return data;
  };

  const handleAnalyse = async () => {
    if (inFlightRef.current || isLoading) return;

    if (!requestText.trim()) {
      setValidationError(
        'Please paste a client request or load the example request before continuing.'
      );
      setApiError('');
      return;
    }

    inFlightRef.current = true;
    setValidationError('');
    setApiError('');
    setIsLoading(true);

    try {
      const data = await callAnalyseApi(requestText);
      const clonedBrief = cloneDraftBrief(data.draftBrief);
      setSubmittedRequest(requestText);
      setAnalysis(data);
      setDraftBrief(clonedBrief);
      setCriteriaByDeliverable(buildInitialCriteriaMap(clonedBrief.deliverables));
      setAssumptionDecisions({});
      setHighlightedQuote('');
      // Clear any previous reply comparison when starting a fresh initial analysis
      setReplyText('');
      setAnalysedReply('');
      setPreviousAnalysis(data);
      setPreviousDraft(cloneDraftBrief(data.draftBrief));
      setPreviousCounts({
        confirmed: data.confirmed.length,
        unclear: data.unclear.length,
        missing: data.missing.length,
      });
      setReplyValidationError('');
      setReplyApiError('');
      setStage('review');
      window.scrollTo({ top: 0 });
    } catch (err) {
      setApiError(formatRequestError(err));
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  };

  const handleReanalyseWithReply = async () => {
    if (inFlightRef.current || isLoading || !analysis || !draftBrief) return;

    const trimmedReply = replyText.trim();
    if (!trimmedReply) {
      setReplyValidationError(
        'Please paste the client’s reply before re-analysing.'
      );
      setReplyApiError('');
      return;
    }

    inFlightRef.current = true;
    setReplyValidationError('');
    setReplyApiError('');
    setIsLoading(true);

    const combinedRequest = `${submittedRequest}\n\n---\nClient follow-up reply:\n${trimmedReply}`;

    try {
      const data = await callAnalyseApi(combinedRequest);
      const nextBrief = cloneDraftBrief(data.draftBrief);

      setAnalysedReply(trimmedReply);
      setAnalysis(data);
      setDraftBrief(nextBrief);
      setCriteriaByDeliverable((currentCriteria) => {
        const oldDeliverableIds = new Map<string, string[]>();
        for (const { id, text } of draftBrief.deliverables) {
          const key = text.trim().toLowerCase();
          const ids = oldDeliverableIds.get(key) ?? [];
          ids.push(id);
          oldDeliverableIds.set(key, ids);
        }

        const nextCriteria = buildInitialCriteriaMap(nextBrief.deliverables);
        for (const { id, text } of nextBrief.deliverables) {
          const oldId = oldDeliverableIds.get(text.trim().toLowerCase())?.shift();
          const existingCriteria = oldId ? currentCriteria[oldId] : undefined;
          if (existingCriteria) nextCriteria[id] = existingCriteria;
        }
        return nextCriteria;
      });
      setAssumptionDecisions({});
      setHighlightedQuote('');
      announce('Client reply analysed and scope comparison updated');
    } catch (err) {
      setReplyApiError(formatRequestError(err));
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  };

  const handleSelectQuote = (quote: string) => {
    setHighlightedQuote(quote);
    setHighlightNonce((n) => n + 1);
  };

  const handleOpenQuestionsPreview = () => {
    if (!analysis?.questions?.length) return;
    setDialog({
      type: 'preview',
      title: 'Questions for the client',
      content: formatQuestionsPlainText(analysis.questions),
    });
  };

  const handleOpenBriefPreview = () => {
    if (!draftBrief) return;
    setDialog({
      type: 'preview',
      title: 'Preview your brief',
      content: formatBriefPlainText(draftBrief),
    });
  };

  const handleOpenProcessing = () => {
    setDialog({
      type: 'processing',
      title: 'How requests are processed',
    });
  };

  const handleOpenReset = () => {
    setDialog({
      type: 'reset',
      title: 'Reset this session?',
    });
  };

  const handleConfirmReset = () => {
    setRequestText('');
    setSubmittedRequest('');
    setAnalysis(null);
    setDraftBrief(null);
    setReplyText('');
    setAnalysedReply('');
    setPreviousAnalysis(null);
    setPreviousDraft(null);
    setPreviousCounts(null);
    setAssumptionDecisions({});
    setCriteriaByDeliverable({});
    setApprovalOpen(false);
    setValidationError('');
    setApiError('');
    setReplyValidationError('');
    setReplyApiError('');
    setHighlightedQuote('');
    setDialog(null);
    navigateTo('request');
    announce('Session reset');
  };

  const handleAssumptionDecision = (id: string, decision: AssumptionDecision) => {
    setAssumptionDecisions((prev) => ({
      ...prev,
      [id]: decision,
    }));
  };

  const handleUpdateCriteria = (deliverableId: string, updatedList: ChecklistItem[]) => {
    setCriteriaByDeliverable((prev) => ({
      ...prev,
      [deliverableId]: updatedList,
    }));
  };

  const assumptions = analysis ? deriveAssumptionsToVerify(analysis) : [];
  const scopeComparison =
    analysedReply && previousAnalysis && analysis
      ? computeScopeComparison({
          previousAnalysis,
          currentAnalysis: analysis,
          previousDraft,
          currentBrief: draftBrief,
        })
      : null;
  const approvalStatus = analysis
    ? computeApprovalStatus({
        analysis,
        assumptions,
        assumptionDecisions,
      })
    : null;

  const combinedOriginalForPdf = analysedReply
    ? `${submittedRequest}\n\n---\nClient follow-up reply:\n${analysedReply}`
    : submittedRequest;

  const projectHeading =
    stage === 'request'
      ? 'Review a client request'
      : draftBrief?.title || 'Project brief';

  const currentCounts = analysis
    ? {
        confirmed: analysis.confirmed.length,
        unclear: analysis.unclear.length,
        missing: analysis.missing.length,
      }
    : null;

  const activeStepIndex = WORKFLOW_STEPS.findIndex((step) => step.id === stage);
  const activeStep = WORKFLOW_STEPS[activeStepIndex] || WORKFLOW_STEPS[0];
  const prevStep = activeStepIndex > 0 ? WORKFLOW_STEPS[activeStepIndex - 1] : null;
  const nextStep =
    activeStepIndex >= 0 && activeStepIndex < WORKFLOW_STEPS.length - 1
      ? WORKFLOW_STEPS[activeStepIndex + 1]
      : null;

  const eyebrowLabel =
    stage === 'request'
      ? `Project scoping · ${activeStep.stepText}`
      : analysedReply
        ? `Project scoping · ${activeStep.stepText} · Reply analysed`
        : `Project scoping · ${activeStep.stepText}`;

  return (
    <div className="app-shell">
      <Header
        onGoHome={() => navigateTo('welcome')}
        onOpenProcessing={handleOpenProcessing}
      />

      <main className="app-main">
        {stage === 'welcome' ? (
          <WelcomePage onStart={() => navigateTo('request')} />
        ) : (
          <div className="workspace-container">
            <div className="project">
              <div>
                <p className="eyebrow">{eyebrowLabel}</p>
                <h1 className="project-title">{projectHeading}</h1>
                <p className="subtitle">{STAGE_SUBTITLES[stage]}</p>
              </div>

              <div className="project-top-actions">
                {stage === 'request' && !analysis && (
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => navigateTo('welcome')}
                    disabled={isLoading}
                  >
                    ← Welcome
                  </button>
                )}
                {analysis && (
                  <button
                    type="button"
                    className="quiet"
                    onClick={handleOpenReset}
                    disabled={isLoading}
                  >
                    Reset session
                  </button>
                )}
              </div>
            </div>

            <nav className="steps" aria-label="Project workflow">
              {WORKFLOW_STEPS.map((step, index) => {
                const isActive = step.id === stage;
                const isCompleted = Boolean(analysis) && index < activeStepIndex;
                const isLocked = step.id !== 'request' && !analysis;

                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`step ${isCompleted ? 'is-completed' : ''}`}
                    aria-current={isActive ? 'step' : undefined}
                    disabled={isLocked || isLoading}
                    title={
                      isLocked
                        ? 'Analyse a client request first to unlock this stage'
                        : `Go to ${step.stepText}: ${step.label}`
                    }
                    onClick={() => navigateTo(step.id)}
                  >
                    <span className="step-idx" aria-hidden="true">
                      {step.number}
                    </span>
                    <span className="step-label">{step.label}</span>
                  </button>
                );
              })}
            </nav>

            {stage === 'request' && (
              <RequestInput
                requestText={requestText}
                onRequestChange={handleRequestChange}
                onAnalyse={handleAnalyse}
                onLoadSample={handleLoadSample}
                onOpenProcessing={handleOpenProcessing}
                validationError={validationError}
                apiError={apiError}
                isLoading={isLoading}
                loadingStage={loadingStage}
                elapsedSeconds={elapsedSeconds}
                isWakingUp={isWakingUp}
                onRetry={handleAnalyse}
              />
            )}

            {stage === 'review' && analysis && (
              <AnalysisPanel
                analysis={analysis}
                originalRequest={submittedRequest}
                analysedReply={analysedReply}
                highlightedQuote={highlightedQuote}
                highlightNonce={highlightNonce}
                assumptions={assumptions}
                assumptionDecisions={assumptionDecisions}
                onAssumptionDecision={handleAssumptionDecision}
                onSelectQuote={handleSelectQuote}
                onCopySingle={copyToClipboard}
                onPreviewAllQuestions={handleOpenQuestionsPreview}
                onOpenBrief={() => navigateTo('brief')}
              />
            )}

            {stage === 'brief' && analysis && draftBrief && (
              <div className="stage-stack">
                <BriefEditor
                  brief={draftBrief}
                  onBriefChange={setDraftBrief}
                  analysis={analysis}
                  originalRequest={combinedOriginalForPdf}
                  hasReplyApplied={Boolean(analysedReply)}
                  criteriaByDeliverable={criteriaByDeliverable}
                  onUpdateCriteria={handleUpdateCriteria}
                  assumptions={assumptions}
                  assumptionDecisions={assumptionDecisions}
                  scopeComparison={scopeComparison}
                  approvalStatus={approvalStatus}
                  onPreviewBrief={handleOpenBriefPreview}
                  onOpenApproval={() => setApprovalOpen(true)}
                  onOpenReply={() => navigateTo('reply')}
                />

                <SourceCard
                  originalRequest={submittedRequest}
                  clientReply={analysedReply}
                  highlightedQuote={highlightedQuote}
                  highlightNonce={highlightNonce}
                />
              </div>
            )}

            {stage === 'reply' && analysis && draftBrief && (
              <ClientReplyPanel
                originalRequest={submittedRequest}
                analysedReply={analysedReply}
                replyText={replyText}
                onReplyChange={(value) => {
                  setReplyText(value);
                  if (replyValidationError && value.trim()) {
                    setReplyValidationError('');
                  }
                  if (replyApiError) setReplyApiError('');
                }}
                onReanalyse={handleReanalyseWithReply}
                onOpenQuestions={handleOpenQuestionsPreview}
                onViewBrief={() => navigateTo('brief')}
                openQuestionCount={analysis.questions.length}
                previousDraft={previousDraft}
                currentBrief={draftBrief}
                previousCounts={previousCounts}
                currentCounts={currentCounts}
                scopeComparison={scopeComparison}
                highlightedQuote={highlightedQuote}
                highlightNonce={highlightNonce}
                isLoading={isLoading}
                loadingStage={loadingStage}
                elapsedSeconds={elapsedSeconds}
                isWakingUp={isWakingUp}
                validationError={replyValidationError}
                apiError={replyApiError}
              />
            )}

            {stage !== 'request' && analysis && (
              <nav className="stage-nav" aria-label="Stage navigation">
                <div>
                  {prevStep && (
                    <button
                      type="button"
                      className="button"
                      disabled={isLoading}
                      onClick={() => navigateTo(prevStep.id)}
                    >
                      ← {prevStep.number} {prevStep.label}
                    </button>
                  )}
                </div>

                <span className="stage-nav-status">{activeStep.stepText}</span>

                <div>
                  {nextStep ? (
                    <button
                      type="button"
                      className="button primary"
                      disabled={isLoading}
                      onClick={() => navigateTo(nextStep.id)}
                    >
                      {nextStep.number} {nextStep.label} →
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="button"
                      disabled={isLoading}
                      onClick={() => navigateTo('review')}
                    >
                      Back to Scope review →
                    </button>
                  )}
                </div>
              </nav>
            )}
          </div>
        )}
      </main>

      <PreviewDialog
        dialog={dialog}
        onClose={() => setDialog(null)}
        onCopyText={copyToClipboard}
        onConfirmReset={handleConfirmReset}
      />

      <ApprovalPreviewDialog
        open={approvalOpen}
        onClose={() => setApprovalOpen(false)}
        analysis={analysis}
        draftBrief={draftBrief}
        originalRequest={combinedOriginalForPdf}
        criteriaByDeliverable={criteriaByDeliverable}
        assumptions={assumptions}
        assumptionDecisions={assumptionDecisions}
        scopeComparison={scopeComparison}
        approvalStatus={approvalStatus}
        onCopyText={copyToClipboard}
      />

      <div id="toast" role="status" aria-live="polite">
        {toastMessage}
      </div>
    </div>
  );
}

export default App;
