import { useState } from 'react';
import { exportBriefToPdf } from '../utils/exportPdf.js';

function ExportButton({ analysis, draftBrief, originalRequest }) {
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
    <div className="export-bar">
      <div className="export-bar-copy">
        <span className="field-label">Export Brief</span>
        <p className="meta-text">
          Download a formatted PDF including your latest brief edits,
          deliverables, requirements, questions, and original request.
        </p>

        {exportedFile && !exportError && (
          <p className="export-success" aria-live="polite">
            Downloaded <strong>{exportedFile}</strong>
          </p>
        )}

        {exportError && (
          <p className="inline-error export-error" role="alert">
            {exportError}
          </p>
        )}
      </div>

      <button
        type="button"
        className="btn btn-primary"
        onClick={handleExport}
        disabled={isExporting || !analysis || !draftBrief}
      >
        {isExporting ? (
          <>
            <span className="btn-spinner btn-spinner-light" aria-hidden="true" />
            Generating PDF…
          </>
        ) : (
          'Export PDF'
        )}
      </button>
    </div>
  );
}

export default ExportButton;
