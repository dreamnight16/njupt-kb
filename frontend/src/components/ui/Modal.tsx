'use client';

import { ReactNode, useEffect, useRef } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

// Native <dialog> gives the layer Esc handling, focus containment and focus
// restoration to the trigger; the fixed layer styles it as .d3-dialog.
export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (isOpen && !element.open) element.showModal();
    if (!isOpen && element.open) element.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      className="d3-dialog"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {title ? (
        <div className="d3-dialog__head">
          <h2 className="d3-dialog__title">{title}</h2>
          <button type="button" className="d3-dialog__close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
      ) : null}
      <div className="d3-dialog__body">{children}</div>
    </dialog>
  );
}
