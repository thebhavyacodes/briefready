import type {
  Analysis, ApprovalStatus, Assumption, AssumptionDecisions, ChangeCategory,
  ChecklistItem, CriteriaMap, DraftBrief, RequirementStatus, ScopeChange, ScopeComparison,
} from '../types';

interface RequirementSnapshot {
  key: string;
  status: RequirementStatus;
  statusLabel: string;
  title: string;
  quote: string;
  reason: string;
}

/**
 * Frontend-only intelligence helpers derived strictly from validated analysis
 * and user-edited draft brief state.
 *
 * Never fabricates costs, deadlines, client decisions, or probability scores.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'our',
  'will', 'should', 'need', 'needs', 'must', 'have', 'has', 'are', 'was',
  'were', 'not', 'but', 'can', 'could', 'may', 'might', 'about', 'more',
  'some', 'any', 'all', 'one', 'two', 'new', 'site', 'page', 'project',
]);

function tokenise(text: string) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function normalise(text: string) {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function similarityScore(a: string, b: string) {
  const normA = normalise(a);
  const normB = normalise(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const setA = new Set(tokenise(normA));
  const setB = new Set(tokenise(normB));
  if (setA.size === 0 || setB.size === 0) return 0;

  let overlap = 0;
  for (const token of setA) {
    if (setB.has(token)) overlap += 1;
  }
  return (2 * overlap) / (setA.size + setB.size);
}

function flattenAnalysisItems(analysis: Analysis): RequirementSnapshot[] {
  if (!analysis || typeof analysis !== 'object') return [];
  const confirmed = (analysis.confirmed || []).map((item): RequirementSnapshot => ({
    key: item.id,
    status: 'confirmed',
    statusLabel: 'Confirmed',
    title: item.title || '',
    quote: item.quote || '',
    reason: '',
  }));
  const unclear = (analysis.unclear || []).map((item): RequirementSnapshot => ({
    key: item.id,
    status: 'unclear',
    statusLabel: 'Unclear',
    title: item.title || '',
    quote: item.quote || '',
    reason: item.reason || '',
  }));
  const missing = (analysis.missing || []).map((item): RequirementSnapshot => ({
    key: item.id,
    status: 'missing',
    statusLabel: 'Missing',
    title: item.title || '',
    quote: '',
    reason: item.reason || '',
  }));
  return [...confirmed, ...unclear, ...missing];
}

function formatRequirementSnapshot(item: RequirementSnapshot | null) {
  if (!item) return 'Not present';
  const parts = [`[${item.statusLabel}] ${item.title}`];
  if (item.quote) parts.push(`"${item.quote}"`);
  if (item.reason) parts.push(item.reason);
  return parts.join(' — ');
}

function inferItemImpact(category: ChangeCategory, prevItem: RequirementSnapshot | null, nextItem: RequirementSnapshot | null) {
  const combined = `${prevItem?.title || ''} ${nextItem?.title || ''} ${nextItem?.quote || ''} ${nextItem?.reason || ''}`.toLowerCase();
  const isComplexTech =
    /payment|checkout|stripe|booking|reservation|login|auth|account|portal|database|api|integration|cms|admin|dashboard|ecommerce|e-commerce|subscription|notification/.test(
      combined
    );
  const isTimelineRelated = /deadline|launch|date|timeline|week|month|asap|urgent|schedule|autumn|monday/.test(
    combined
  );
  const isBudgetRelated = /budget|cost|price|pricing|quote|fee|investment|funding/.test(
    combined
  );

  if (category === 'added') {
    if (nextItem?.status === 'confirmed' && isComplexTech) {
      return 'Expands scope and technical complexity. Review effort, timeline, and budget before committing.';
    }
    if (nextItem?.status === 'confirmed') {
      return 'Adds to project scope and deliverables. Confirm timeline and budget impact before approval.';
    }
    return 'Newly surfaced item requiring clarification. Impact needs review.';
  }

  if (category === 'removed') {
    if (prevItem?.status === 'missing' || prevItem?.status === 'unclear') {
      return 'Previously open item no longer flagged. Confirm whether resolved or deferred.';
    }
    return 'Previously listed requirement no longer present. Verify removal with client; may reduce effort.';
  }

  if (category === 'modified') {
    if (prevItem?.status !== 'confirmed' && nextItem?.status === 'confirmed') {
      if (isTimelineRelated) {
        return 'Clarifies timeline expectation. Review schedule feasibility before confirming delivery date.';
      }
      if (isBudgetRelated) {
        return 'Clarifies budget context. Confirm alignment with deliverable scope.';
      }
      return 'Moved from uncertain/missing to confirmed. Reduces scoping ambiguity.';
    }
    if (prevItem?.status === 'confirmed' && nextItem?.status !== 'confirmed') {
      return 'Previously confirmed item now appears uncertain or missing. Impact needs review.';
    }
    return 'Wording or details changed. Review affected scope and deliverables.';
  }

  return 'No scope change detected.';
}

/**
 * Compares previous vs. updated analysis objects and drafts without fabricating
 * costs or deadlines. Uses conservative token matching to detect modified items.
 */
export function computeScopeComparison({
  previousAnalysis,
  currentAnalysis,
  previousDraft,
  currentBrief,
}: {
  previousAnalysis: Analysis;
  currentAnalysis: Analysis;
  previousDraft: DraftBrief | null;
  currentBrief: DraftBrief | null;
}): ScopeComparison | null {
  if (!previousAnalysis || !currentAnalysis) {
    return null;
  }

  const prevItems = flattenAnalysisItems(previousAnalysis);
  const currItems = flattenAnalysisItems(currentAnalysis);
  const usedPrevIndexes = new Set<number>();
  const exactMatches = currItems.map((curr) => {
    const index = prevItems.findIndex((prev, prevIndex) =>
      !usedPrevIndexes.has(prevIndex) &&
      normalise(prev.title) === normalise(curr.title)
    );
    if (index !== -1) usedPrevIndexes.add(index);
    return index;
  });

  const items: ScopeChange[] = [];

  for (const [currentIndex, curr] of currItems.entries()) {
    let bestIndex = exactMatches[currentIndex];
    if (bestIndex === -1) {
      let bestScore = 0;
      prevItems.forEach((prev, idx) => {
        if (usedPrevIndexes.has(idx)) return;
        const score = similarityScore(prev.title, curr.title);
        if (score > bestScore) {
          bestScore = score;
          bestIndex = idx;
        }
      });
      if (bestScore < 0.55) bestIndex = -1;
    }

    if (bestIndex !== -1) {
      const prev = prevItems[bestIndex];
      usedPrevIndexes.add(bestIndex);

      const statusChanged = prev.status !== curr.status;
      const quoteChanged = normalise(prev.quote) !== normalise(curr.quote);
      const titleChanged = normalise(prev.title) !== normalise(curr.title);
      const reasonChanged = normalise(prev.reason) !== normalise(curr.reason);

      const category =
        statusChanged || quoteChanged || titleChanged || reasonChanged
          ? 'modified'
          : 'unchanged';

      items.push({
        id: `sc-m-${curr.key}-${prev.key}`,
        name: curr.title || prev.title,
        category,
        previousVersion: formatRequirementSnapshot(prev),
        updatedVersion: formatRequirementSnapshot(curr),
        impact: inferItemImpact(category, prev, curr),
        fromStatus: prev.status,
        toStatus: curr.status,
      });
    } else {
      items.push({
        id: `sc-a-${curr.key}`,
        name: curr.title,
        category: 'added',
        previousVersion: 'Not in previous brief',
        updatedVersion: formatRequirementSnapshot(curr),
        impact: inferItemImpact('added', null, curr),
        fromStatus: null,
        toStatus: curr.status,
      });
    }
  }

  prevItems.forEach((prev, idx) => {
    if (!usedPrevIndexes.has(idx)) {
      items.push({
        id: `sc-r-${prev.key}`,
        name: prev.title,
        category: 'removed',
        previousVersion: formatRequirementSnapshot(prev),
        updatedVersion: 'Not present in updated analysis',
        impact: inferItemImpact('removed', prev, null),
        fromStatus: prev.status,
        toStatus: null,
      });
    }
  });

  const added = items.filter((item) => item.category === 'added');
  const modified = items.filter((item) => item.category === 'modified');
  const removed = items.filter((item) => item.category === 'removed');
  const unchanged = items.filter((item) => item.category === 'unchanged');

  const addedConfirmed = added.filter((item) => item.toStatus === 'confirmed');
  const removedConfirmed = removed.filter((item) => item.fromStatus === 'confirmed');
  const prevDelivCount = previousDraft?.deliverables?.length || 0;
  const currDelivCount = currentBrief?.deliverables?.length || 0;
  const delivDiff = currDelivCount - prevDelivCount;

  const techText = [...added, ...modified]
    .map((item) => `${item.name} ${item.updatedVersion}`)
    .join(' ')
    .toLowerCase();
  const hasTechComplexitySignal =
    /payment|checkout|booking|login|auth|account|portal|database|api|integration|cms|admin|ecommerce|e-commerce|subscription|automation/.test(
      techText
    );

  const timelineChanged =
    String(previousDraft?.timelineBudget || '').trim() !==
    String(currentBrief?.timelineBudget || '').trim();

  const impacts = [
    {
      area: 'Project scope',
      level:
        addedConfirmed.length > 0 || removedConfirmed.length > 0
          ? 'Review required'
          : added.length + modified.length + removed.length > 0
            ? 'Updated'
            : 'No change',
      note:
        addedConfirmed.length > 0
          ? `${addedConfirmed.length} newly confirmed ${
              addedConfirmed.length === 1 ? 'requirement' : 'requirements'
            } added. Confirm inclusion in the current phase.`
          : removedConfirmed.length > 0
            ? `${removedConfirmed.length} previously confirmed ${
                removedConfirmed.length === 1 ? 'requirement is' : 'requirements are'
              } no longer listed. Verify before dropping.`
            : added.length + modified.length > 0
              ? 'Existing scope wording or clarity shifted. Review updated details carefully.'
              : 'No scope changes identified between revisions.',
    },
    {
      area: 'Timeline',
      level:
        addedConfirmed.length > 0 || timelineChanged
          ? 'Impact needs review'
          : 'Impact needs review',
      note: timelineChanged
        ? 'Timeline notes changed after the client reply. Re-check feasibility before committing to dates (no schedule estimate invented).'
        : addedConfirmed.length > 0
          ? 'Additional confirmed items may affect schedule. Impact needs review before confirming dates.'
          : 'Impact needs review — confirm target dates directly with the team and client.',
    },
    {
      area: 'Budget',
      level:
        addedConfirmed.length > 0 ? 'Impact needs review' : 'Impact needs review',
      note:
        addedConfirmed.length > 0
          ? 'New confirmed requirements may affect cost. Do not quote a change until effort is scoped.'
          : 'Impact needs review — no cost or fee figures are generated automatically.',
    },
    {
      area: 'Deliverables',
      level: delivDiff !== 0 ? 'Updated' : 'Unchanged count',
      note:
        delivDiff > 0
          ? `Deliverable count increased from ${prevDelivCount} to ${currDelivCount}. Review acceptance criteria for new items.`
          : delivDiff < 0
            ? `Deliverable count changed from ${prevDelivCount} to ${currDelivCount}. Confirm intentional removals.`
            : `Deliverable count remains ${currDelivCount}. Check wording for subtle edits.`,
    },
    {
      area: 'Technical complexity',
      level: hasTechComplexitySignal ? 'Potential increase' : 'Impact needs review',
      note: hasTechComplexitySignal
        ? 'New or updated items mention functional integrations, accounts, payments, booking, or content tooling. Assess engineering effort before approving.'
        : 'Impact needs review — confirm technical architecture and third-party needs with the development team.',
    },
  ];

  // Clarification questions triggered by added/modified unclear or missing items
  const clarificationQuestions = [];
  if (addedConfirmed.length > 0) {
    clarificationQuestions.push(
      `Should the ${addedConfirmed.length} newly added confirmed ${
        addedConfirmed.length === 1 ? 'requirement' : 'requirements'
      } be included in the current phase, or scheduled for a later phase?`
    );
  }
  if (removedConfirmed.length > 0) {
    clarificationQuestions.push(
      `Are the ${removedConfirmed.length} previously confirmed ${
        removedConfirmed.length === 1 ? 'item' : 'items'
      } intentionally removed from scope?`
    );
  }
  if (hasTechComplexitySignal) {
    clarificationQuestions.push(
      'Are there existing tools, accounts, or preferred providers for the newly mentioned functional features?'
    );
  }
  // Include top open questions from the updated analysis itself (max 3 extra)
  const openQuestions = Array.isArray(currentAnalysis.questions)
    ? currentAnalysis.questions.slice(0, 3).map((q) => q.text)
    : [];
  for (const qText of openQuestions) {
    if (qText && !clarificationQuestions.includes(qText)) {
      clarificationQuestions.push(qText);
    }
  }

  return {
    summary: {
      totalChanges: added.length + modified.length + removed.length,
      added: added.length,
      modified: modified.length,
      removed: removed.length,
      unchanged: unchanged.length,
    },
    items,
    impacts,
    clarificationQuestions,
  };
}

/**
 * Maps requirement clarity cleanly into qualitative confidence labels
 * and builds editable "Assumptions to verify" items strictly from real analysis data.
 */
export function getConfidenceMeta(state: RequirementStatus | 'inferred') {
  if (state === 'confirmed') {
    return {
      label: 'High · Verified quote',
      detail: 'Directly supported by client wording verified on the server.',
      tone: 'confirmed',
    };
  }
  if (state === 'inferred') {
    return {
      label: 'Inferred · Verify',
      detail: 'Derived from tentative wording or context — not an explicit client decision.',
      tone: 'inferred',
    };
  }
  if (state === 'unclear') {
    return {
      label: 'Low–Moderate · Ambiguous',
      detail: 'Mentioned in the request, but open to interpretation until clarified.',
      tone: 'unclear',
    };
  }
  return {
    label: 'Not specified',
    detail: 'Absent from the client request — do not assume a default.',
    tone: 'missing',
  };
}

export function deriveAssumptionsToVerify(analysis: Analysis): Assumption[] {
  if (!analysis || typeof analysis !== 'object') return [];

  const assumptions: Assumption[] = [];

  // 1. Flag tentative/conditional phrases or subjective scope inside "unclear"
  (analysis.unclear || []).forEach((item) => {
    const qLower = String(item.quote || '').toLowerCase();
    const isConditional =
      /maybe|possibly|might|later|if possible|eventually|thinking|hope|nice to have/.test(
        qLower
      );

    assumptions.push({
      id: `asm-${item.id}`,
      category: isConditional ? 'Inferred' : 'Uncertain',
      title: item.title,
      basis: item.quote ? `“${item.quote}”` : '',
      explanation: isConditional
        ? `Treated as deferred / non-committed because the client used tentative wording. ${item.reason || ''}`.trim()
        : `Cannot be treated as finalised scope yet. ${item.reason || ''}`.trim(),
    });
  });

  // 2. Flag critical missing decisions that teams often mistakenly assume
  (analysis.missing || []).forEach((item) => {
    assumptions.push({
      id: `asm-${item.id}`,
      category: 'Missing',
      title: item.title,
      basis: '',
      explanation:
        item.reason ||
        'Not mentioned by the client. Confirm directly rather than assuming a typical industry default.',
    });
  });

  return assumptions;
}

/**
 * Generates measurable, editable acceptance criteria suggestions for a deliverable.
 * Never marks criteria or the parent deliverable as completed automatically.
 */
export function generateAcceptanceCriteria(deliverableText: string): ChecklistItem[] {
  const text = String(deliverableText || '').trim();
  const lower = text.toLowerCase();
  const criteria: string[] = [];

  const pushUnique = (line: string) => {
    if (!criteria.includes(line)) criteria.push(line);
  };

  if (/mobile|responsive|phone|tablet/.test(lower)) {
    pushUnique('Layout adapts cleanly on mobile (390px), tablet, and desktop viewports.');
    pushUnique('Primary navigation is usable with touch controls without horizontal scrolling.');
    pushUnique('Text remains legible and images fit within the viewport without cropping or overflow.');
  }

  if (/\b(?:forms?|submissions?|submit(?:s|ted|ting)?)\b/.test(lower)) {
    pushUnique('Required fields validate before submission and display clear inline error messages.');
    pushUnique('Valid submissions display confirmation feedback.');
  }

  if (/\binbox\b/.test(lower)) {
    pushUnique('Valid submissions arrive in the specified inbox.');
  }

  if (/menu|price|pricing|product|catalog|catalogue|list|service/.test(lower)) {
    pushUnique('All approved items, descriptions, and current prices display accurately.');
    pushUnique('Content hierarchy makes categories and key details scannable on mobile and desktop.');
  }

  if (/location|hour|map|direction|address|shop|store/.test(lower)) {
    pushUnique('Exact address, opening hours, and contact details are verified for every listed location.');
    pushUnique('Map or directions links open the correct destination for each location.');
  }

  if (/book|booking|appointment|payment|checkout|order|pre-order|stripe/.test(lower)) {
    pushUnique('Complete user flow from selection to confirmation works without errors.');
    pushUnique('Error, cancellation, and confirmation states are clearly communicated to the user.');
  }

  if (/\bseo\b/.test(lower)) {
    pushUnique('Page titles, meta descriptions, and semantic headings are reviewed before launch.');
  }

  if (/\b(?:accessib(?:le|ility)|wcag)\b/.test(lower)) {
    pushUnique('Interactive controls are keyboard accessible with clear focus states.');
  }

  if (/page|website|site|design|home|landing/.test(lower) && criteria.length < 3) {
    pushUnique('Approved copy, brand logo, and visual assets are placed consistently across sections.');
    pushUnique('All internal navigation links and call-to-action buttons route to the intended target.');
    pushUnique('Layout passes visual review on both desktop and mobile browsers.');
  }

  if (criteria.length === 0) {
    pushUnique(`All agreed requirements for “${text || 'this deliverable'}” are implemented as specified.`);
    pushUnique('Edge cases and empty/error states are reviewed prior to client sign-off.');
    pushUnique('Deliverable is tested and confirmed ready for review by the project owner.');
  }

  return criteria.map((line, index) => ({
    id: `ac-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    text: line,
    done: false,
  }));
}

/**
 * Computes honest approval readiness status without ever claiming client approval.
 */
export function computeApprovalStatus({
  analysis,
  assumptions = [],
  assumptionDecisions = {},
}: {
  analysis: Analysis;
  assumptions?: Assumption[];
  assumptionDecisions?: AssumptionDecisions;
}): ApprovalStatus {
  const openQuestions = analysis?.questions?.length || 0;
  const unresolvedAssumptions = assumptions.filter((a) => {
    const decision = assumptionDecisions[a.id];
    return !decision || decision === 'clarification';
  }).length;

  const isReady = openQuestions === 0 && unresolvedAssumptions === 0;

  return {
    label: isReady ? 'Ready for Approval' : 'Pending Review',
    tone: isReady ? 'confirmed' : 'unclear',
    openQuestions,
    unresolvedAssumptions,
    disclaimer:
      'Review and approval document only. No client approval has been recorded until the client explicitly confirms.',
  };
}

export function formatApprovalSummaryPlainText({
  analysis,
  draftBrief,
  criteriaByDeliverable = {},
  assumptions = [],
  assumptionDecisions = {},
  scopeComparison = null,
  approvalStatus,
}: {
  analysis: Analysis;
  draftBrief: DraftBrief;
  criteriaByDeliverable?: CriteriaMap;
  assumptions?: Assumption[];
  assumptionDecisions?: AssumptionDecisions;
  scopeComparison?: ScopeComparison | null;
  approvalStatus?: ApprovalStatus | null;
}) {
  const statusLabel = approvalStatus?.label || 'Pending Review';
  const confirmedLines =
    (analysis?.confirmed || []).length > 0
      ? analysis.confirmed
          .map((item) => `- ${item.title}${item.quote ? ` (“${item.quote}”)` : ''}`)
          .join('\n')
      : 'None explicitly confirmed yet.';

  const assumptionLines =
    assumptions.length > 0
      ? assumptions
          .map((a) => {
            const decision = assumptionDecisions[a.id] || 'clarification';
            const decisionLabel =
              decision === 'accepted'
                ? 'Accepted'
                : decision === 'rejected'
                  ? 'Rejected'
                  : 'Needs clarification';
            return `- [${decisionLabel}] (${a.category}) ${a.title}: ${a.explanation}`;
          })
          .join('\n')
      : 'No open assumptions recorded.';

  const questionLines =
    (analysis?.questions || []).length > 0
      ? analysis.questions
          .map((q, i) => `${i + 1}. [${q.priority}] ${q.text}`)
          .join('\n')
      : 'No unresolved client questions.';

  const deliverableLines =
    (draftBrief?.deliverables || []).length > 0
      ? draftBrief.deliverables
          .map((d) => {
            const criteria = criteriaByDeliverable[d.id] || [];
            const header = `${d.done ? '[x]' : '[ ]'} ${d.text}`;
            if (criteria.length === 0) return header;
            const cLines = criteria
              .map((c) => `    ${c.done ? '[x]' : '[ ]'} ${c.text}`)
              .join('\n');
            return `${header}\n${cLines}`;
          })
          .join('\n')
      : 'No deliverables listed yet.';

  const scopeChangeBlock = scopeComparison
    ? `\nScope changes summary\nAdded: ${scopeComparison.summary.added} | Modified: ${scopeComparison.summary.modified} | Removed: ${scopeComparison.summary.removed}\n`
    : '';

  return [
    `CLIENT APPROVAL SUMMARY — ${statusLabel.toUpperCase()}`,
    `Notice: Review document only. Client approval has NOT been recorded.`,
    `Project: ${draftBrief?.title || 'Untitled project'}`,
    `Objective\n${draftBrief?.objective || 'To be confirmed'}`,
    `Confirmed scope\n${confirmedLines}`,
    `Deliverables & acceptance criteria\n${deliverableLines}`,
    `Assumptions requiring confirmation\n${assumptionLines}`,
    `Unresolved questions\n${questionLines}`,
    `${scopeChangeBlock}Timeline & budget notes\n${draftBrief?.timelineBudget || 'To be confirmed'}`,
    `Scope & boundaries\n${draftBrief?.scopeNotes || 'To be confirmed'}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
