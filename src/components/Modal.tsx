import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { lockScroll, token, wait } from '../lib/hooks';
import { cx } from '../lib/rich';

const CloseContext = createContext<() => Promise<void>>(async () => {});

/** Inside a Modal: call to close it with its exit animation. */
export const useModalClose = () => useContext(CloseContext);

interface ModalProps {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  label?: string;
  className?: string;
  children: ReactNode;
  /** Runs right after the dialog opens (for custom entrance animations). */
  onEnter?: (dialog: HTMLDialogElement) => void;
  /** Runs before the dialog closes; may return a promise to wait for. */
  onExit?: () => Promise<unknown> | void;
}

/** Native <dialog>: focus is trapped, Esc closes, the page behind is inert. */
export function Modal({ open, onClose, labelledBy, label, className, children, onEnter, onExit }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const exiting = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const enterRef = useRef(onEnter);
  enterRef.current = onEnter;
  const exitRef = useRef(onExit);
  exitRef.current = onExit;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      d.showModal();
      lockScroll(true);
      enterRef.current?.(d);
    } else if (!open && d.open) {
      d.close();
      lockScroll(false);
    }
  }, [open]);

  useEffect(
    () => () => {
      if (ref.current?.open) lockScroll(false);
    },
    [],
  );

  const requestClose = useCallback(async () => {
    const d = ref.current;
    if (!d || !d.open || exiting.current) return;
    exiting.current = true;
    // Exit is shorter than enter (--dur-large-exit); under reduced motion it is a 150 ms fade.
    d.classList.add('is-closing');
    await Promise.all([exitRef.current?.(), wait(token('--dur-large-exit'))]);
    d.classList.remove('is-closing');
    d.close();
    lockScroll(false);
    exiting.current = false;
    const back = returnFocus.current;
    if (back && document.contains(back)) back.focus({ preventScroll: true });
    closeRef.current();
  }, []);

  return (
    <dialog
      ref={ref}
      className={cx('modal', className)}
      aria-labelledby={labelledBy}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        void requestClose();
      }}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t === e.currentTarget || t.hasAttribute('data-scrim')) void requestClose();
      }}
    >
      <CloseContext.Provider value={requestClose}>{open ? children : null}</CloseContext.Provider>
    </dialog>
  );
}

export function CloseButton({ className, label = 'Close' }: { className?: string; label?: string }) {
  const close = useModalClose();
  return (
    <button type="button" className={cx('close-btn', className)} onClick={() => void close()} aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M5 5l14 14M19 5L5 19" />
      </svg>
    </button>
  );
}
