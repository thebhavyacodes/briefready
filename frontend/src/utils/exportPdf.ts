import type { Analysis, CriteriaMap, DraftBrief, ReviewExtras } from '../types';

type Color = [number, number, number];

export interface BriefPdfInput extends ReviewExtras {
  analysis: Analysis;
  draftBrief: DraftBrief;
  originalRequest: string;
  acceptanceCriteria?: CriteriaMap | null;
}

interface TextStyle {
  font?: string;
  style?: string;
  size?: number;
  color?: Color;
  lineHeight?: number;
  x?: number;
  maxWidth?: number;
  leftBarColor?: Color | null;
  leftBarX?: number;
}

import { jsPDF } from 'jspdf';

// Editorial consulting-report palette matching BriefReady's CSS identity
const COLORS = {
  text: [30, 28, 26],          // #1e1c1a charcoal
  secondary: [74, 69, 63],     // #4a453f warm dark slate
  muted: [118, 110, 101],      // #766e65 muted stone
  accent: [184, 83, 50],       // #b85332 terracotta
  border: [224, 216, 205],     // #e0d8cd subtle hairline
  borderStrong: [198, 189, 174],
  surface: [247, 244, 238],    // #f7f4ee soft ivory tint
  paper: [255, 253, 250],      // #fffdfa paper white
  confirmed: [34, 84, 58],     // #22543a forest green
  confirmedBg: [239, 245, 241],
  unclear: [133, 80, 18],      // #855012 warm ochre
  unclearBg: [251, 245, 234],
  missing: [143, 53, 35],      // #8f3523 muted rust
  missingBg: [249, 238, 234],
} satisfies Record<string, Color>;

// A4 portrait dimensions (mm) with equal side margins
const PAGE = {
  width: 210,
  height: 297,
  marginLeft: 16,
  marginRight: 16,
  marginTop: 20,
  marginBottom: 17.5,
};

const CONTENT_WIDTH = PAGE.width - PAGE.marginLeft - PAGE.marginRight;
const MAX_Y = PAGE.height - PAGE.marginBottom;

// Consistent typographic scale
const TYPE = {
  brand: 13,
  docTitle: 26,
  sectionTitle: 13.5,
  sectionSubtitle: 7.9,
  subsection: 7.6,
  body: 9.1,
  cardTitle: 9.4,
  quote: 8.9,
  explanation: 8.3,
  meta: 7.5,
};

// Consistent spacing tokens (mm)
const SPACE = {
  sectionTop: 5.5,
  sectionBottom: 2.5,
  cardGap: 2.6,
  cardPadX: 5,
  cardPadTop: 3.6,
  cardPadBottom: 3.4,
  bodyLine: 4.3,
  quoteLine: 4.0,
  reasonLine: 3.85,
};

/**
 * Normalise smart punctuation and characters outside WinAnsi/Latin-1
 * so built-in PDF fonts render crisply without garbled glyphs.
 */
function toPdfSafeText(value: unknown) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x20-\x7E\xA1-\xFF]/g, '');
}

/**
 * Generate a safe, readable PDF filename from the edited project title.
 */
export function buildPdfFilename(projectTitle: string) {
  const safe = toPdfSafeText(projectTitle)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

  return `briefready-${safe || 'project-brief'}.pdf`;
}

function formatExportDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Builds the jsPDF document and filename without triggering a browser download.
 * Exported separately so it can be verified programmatically.
 */
export function buildBriefPdf({
  analysis,
  draftBrief,
  originalRequest,
  acceptanceCriteria = null,
  assumptions = null,
  assumptionDecisions = null,
  scopeComparison = null,
  approvalStatus = null,
}: BriefPdfInput) {
  if (!analysis || typeof analysis !== 'object') {
    throw new Error('Analysis data is missing. Please analyse a request first.');
  }

  const safeBrief = {
    title: toPdfSafeText(draftBrief?.title).trim() || 'Untitled Project Brief',
    objective:
      toPdfSafeText(draftBrief?.objective).trim() || 'To be confirmed',
    scopeNotes:
      toPdfSafeText(draftBrief?.scopeNotes).trim() || 'To be confirmed',
    timelineBudget:
      toPdfSafeText(draftBrief?.timelineBudget).trim() || 'To be confirmed',
    deliverables: Array.isArray(draftBrief?.deliverables)
      ? draftBrief.deliverables
      : [],
  };

  const confirmed = Array.isArray(analysis.confirmed) ? analysis.confirmed : [];
  const unclear = Array.isArray(analysis.unclear) ? analysis.unclear : [];
  const missing = Array.isArray(analysis.missing) ? analysis.missing : [];
  const questions = Array.isArray(analysis.questions) ? analysis.questions : [];
  const summary =
    toPdfSafeText(analysis.summary).trim() || 'No summary provided.';
  const sourceText =
    toPdfSafeText(originalRequest).trim() || 'No original request text recorded.';

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const exportDate = formatExportDate();
  let y = 17;

  const addNewPage = () => {
    doc.addPage();
    y = PAGE.marginTop;
  };

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > MAX_Y) {
      addNewPage();
    }
  };

  const drawHorizontalRule = (posY: number, color = COLORS.border, lineWidth = 0.25) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(lineWidth);
    doc.line(PAGE.marginLeft, posY, PAGE.width - PAGE.marginRight, posY);
  };

  // Stream text line-by-line across pages so long content never clips
  const renderWrappedLines = (
    text: string,
    {
      font = 'helvetica',
      style = 'normal',
      size = TYPE.body,
      color = COLORS.secondary,
      lineHeight = SPACE.bodyLine,
      x = PAGE.marginLeft,
      maxWidth = CONTENT_WIDTH,
      leftBarColor = null,
      leftBarX = PAGE.marginLeft,
    }: TextStyle = {}
  ) => {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);

    const paragraphs = toPdfSafeText(text).split('\n');

    for (let pIndex = 0; pIndex < paragraphs.length; pIndex += 1) {
      const para = paragraphs[pIndex];

      if (!para.trim()) {
        if (y > PAGE.marginTop + 1 && y + lineHeight * 0.65 <= MAX_Y) {
          y += lineHeight * 0.65;
        }
        continue;
      }

      const lines: string[] = doc.splitTextToSize(para, maxWidth);
      for (const line of lines) {
        if (y + lineHeight > MAX_Y) {
          addNewPage();
          doc.setFont(font, style);
          doc.setFontSize(size);
          doc.setTextColor(...color);
        }
        if (leftBarColor) {
          doc.setDrawColor(...leftBarColor);
          doc.setLineWidth(0.65);
          doc.line(leftBarX, y - 3.0, leftBarX, y + lineHeight - 3.0);
        }
        doc.text(line, x, y);
        y += lineHeight;
      }
    }
  };

  // Consistent consulting-report section header with orphan protection
  const drawSectionHeading = (title: string, subtitle = '', minBodyHeight = 14) => {
    const headerBlockHeight = subtitle ? 13 : 9;
    const isAtPageTop = y <= PAGE.marginTop + 2;
    const topGap = isAtPageTop ? 0 : SPACE.sectionTop;

    if (y + topGap + headerBlockHeight + minBodyHeight > MAX_Y) {
      addNewPage();
    } else {
      y += topGap;
    }

    doc.setFont('times', 'normal');
    doc.setFontSize(TYPE.sectionTitle);
    doc.setTextColor(...COLORS.text);
    doc.text(toPdfSafeText(title), PAGE.marginLeft, y);

    y += 1.8;
    drawHorizontalRule(y, COLORS.borderStrong, 0.3);
    y += 4.2;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(TYPE.sectionSubtitle);
      doc.setTextColor(...COLORS.muted);
      doc.text(toPdfSafeText(subtitle), PAGE.marginLeft, y);
      y += 4.5;
    }
  };

  const drawEmptyNote = (message: string) => {
    ensureSpace(10.5);
    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.2);
    doc.rect(PAGE.marginLeft, y, CONTENT_WIDTH, 8.5, 'FD');

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.4);
    doc.setTextColor(...COLORS.muted);
    doc.text(toPdfSafeText(message), PAGE.marginLeft + 4.5, y + 5.4);
    y += 10.5 + SPACE.sectionBottom;
  };

  // Editorial requirement card with visually separated quote rail vs explanation
  const drawRequirementCard = ({ title, quote, reason, accentColor, bgColor }: {
    title: string;
    quote?: string;
    reason?: string;
    accentColor: Color;
    bgColor: Color;
  }) => {
    const leftStripe = 1.4;
    const contentX = PAGE.marginLeft + leftStripe + SPACE.cardPadX;
    const innerWidth = CONTENT_WIDTH - leftStripe - SPACE.cardPadX * 2;
    const quoteIndent = 3.2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(TYPE.cardTitle);
    const titleLines = doc.splitTextToSize(
      toPdfSafeText(title) || 'Untitled item',
      innerWidth
    );

    let quoteLines = [];
    if (quote && toPdfSafeText(quote).trim()) {
      doc.setFont('times', 'italic');
      doc.setFontSize(TYPE.quote);
      quoteLines = doc.splitTextToSize(
        `"${toPdfSafeText(quote).trim()}"`,
        innerWidth - quoteIndent
      );
    }

    let reasonLines = [];
    if (reason && toPdfSafeText(reason).trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(TYPE.explanation);
      reasonLines = doc.splitTextToSize(
        toPdfSafeText(reason).trim(),
        innerWidth
      );
    }

    const titleHeight = titleLines.length * 4.15;
    const quoteGap = quoteLines.length > 0 ? 1.8 : 0;
    const quoteHeight = quoteLines.length * SPACE.quoteLine;
    const reasonGap = reasonLines.length > 0 ? 1.8 : 0;
    const reasonHeight = reasonLines.length * SPACE.reasonLine;
    const cardHeight =
      SPACE.cardPadTop +
      titleHeight +
      quoteGap +
      quoteHeight +
      reasonGap +
      reasonHeight +
      SPACE.cardPadBottom;

    // Keep card intact on a single page whenever it fits within one page height
    if (cardHeight <= MAX_Y - PAGE.marginTop) {
      ensureSpace(cardHeight + 1.5);

      // Card surface and hairline border
      doc.setFillColor(...bgColor);
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.2);
      doc.rect(PAGE.marginLeft, y, CONTENT_WIDTH, cardHeight, 'FD');

      // Left status stripe
      doc.setFillColor(...accentColor);
      doc.rect(PAGE.marginLeft, y, leftStripe, cardHeight, 'F');

      let cursorY = y + SPACE.cardPadTop + 2.9;

      // Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(TYPE.cardTitle);
      doc.setTextColor(...COLORS.text);
      for (const line of titleLines) {
        doc.text(line, contentX, cursorY);
        cursorY += 4.15;
      }

      // Visually distinct verbatim quote with subtle vertical rail
      if (quoteLines.length > 0) {
        cursorY += quoteGap;
        const railTop = cursorY - 2.9;
        const railBottom = railTop + quoteHeight - 0.6;
        doc.setDrawColor(...COLORS.borderStrong);
        doc.setLineWidth(0.45);
        doc.line(contentX + 0.6, railTop, contentX + 0.6, railBottom);

        doc.setFont('times', 'italic');
        doc.setFontSize(TYPE.quote);
        doc.setTextColor(...COLORS.text);
        for (const line of quoteLines) {
          doc.text(line, contentX + quoteIndent, cursorY);
          cursorY += SPACE.quoteLine;
        }
      }

      // Explanation paragraph
      if (reasonLines.length > 0) {
        cursorY += reasonGap;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(TYPE.explanation);
        doc.setTextColor(...COLORS.secondary);
        for (const line of reasonLines) {
          doc.text(line, contentX, cursorY);
          cursorY += SPACE.reasonLine;
        }
      }

      y += cardHeight + SPACE.cardGap;
    } else {
      // Fallback streaming for extremely tall cards exceeding one full page
      renderWrappedLines(title, {
        font: 'helvetica',
        style: 'bold',
        size: TYPE.cardTitle,
        color: COLORS.text,
        lineHeight: 4.3,
        x: contentX,
        maxWidth: innerWidth,
        leftBarColor: accentColor,
      });
      if (quote) {
        renderWrappedLines(`"${quote}"`, {
          font: 'times',
          style: 'italic',
          size: TYPE.quote,
          color: COLORS.text,
          lineHeight: SPACE.quoteLine,
          x: contentX + quoteIndent,
          maxWidth: innerWidth - quoteIndent,
          leftBarColor: accentColor,
        });
      }
      if (reason) {
        renderWrappedLines(reason, {
          font: 'helvetica',
          style: 'normal',
          size: TYPE.explanation,
          color: COLORS.secondary,
          lineHeight: SPACE.reasonLine,
          x: contentX,
          maxWidth: innerWidth,
          leftBarColor: accentColor,
        });
      }
      y += SPACE.cardGap;
    }
  };

  // =========================================================
  // PAGE 1 — EDITORIAL COVER HEADER & PROJECT TITLE
  // =========================================================
  doc.setFillColor(...COLORS.accent);
  doc.rect(PAGE.marginLeft, y - 3.3, 3.0, 3.0, 'F');

  doc.setFont('times', 'bold');
  doc.setFontSize(TYPE.brand);
  doc.setTextColor(...COLORS.text);
  doc.text('BriefReady', PAGE.marginLeft + 5.0, y - 0.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(TYPE.meta);
  doc.setTextColor(...COLORS.muted);
  doc.text(
    `PROJECT BRIEF  |  ${exportDate}`,
    PAGE.width - PAGE.marginRight,
    y - 0.6,
    { align: 'right' }
  );

  y += 3.5;
  drawHorizontalRule(y, COLORS.borderStrong, 0.35);
  y += 11;

  // Eyebrow + prominent terracotta accent rule
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...COLORS.accent);
  doc.text('STRUCTURED PROJECT BRIEF', PAGE.marginLeft, y);
  y += 2.2;
  doc.setDrawColor(...COLORS.accent);
  doc.setLineWidth(0.6);
  doc.line(PAGE.marginLeft, y, PAGE.marginLeft + 14, y);
  y += 8.5;

  // Prominent Project Title (from edited draft brief)
  doc.setFont('times', 'normal');
  doc.setFontSize(TYPE.docTitle);
  doc.setTextColor(...COLORS.text);
  const titleLines = doc.splitTextToSize(safeBrief.title, CONTENT_WIDTH);
  for (const line of titleLines) {
    doc.text(line, PAGE.marginLeft, y);
    y += 9.8;
  }
  y += 2;

  // Show DEMO DATA banner strictly when exporting sample demo data
  if (analysis.isDemoData === true) {
    doc.setFillColor(...COLORS.missingBg);
    doc.setDrawColor(...COLORS.missing);
    doc.setLineWidth(0.2);
    doc.rect(PAGE.marginLeft, y, CONTENT_WIDTH, 7.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...COLORS.missing);
    doc.text(
      'DEMO DATA  -  Prepared sample analysis for preview purposes only.',
      PAGE.marginLeft + 3.5,
      y + 4.9
    );
    y += 10.5;
  }

  // Show honest approval document status when provided
  if (approvalStatus && approvalStatus.label) {
    ensureSpace(10);
    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.borderStrong);
    doc.setLineWidth(0.2);
    doc.rect(PAGE.marginLeft, y, CONTENT_WIDTH, 7.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(...COLORS.secondary);
    doc.text(
      toPdfSafeText(
        `STATUS: ${approvalStatus.label.toUpperCase()}  -  Review document only; no client approval recorded yet.`
      ),
      PAGE.marginLeft + 3.5,
      y + 4.9
    );
    y += 10.5;
  }

  // Refined 4-column overview metrics strip
  const metricItems = [
    { label: 'CONFIRMED', count: confirmed.length, color: COLORS.confirmed },
    { label: 'UNCLEAR', count: unclear.length, color: COLORS.unclear },
    { label: 'MISSING', count: missing.length, color: COLORS.missing },
    { label: 'CLIENT QUESTIONS', count: questions.length, color: COLORS.accent },
  ];
  const cellGap = 3.5;
  const cellWidth =
    (CONTENT_WIDTH - cellGap * (metricItems.length - 1)) / metricItems.length;
  const cellHeight = 16.5;

  metricItems.forEach((metric, index) => {
    const cx = PAGE.marginLeft + index * (cellWidth + cellGap);
    doc.setFillColor(...COLORS.paper);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.22);
    doc.rect(cx, y, cellWidth, cellHeight, 'FD');

    doc.setFillColor(...metric.color);
    doc.rect(cx, y, cellWidth, 1.2, 'F');

    doc.setFont('times', 'normal');
    doc.setFontSize(16);
    doc.setTextColor(...COLORS.text);
    doc.text(String(metric.count), cx + 4.5, y + 9);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(metric.label, cx + 4.5, y + 13.6);
  });

  y += cellHeight + 6;

  // =========================================================
  // 1. ANALYSIS SUMMARY
  // =========================================================
  drawSectionHeading('Analysis Summary');
  renderWrappedLines(summary, {
    size: TYPE.body,
    color: COLORS.secondary,
    lineHeight: SPACE.bodyLine,
  });
  y += SPACE.sectionBottom;

  // =========================================================
  // 2. DRAFT PROJECT BRIEF (CURRENT EDITED STATE)
  // =========================================================
  drawSectionHeading(
    'Project Objective',
    'From the current edited draft brief.'
  );
  renderWrappedLines(safeBrief.objective, {
    size: TYPE.body,
    color: COLORS.text,
    lineHeight: SPACE.bodyLine,
  });
  y += SPACE.sectionBottom;

  drawSectionHeading('Scope & Boundaries');
  renderWrappedLines(safeBrief.scopeNotes, {
    size: TYPE.body,
    color: COLORS.secondary,
    lineHeight: SPACE.bodyLine,
  });
  y += SPACE.sectionBottom;

  drawSectionHeading('Timeline & Budget Notes');
  renderWrappedLines(safeBrief.timelineBudget, {
    size: TYPE.body,
    color: COLORS.secondary,
    lineHeight: SPACE.bodyLine,
  });
  y += SPACE.sectionBottom;

  // =========================================================
  // 3. DELIVERABLES CHECKLIST (CURRENT EDITED STATE)
  // =========================================================
  const validDeliverables = safeBrief.deliverables.filter(
    (item) => toPdfSafeText(item?.text).trim().length > 0
  );
  const completedCount = validDeliverables.filter(
    (item) => item.done === true
  ).length;

  drawSectionHeading(
    'Deliverables Checklist',
    validDeliverables.length > 0
      ? `${completedCount} of ${validDeliverables.length} complete`
      : 'No deliverables currently listed.'
  );

  if (validDeliverables.length === 0) {
    drawEmptyNote('No deliverables have been added to this project brief.');
  } else {
    validDeliverables.forEach((item, index) => {
      const text = toPdfSafeText(item.text).trim();
      const isDone = item.done === true;
      const statusLabel = isDone ? '[Complete]' : '[Pending]';

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(TYPE.body);
      const itemWidth = CONTENT_WIDTH - 30;
      const lines: string[] = doc.splitTextToSize(text, itemWidth);
      const rowHeight = Math.max(6.8, lines.length * 4.2 + 2.6);

      ensureSpace(rowHeight + 1);

      // Subtle alternating surface tint for scannability
      if (index % 2 === 1) {
        doc.setFillColor(...COLORS.surface);
        doc.rect(PAGE.marginLeft, y - 3.6, CONTENT_WIDTH, rowHeight, 'F');
      }

      // Crisp vector checkbox
      const boxY = y - 2.4;
      doc.setDrawColor(...(isDone ? COLORS.confirmed : COLORS.borderStrong));
      doc.setFillColor(...(isDone ? COLORS.confirmedBg : COLORS.paper));
      doc.setLineWidth(0.32);
      doc.rect(PAGE.marginLeft + 1.5, boxY, 3.4, 3.4, 'FD');

      if (isDone) {
        doc.setDrawColor(...COLORS.confirmed);
        doc.setLineWidth(0.45);
        doc.line(
          PAGE.marginLeft + 2.15,
          boxY + 1.75,
          PAGE.marginLeft + 2.9,
          boxY + 2.5
        );
        doc.line(
          PAGE.marginLeft + 2.9,
          boxY + 2.5,
          PAGE.marginLeft + 4.25,
          boxY + 0.85
        );
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(TYPE.body);
      doc.setTextColor(...(isDone ? COLORS.muted : COLORS.text));
      lines.forEach((line, lineIdx) => {
        doc.text(line, PAGE.marginLeft + 7.8, y + lineIdx * 4.2);
      });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.1);
      doc.setTextColor(...(isDone ? COLORS.confirmed : COLORS.muted));
      doc.text(statusLabel, PAGE.width - PAGE.marginRight - 1.5, y, {
        align: 'right',
      });

      y += rowHeight;
      drawHorizontalRule(y - 3.4, COLORS.border, 0.15);

      // Include acceptance criteria connected to this deliverable when available
      const itemCriteria = (acceptanceCriteria?.[item.id] ?? []).filter(
        (criterion) => toPdfSafeText(criterion.text).trim().length > 0
      );

      if (itemCriteria.length > 0) {
        y += 0.8;
        itemCriteria.forEach((criterion) => {
          const cText = toPdfSafeText(criterion.text).trim();
          const cDone = criterion.done === true;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.0);
          const cLines: string[] = doc.splitTextToSize(
            `${cDone ? '[x]' : '[ ]'}  ${cText}`,
            CONTENT_WIDTH - 14
          );
          ensureSpace(cLines.length * 3.7 + 1);
          doc.setTextColor(...(cDone ? COLORS.confirmed : COLORS.muted));
          cLines.forEach((cl) => {
            doc.text(cl, PAGE.marginLeft + 9, y);
            y += 3.7;
          });
        });
        y += 1.5;
      }
    });
    y += 1;
  }

  // =========================================================
  // 4. CONFIRMED REQUIREMENTS
  // =========================================================
  drawSectionHeading(
    `Confirmed Requirements (${confirmed.length})`,
    'Explicitly stated in the client request with supporting quotes.',
    16
  );

  if (confirmed.length === 0) {
    drawEmptyNote('No explicitly confirmed requirements were identified.');
  } else {
    confirmed.forEach((item) => {
      drawRequirementCard({
        title: item?.title,
        quote: item?.quote,
        accentColor: COLORS.confirmed,
        bgColor: COLORS.confirmedBg,
      });
    });
  }

  // =========================================================
  // 5. UNCLEAR REQUIREMENTS
  // =========================================================
  drawSectionHeading(
    `Unclear Requirements (${unclear.length})`,
    'Mentioned vaguely, conditionally, or ambiguously - clarification recommended.',
    18
  );

  if (unclear.length === 0) {
    drawEmptyNote('No unclear or ambiguous requirements were flagged.');
  } else {
    unclear.forEach((item) => {
      drawRequirementCard({
        title: item?.title,
        quote: item?.quote,
        reason: item?.reason,
        accentColor: COLORS.unclear,
        bgColor: COLORS.unclearBg,
      });
    });
  }

  // =========================================================
  // 6. MISSING INFORMATION
  // =========================================================
  drawSectionHeading(
    `Missing Information (${missing.length})`,
    'Important project decisions not specified in the original request.',
    16
  );

  if (missing.length === 0) {
    drawEmptyNote('No missing project details were identified.');
  } else {
    missing.forEach((item) => {
      drawRequirementCard({
        title: item?.title,
        reason: item?.reason,
        accentColor: COLORS.missing,
        bgColor: COLORS.missingBg,
      });
    });
  }

  // =========================================================
  // 7. PRIORITISED CLIENT QUESTIONS (GROUPED BY PRIORITY)
  // =========================================================
  drawSectionHeading(
    `Client Questions (${questions.length})`,
    'Grouped by priority to align scope, timeline, and budget smoothly.',
    16
  );

  if (questions.length === 0) {
    drawEmptyNote('No follow-up client questions were generated.');
  } else {
    const groups = [
      { key: 'high', label: 'High Priority', color: COLORS.accent },
      { key: 'medium', label: 'Medium Priority', color: COLORS.unclear },
      { key: 'low', label: 'Low Priority', color: COLORS.muted },
    ];

    groups.forEach((group) => {
      const groupItems = questions.filter(
        (q) => String(q?.priority || '').trim().toLowerCase() === group.key
      );
      if (groupItems.length === 0) return;

      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(TYPE.subsection);
      doc.setTextColor(...group.color);
      doc.text(
        `${group.label.toUpperCase()} (${groupItems.length})`,
        PAGE.marginLeft,
        y
      );
      y += 1.4;
      drawHorizontalRule(y, COLORS.border, 0.2);
      y += 4;

      groupItems.forEach((question, index) => {
        const qText = toPdfSafeText(question?.text).trim();
        if (!qText) return;

        const status = toPdfSafeText(question?.relatedStatus).trim();
        const numberPrefix = `${index + 1}.`;
        const maxQuestionWidth = status ? CONTENT_WIDTH - 28 : CONTENT_WIDTH - 8;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(TYPE.body - 0.1);
        const lines: string[] = doc.splitTextToSize(qText, maxQuestionWidth);
        const needed = lines.length * 4.1 + 2.2;
        ensureSpace(needed);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(TYPE.body - 0.2);
        doc.setTextColor(...COLORS.muted);
        doc.text(numberPrefix, PAGE.marginLeft + 1, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(TYPE.body - 0.1);
        doc.setTextColor(...COLORS.text);
        lines.forEach((line, lineIdx) => {
          doc.text(line, PAGE.marginLeft + 6.2, y + lineIdx * 4.1);
        });

        if (status) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.8);
          doc.setTextColor(
            ...(status.toLowerCase() === 'unclear'
              ? COLORS.unclear
              : COLORS.missing)
          );
          doc.text(status.toUpperCase(), PAGE.width - PAGE.marginRight - 1, y, {
            align: 'right',
          });
        }

        y += lines.length * 4.1 + 2.2;
      });

      y += 2.2;
    });
  }

  // =========================================================
  // OPTIONAL: ASSUMPTIONS TO VERIFY & SCOPE CHANGES SUMMARY
  // =========================================================
  if (Array.isArray(assumptions) && assumptions.length > 0) {
    drawSectionHeading(
      `Assumptions to Verify (${assumptions.length})`,
      'Inferred, ambiguous, or missing details awaiting explicit confirmation.',
      16
    );
    assumptions.forEach((item) => {
      const decision =
        (assumptionDecisions && assumptionDecisions[item.id]) || 'clarification';
      const decisionLabel =
        decision === 'accepted'
          ? 'Accepted'
          : decision === 'rejected'
            ? 'Rejected'
            : 'Needs clarification';
      drawRequirementCard({
        title: `[${decisionLabel}] ${item.title}`,
        reason: `${item.category}: ${item.explanation}`,
        accentColor:
          decision === 'accepted'
            ? COLORS.confirmed
            : decision === 'rejected'
              ? COLORS.missing
              : COLORS.unclear,
        bgColor:
          decision === 'accepted'
            ? COLORS.confirmedBg
            : decision === 'rejected'
              ? COLORS.missingBg
              : COLORS.unclearBg,
      });
    });
  }

  if (scopeComparison && scopeComparison.summary) {
    drawSectionHeading(
      'Scope Changes Summary',
      'Comparison between previous brief and updated client reply analysis.',
      16
    );
    const summaryText = `Total changes: ${scopeComparison.summary.totalChanges}   |   Added: ${scopeComparison.summary.added}   |   Modified: ${scopeComparison.summary.modified}   |   Removed: ${scopeComparison.summary.removed}   |   Unchanged: ${scopeComparison.summary.unchanged}`;
    renderWrappedLines(summaryText, {
      size: TYPE.body,
      style: 'bold',
      color: COLORS.text,
      lineHeight: SPACE.bodyLine,
    });
    y += 2;
    if (Array.isArray(scopeComparison.impacts)) {
      scopeComparison.impacts.forEach((impact) => {
        renderWrappedLines(
          `${impact.area} (${impact.level}): ${impact.note}`,
          {
            size: TYPE.explanation,
            color: COLORS.secondary,
            lineHeight: SPACE.reasonLine,
            x: PAGE.marginLeft + 3,
            maxWidth: CONTENT_WIDTH - 3,
          }
        );
      });
    }
    y += SPACE.sectionBottom;
  }

  // =========================================================
  // 8. ORIGINAL CLIENT REQUEST (EXACT WORDING PRESERVED)
  // =========================================================
  const sourceFontSize = 9.2;
  const sourceLineHeight = 4.35;
  const sourceWidth = CONTENT_WIDTH - 4.5;
  doc.setFont('times', 'normal');
  doc.setFontSize(sourceFontSize);
  const sourceHeight = toPdfSafeText(sourceText).split('\n').reduce((height, paragraph) => {
    const lines = paragraph.trim() ? doc.splitTextToSize(paragraph, sourceWidth).length : 0.65;
    return height + lines * sourceLineHeight;
  }, 0);
  // Keep the source and its heading together when they fit on a fresh page.
  const sourceFitsOnPage = PAGE.marginTop + 13 + sourceHeight <= MAX_Y;
  drawSectionHeading(
    'Original Client Request',
    'Source message preserved verbatim for reference.',
    sourceFitsOnPage ? sourceHeight : 14
  );
  renderWrappedLines(sourceText, {
    font: 'times',
    style: 'normal',
    size: sourceFontSize,
    color: COLORS.secondary,
    lineHeight: sourceLineHeight,
    x: PAGE.marginLeft + 4.5,
    maxWidth: sourceWidth,
    leftBarColor: COLORS.borderStrong,
    leftBarX: PAGE.marginLeft + 1,
  });

  // =========================================================
  // RUNNING HEADERS (PAGES 2+) & FOOTERS (ALL PAGES)
  // =========================================================
  const totalPages = doc.getNumberOfPages();
  const shortTitle =
    safeBrief.title.length > 62
      ? `${safeBrief.title.slice(0, 59).trim()}...`
      : safeBrief.title;

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
    doc.setPage(pageNumber);

    if (pageNumber > 1) {
      doc.setFont('times', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor(...COLORS.text);
      doc.text('BriefReady', PAGE.marginLeft, 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(...COLORS.muted);
      doc.text(shortTitle, PAGE.width - PAGE.marginRight, 11.5, {
        align: 'right',
      });

      drawHorizontalRule(13.8, COLORS.border, 0.2);
    }

    const footerRuleY = PAGE.height - 12.5;
    const footerTextY = PAGE.height - 8.5;
    drawHorizontalRule(footerRuleY, COLORS.border, 0.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      `Generated by BriefReady  |  ${exportDate}`,
      PAGE.marginLeft,
      footerTextY
    );
    doc.text(
      `Page ${pageNumber} of ${totalPages}`,
      PAGE.width - PAGE.marginRight,
      footerTextY,
      { align: 'right' }
    );
  }

  const filename = buildPdfFilename(safeBrief.title);
  return { doc, filename };
}

/**
 * Generates and downloads the project brief PDF in the browser.
 */
export function exportBriefToPdf(payload: BriefPdfInput) {
  const { doc, filename } = buildBriefPdf(payload);
  doc.save(filename);
  return filename;
}
