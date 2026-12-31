import { useState } from 'react';
import type { BriefPdfInput } from '../utils/exportPdf';

function ExportButton({
  analysis,
  draftBrief,
  originalRequest,
  acceptanceCriteria,
  assumptions,
  assumptionDecisions,
  scopeComparison,
  approvalStatus,
}: BriefPdfInput) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [exportedFile, setExportedFile] = useState('');

  const handleExport = () => {
    if (isExporting) return;

    setExportError('');
    setExportedFile('');
    setIsExporting(true);

    // Yield one frame so the loading state renders before synchronous PDF generation
    window.setTimeout(async () => {
      try {
        const { exportBriefToPdf } = await import('../utils/exportPdf');
        const filename = exportBriefToPdf({
          analysis,
          draftBrief,
          originalRequest,
          acceptanceCriteria,
          assumptions,
          assumptionDecisions,
          scopeComparison,
          approvalStatus,
        });
        setExportedFile(filename);
      } catch {
        setExportError(
          'Unable to generate the PDF right now. Please check your brief details and try again.'
        );
      } finally {
        setIsExporting(false);
      }
    }, 30);
  };

  return (
    <div className="export-inline">
      <button
        type="button"
        className="button"
        onClick={handleExport}
        disabled={isExporting || !analysis || !draftBrief}
      >
        {isExporting ? (
          <>
            <span className="btn-spinner" aria-hidden="true" />
            Generating PDF…
          </>
        ) : (
          'Export PDF'
        )}
      </button>

      {exportedFile && !exportError && (
        <span className="export-feedback export-success" aria-live="polite">
          Saved {exportedFile}
        </span>
      )}

      {exportError && (
        <span className="export-feedback inline-error" role="alert">
          {exportError}
        </span>
      )}
    </div>
  );
}

export default ExportButton;
