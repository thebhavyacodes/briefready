import { useState } from 'react';
import { exportBriefToPdf } from '../utils/exportPdf.js';

function ExportButton({
  analysis,
  draftBrief,
  originalRequest,
  acceptanceCriteria,
  assumptions,
  assumptionDecisions,
  scopeComparison,
  approvalStatus,
}) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [exportedFile, setExportedFile] = useState('');

  const handleExport = () => {
    if (isExporting) return;

    setExportError('');
    setExportedFile('');
    setIsExporting(true);

    // Yield one frame so the loading state renders before synchronous PDF generation
    window.setTimeout(() => {
      try {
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
