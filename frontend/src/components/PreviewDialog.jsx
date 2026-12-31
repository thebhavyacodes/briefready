import { useEffect, useRef } from 'react';

function PreviewDialog({ dialog, onClose, onCopyText, onConfirmReset }) {
  const dialogRef = useRef(null);
  const preRef = useRef(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (dialog) {
      if (!el.open) {
        el.showModal();
      }
    } else if (el.open) {
      el.close();
    }
  }, [dialog]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  const handleCopy = async () => {
    if (!dialog?.content) return;
    const ok = await onCopyText(dialog.content);
    if (!ok && preRef.current) {
      const range = document.createRange();
      range.selectNodeContents(preRef.current);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    } else if (ok) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="editorial-dialog"
      aria-labelledby="dialog-title"
      onCancel={onClose}
      onClick={handleBackdropClick}
    >
      <div className="dialog-top">
        <button
          type="button"
          className="quiet"
          onClick={onClose}
          aria-label="Close dialog"
        >
          Close ×
        </button>
      </div>

      {dialog && (
        <div className="dialog-body">
          <h2 id="dialog-title" className="dialog-heading">
            {dialog.title}
          </h2>

          {dialog.type === 'processing' && (
            <>
              <p className="dialog-text">
                BriefReady sends the client text you submit directly to your
                hosted Express backend, which calls the Google Gemini API and
                verifies every supporting quote before returning results.
              </p>
              <div className="route-box">
                <p className="route-box-title">Active processing route</p>
                <p className="route-flow">
                  Browser → Hosted Express Server → Google Gemini API
                </p>
                <p className="helper">
                  Your Gemini API key stays strictly on the server and is never
                  stored in or sent to the browser. Brief edits and checklists
                  remain in this browser session until you export a PDF or reset.
                </p>
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={onClose}
                >
                  Got it
                </button>
              </div>
            </>
          )}

          {dialog.type === 'preview' && (
            <>
              <pre ref={preRef} className="preview-pre">
                {dialog.content}
              </pre>
              <p className="helper">
                Review the text above before copying it to your clipboard.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={handleCopy}
                >
                  Copy text
                </button>
                <button type="button" className="button" onClick={onClose}>
                  Cancel
                </button>
              </div>
            </>
          )}

          {dialog.type === 'reset' && (
            <>
              <p className="dialog-text">
                Resetting clears your current request, analysis, client reply,
                and brief edits from this browser tab. Export a PDF first if you
                want to keep a copy.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={onConfirmReset}
                >
                  Reset session
                </button>
                <button type="button" className="button" onClick={onClose}>
                  Keep editing
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}

export default PreviewDialog;
