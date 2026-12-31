const UNRESOLVED_FALLBACK = 'To be confirmed';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function cleanString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normaliseForComparison(text: string) {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function hasVerbatimEvidence(quote: string, normalisedRequest: string) {
  const cleanedQuote = cleanString(quote);
  if (!cleanedQuote || cleanedQuote.length < 3) {
    return false;
  }

  const normalisedQuote = normaliseForComparison(cleanedQuote);
  if (!normalisedQuote) {
    return false;
  }

  return normalisedRequest.includes(normalisedQuote);
}

function normalisePriority(value: unknown): 'High' | 'Medium' | 'Low' {
  const cleaned = cleanString(value).toLowerCase();
  if (cleaned === 'high') return 'High';
  if (cleaned === 'medium') return 'Medium';
  if (cleaned === 'low') return 'Low';
  return 'Medium';
}

function normaliseRelatedStatus(value: unknown): 'Unclear' | 'Missing' {
  const cleaned = cleanString(value).toLowerCase();
  if (cleaned === 'unclear') return 'Unclear';
  if (cleaned === 'missing') return 'Missing';
  return 'Missing';
}

interface AnalysisStructure {
  summary: string;
  confirmed: unknown[];
  unclear: unknown[];
  missing: unknown[];
  questions: unknown[];
  draftBrief: {
    title: string;
    objective: string;
    scopeNotes: string;
    timelineBudget: string;
    deliverables: unknown[];
  };
}

function assertRequiredStructure(rawAnalysis: unknown): asserts rawAnalysis is AnalysisStructure {
  if (!isPlainObject(rawAnalysis)) {
    throw new Error('Analysis response must be a JSON object.');
  }

  if (typeof rawAnalysis.summary !== 'string' || !rawAnalysis.summary.trim()) {
    throw new Error('Analysis response is missing a valid summary string.');
  }

  for (const key of ['confirmed', 'unclear', 'missing', 'questions']) {
    if (!Array.isArray(rawAnalysis[key])) {
      throw new Error(`Analysis response is missing the "${key}" array.`);
    }
  }

  if (!isPlainObject(rawAnalysis.draftBrief)) {
    throw new Error('Analysis response is missing the "draftBrief" object.');
  }

  for (const field of ['title', 'objective', 'scopeNotes', 'timelineBudget']) {
    if (typeof rawAnalysis.draftBrief[field] !== 'string') {
      throw new Error(
        `Analysis response is missing string field "draftBrief.${field}".`
      );
    }
  }

  if (!Array.isArray(rawAnalysis.draftBrief.deliverables)) {
    throw new Error(
      'Analysis response is missing the "draftBrief.deliverables" array.'
    );
  }
}

/**
 * Validates and normalises a provider's structured analysis output against
 * the original client request and the frontend data contract.
 *
 * - Verifies every confirmed/unclear quote appears in rawRequest (whitespace-normalised).
 * - Never retains fabricated quotations; unsupported items are downgraded to "missing".
 * - Generates unique sequential IDs on the server.
 * - Defaults every deliverable to done: false and sets isDemoData: false.
 */
export function validateAnalysis(rawAnalysis: unknown, rawRequest: string) {
  if (typeof rawRequest !== 'string' || !rawRequest.trim()) {
    throw new Error('Original client request text is required for validation.');
  }

  assertRequiredStructure(rawAnalysis);

  const normalisedRequest = normaliseForComparison(rawRequest);

  const confirmed = [];
  const unclear = [];
  const missing = [];

  // 1. Validate confirmed items — keep only if quote is verified in rawRequest
  for (const item of rawAnalysis.confirmed) {
    if (!isPlainObject(item)) continue;
    const title = cleanString(item.title);
    const quote = cleanString(item.quote);
    if (!title) continue;

    if (hasVerbatimEvidence(quote, normalisedRequest)) {
      confirmed.push({
        id: `c${confirmed.length + 1}`,
        title,
        quote,
      });
    } else {
      // Downgrade unsupported claim and discard unverified quote
      missing.push({
        id: `m${missing.length + 1}`,
        title,
        reason:
          'Could not be verified against the original request wording. Confirm this directly with the client before treating it as a requirement.',
      });
    }
  }

  // 2. Validate unclear items — keep quote only if verified in rawRequest
  for (const item of rawAnalysis.unclear) {
    if (!isPlainObject(item)) continue;
    const title = cleanString(item.title);
    const quote = cleanString(item.quote);
    const reason = cleanString(item.reason);
    if (!title) continue;

    if (hasVerbatimEvidence(quote, normalisedRequest)) {
      unclear.push({
        id: `u${unclear.length + 1}`,
        title,
        quote,
        reason:
          reason ||
          'Mentioned in the request, but needs clarification before committing to scope.',
      });
    } else {
      // Never retain fabricated quotations; downgrade safely to missing
      missing.push({
        id: `m${missing.length + 1}`,
        title,
        reason:
          reason ||
          'Referenced without verifiable wording from the original request. Confirm with the client.',
      });
    }
  }

  // 3. Validate missing items (never include source quotes)
  for (const item of rawAnalysis.missing) {
    if (!isPlainObject(item)) continue;
    const title = cleanString(item.title);
    const reason = cleanString(item.reason);
    if (!title) continue;

    missing.push({
      id: `m${missing.length + 1}`,
      title,
      reason:
        reason ||
        'Not specified in the original request; confirm before starting work.',
    });
  }

  // 4. Validate prioritised client questions
  const questions = [];
  for (const item of rawAnalysis.questions) {
    if (!isPlainObject(item)) continue;
    const text = cleanString(item.text);
    if (!text) continue;

    const priority = normalisePriority(item.priority);
    const relatedStatus = normaliseRelatedStatus(item.relatedStatus);

    questions.push({
      id: `q${questions.length + 1}`,
      priority,
      relatedStatus,
      text,
    });
  }

  // 5. Validate draft brief and deliverables (always done: false)
  const deliverables = [];
  for (const item of rawAnalysis.draftBrief.deliverables) {
    const text = isPlainObject(item)
      ? cleanString(item.text)
      : cleanString(item);

    if (!text) continue;

    deliverables.push({
      id: `d${deliverables.length + 1}`,
      text,
      done: false,
    });
  }

  const draftBrief = {
    title: cleanString(rawAnalysis.draftBrief.title) || UNRESOLVED_FALLBACK,
    objective:
      cleanString(rawAnalysis.draftBrief.objective) || UNRESOLVED_FALLBACK,
    scopeNotes:
      cleanString(rawAnalysis.draftBrief.scopeNotes) || UNRESOLVED_FALLBACK,
    timelineBudget:
      cleanString(rawAnalysis.draftBrief.timelineBudget) || UNRESOLVED_FALLBACK,
    deliverables,
  };

  return {
    isDemoData: false,
    summary: cleanString(rawAnalysis.summary),
    confirmed,
    unclear,
    missing,
    questions,
    draftBrief,
  };
}
