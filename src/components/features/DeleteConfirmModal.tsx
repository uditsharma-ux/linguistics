import React, { useEffect, useRef } from 'react';

interface DeleteConfirmModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

const btn =
  'rounded-[2px] border border-burgundy px-4 py-[10px] text-label font-semibold uppercase tracking-[0.08em] ' +
  'transition-colors duration-150 ease-out motion-reduce:transition-none ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy';

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({ onConfirm, onCancel }) => {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCancel();
      return;
    }
    if (e.key === 'Tab') {
      const items = dialogRef.current?.querySelectorAll<HTMLElement>('button');
      if (!items || items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      data-testid="delete-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        onKeyDown={handleKeyDown}
        className="w-full max-w-sm rounded-[2px] bg-white p-6 shadow-md"
      >
        <h2 id="delete-modal-title" className="m-0 text-[16px] font-medium text-gray-900">
          Remove this look from your wardrobe?
        </h2>
        <p className="mt-2 text-[12px] text-gray-600">This action cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className={`${btn} bg-white text-burgundy hover:bg-ivory`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${btn} bg-burgundy text-white hover:bg-burgundy-dark`}
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
};
