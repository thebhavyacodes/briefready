import type { MouseEvent } from 'react';
import type { CopyText, Preview } from '../types';
import { useEffect, useRef } from 'react';

function PreviewDialog({ dialog, onClose, onCopyText, onConfirmReset }: {
  dialog: Preview | null;
  onClose: () => void;
  onCopyText: CopyText;
  onConfirmReset: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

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

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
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
                BriefHinge sends the client text you submit directly to your
                Express backend. It calls Gemini first and uses OpenRouter if
                Gemini models fail and OpenRouter is configured. The backend
                checks supporting quotes against the submitted text.
              </p>
              <div className="route-box">
                <p className="route-box-title">Active processing route</p>
                <p className="route-flow">
                  Browser → Express backend → Gemini or OpenRouter
                </p>
                <p className="helper">
                  Provider API keys stay on the server. Brief edits and checklists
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
