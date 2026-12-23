import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';

interface ConfirmDialogProps {
  /** Prefix of the test identifiers: `<id>-dialog`, `-backdrop`, `-cancel`, `-confirm`. */
  testId: string;
  title: string;
  description: ReactNode;
  /** The safe answer: nothing happens. Also given by Escape and the backdrop. */
  cancelLabel: string;
  confirmLabel: string;
  /** Styles the confirming answer as one that loses something. */
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * A question asked inside the page before something that cannot simply be
 * taken back. Focus starts on the safe answer, Escape and the backdrop give
 * it, and Tab stays within the two answers. Portalled to the body so the
 * backdrop also covers the header and the sidebar.
 */
export function ConfirmDialog({
  testId,
  title,
  description,
  cancelLabel,
  confirmLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps): JSX.Element {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    const buttons = Array.from(dialogRef.current?.querySelectorAll('button') ?? []);
    buttons[0]?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancelRef.current();
      } else if (event.key === 'Tab' && buttons.length > 0) {
        event.preventDefault();
        const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const step = event.shiftKey ? -1 : 1;
        buttons[(current + step + buttons.length) % buttons.length]?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  return createPortal(
    <div
      data-testid={`${testId}-backdrop`}
      onClick={onCancel}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${testId}-title`}
        aria-describedby={`${testId}-description`}
        data-testid={`${testId}-dialog`}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-lg border bg-popover p-5 text-popover-foreground shadow-lg"
      >
        <h2 id={`${testId}-title`} className="text-base font-semibold">
          {title}
        </h2>
        <p id={`${testId}-description`} className="mt-1.5 text-sm text-muted-foreground">
          {description}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" data-testid={`${testId}-cancel`} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            data-testid={`${testId}-confirm`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
