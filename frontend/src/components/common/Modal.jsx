import { useEffect, useId, useRef } from 'react';

// Yerel <dialog> ile erişilebilir pencere: odak tuzağı ve Escape ile kapanma tarayıcıdan gelir.
// İki kullanım da çalışır:
//   {acik && <Modal title=… onClose=…>…</Modal>}        (koşullu gösterim)
//   <Modal open={acik} title=… onClose=…>…</Modal>
export function Modal({ open = true, title, onClose, children, footer, size = 'md' }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={`modal modal-${size}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose(); // arka plana tıklama
      }}
    >
      {open && (
        <div className="modal__content">
          <header className="modal__header">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="modal__close" onClick={onClose} aria-label="Kapat">
              ×
            </button>
          </header>
          <div className="modal__body">{children}</div>
          {footer && <footer className="modal__footer">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
