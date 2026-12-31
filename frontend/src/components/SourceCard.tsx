import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';

const PREVIEW_CHAR_LIMIT = 240;

function getPreviewText(text: string) {
  if (text.length <= PREVIEW_CHAR_LIMIT) return text;
  const slice = text.slice(0, PREVIEW_CHAR_LIMIT);
  const lastSpace = slice.lastIndexOf(' ');
  return `${lastSpace > 120 ? slice.slice(0, lastSpace) : slice}…`;
}

/**
 * Finds a quote inside text using case-insensitive whitespace-normalised matching,
 * returning the exact [start, end] range in the original string so original wording stays intact.
 */
function findQuoteRange(text: string, quote: string) {
  if (!text || !quote) return null;

  const exactIndex = text.indexOf(quote);
  if (exactIndex !== -1) {
    return { start: exactIndex, end: exactIndex + quote.length };
  }

  const lowerText = text.toLowerCase();
  const lowerQuote = quote.toLowerCase();
  const ciIndex = lowerText.indexOf(lowerQuote);
  if (ciIndex !== -1) {
    return { start: ciIndex, end: ciIndex + quote.length };
  }

  // Whitespace-normalised fallback regex (matches quotes that span newlines or double spaces)
  const tokens = quote
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) =>
      token
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/['\u2018\u2019]/g, "['\\u2018\\u2019]")
        .replace(/["\u201C\u201D]/g, '["\\u201C\\u201D]')
    );

  if (tokens.length === 0) return null;

  try {
    const pattern = new RegExp(tokens.join('\\s+'), 'i');
    const match = pattern.exec(text);
    if (match) {
      return { start: match.index, end: match.index + match[0].length };
    }
  } catch {
    return null;
  }

  return null;
}

function renderHighlightedText(text: string, quote: string, markRef: RefObject<HTMLElement | null>) {
  const range = findQuoteRange(text, quote);
  if (!range) return text;

  return (
    <>
      {text.slice(0, range.start)}
      <mark ref={markRef}>{text.slice(range.start, range.end)}</mark>
      {text.slice(range.end)}
    </>
  );
}

function SourceCard({
  originalRequest,
  clientReply = '',
  highlightedQuote = '',
  highlightNonce = 0,
  showHint = false,
  alwaysExpand = false,
}: {
  originalRequest: string;
  clientReply?: string;
  highlightedQuote?: string;
  highlightNonce?: number;
  showHint?: boolean;
  alwaysExpand?: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(alwaysExpand);
  const markRef = useRef<HTMLElement>(null);

  const isLong = originalRequest.length > PREVIEW_CHAR_LIMIT;
  const matchInRequest = highlightedQuote
    ? findQuoteRange(originalRequest, highlightedQuote)
    : null;
  const matchInReply =
    !matchInRequest && clientReply && highlightedQuote
      ? findQuoteRange(clientReply, highlightedQuote)
      : null;

  // Automatically expand long request when a clicked quote lives inside it
  useEffect(() => {
    if (matchInRequest && isLong) {
      setIsExpanded(true);
    }
  }, [matchInRequest, isLong, highlightNonce]);

  // Smoothly scroll highlighted quote into view after expanding
  useEffect(() => {
    if (!highlightedQuote || !markRef.current) return;
    const id = window.setTimeout(() => {
      markRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
    return () => window.clearTimeout(id);
  }, [highlightedQuote, highlightNonce, isExpanded]);

  const wordCount = originalRequest.trim()
    ? originalRequest.trim().split(/\s+/).length
    : 0;

  const displayedOriginal =
    isLong && !isExpanded ? getPreviewText(originalRequest) : originalRequest;

  return (
    <section className="card source-card" aria-labelledby="source-heading">
      <div className="topline">
        <div>
          <p className="eyebrow">Source document</p>
          <h2 id="source-heading" className="card-heading">
            Original request
          </h2>
        </div>
        <span className="helper source-wordcount">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </span>
      </div>

      <blockquote className="source-text" id="source-text">
        {matchInRequest
          ? renderHighlightedText(displayedOriginal, highlightedQuote, markRef)
          : displayedOriginal}
      </blockquote>

      {isLong && !alwaysExpand && (
        <button
          type="button"
          className="text-button source-toggle"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded ? 'Collapse request' : 'View full request'}
        </button>
      )}

      {showHint && (
        <p className="helper">
          Select any quoted evidence in the review to highlight it here.
        </p>
      )}

      {clientReply && (
        <div className="reply-preview">
          <h3 className="reply-preview-heading">Client reply</h3>
          <blockquote className="source-text" id="reply-text">
            {matchInReply
              ? renderHighlightedText(clientReply, highlightedQuote, markRef)
              : clientReply}
          </blockquote>
        </div>
      )}
    </section>
  );
}

export default SourceCard;
