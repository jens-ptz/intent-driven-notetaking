import { useEffect, useState, type RefObject } from 'react';
import { triggerFloatingLink } from '@platejs/link/react';
import { insertInlineEquation } from '@platejs/math';
import { Bold, Code, Italic, Link2, Sigma, Sparkles, Strikethrough, Underline } from 'lucide-react';
import { useEditorRef, useEditorSelection } from 'platejs/react';

export function FloatingToolbar({
  containerRef,
  onOpenAi,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  onOpenAi: () => void;
}): JSX.Element | null {
  const editor = useEditorRef();
  const selection = useEditorSelection();
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!selection || editor.api.isCollapsed()) {
      setCoords(null);
      return;
    }
    const domSelection = window.getSelection();
    const container = containerRef.current;
    if (!domSelection || domSelection.rangeCount === 0 || !container) {
      setCoords(null);
      return;
    }
    const text = domSelection.toString().trim();
    if (!text) {
      setCoords(null);
      return;
    }
    const rect = domSelection.getRangeAt(0).getBoundingClientRect();
    const hostRect = container.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setCoords(null);
      return;
    }
    const left = Math.max(8, Math.min(rect.left - hostRect.left + rect.width / 2, hostRect.width - 140));
    const top = Math.max(4, rect.top - hostRect.top - 42);
    setCoords({ top, left });
  }, [selection, editor, containerRef]);

  if (!coords) {
    return null;
  }

  function runMark(mark: string): void {
    editor.tf.toggleMark(mark);
    editor.tf.focus();
  }

  return (
    <div
      data-testid="plate-floating-toolbar"
      style={{ top: coords.top, left: coords.left }}
      onMouseDown={(event) => event.preventDefault()}
      className="absolute z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
    >
      <button
        type="button"
        title="Bold"
        onClick={() => runMark('bold')}
        className="rounded p-1.5 hover:bg-accent"
      >
        <Bold className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Italic"
        onClick={() => runMark('italic')}
        className="rounded p-1.5 hover:bg-accent"
      >
        <Italic className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Underline"
        onClick={() => runMark('underline')}
        className="rounded p-1.5 hover:bg-accent"
      >
        <Underline className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Strikethrough"
        onClick={() => runMark('strikethrough')}
        className="rounded p-1.5 hover:bg-accent"
      >
        <Strikethrough className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Inline code"
        onClick={() => runMark('code')}
        className="rounded p-1.5 hover:bg-accent"
      >
        <Code className="h-3.5 w-3.5" />
      </button>
      <span className="mx-0.5 h-4 w-px bg-border" />
      <button
        type="button"
        title="Link"
        onClick={() => {
          const url = window.prompt('Link URL:', 'https://');
          if (url) {
            triggerFloatingLink(editor, { focused: true });
            editor.tf.wrapNodes(
              { type: 'a', url, children: [] } as never,
              { split: true },
            );
          }
        }}
        className="rounded p-1.5 hover:bg-accent"
      >
        <Link2 className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Inline formula"
        onClick={() => {
          const selectedText = editor.api.string(editor.selection) || 'E = mc^2';
          insertInlineEquation(editor, selectedText);
        }}
        className="rounded p-1.5 hover:bg-accent"
      >
        <Sigma className="h-3.5 w-3.5" />
      </button>
      <span className="mx-0.5 h-4 w-px bg-border" />
      <button
        type="button"
        title="Ask AI (Claude / Gemini)"
        onClick={onOpenAi}
        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-primary hover:bg-accent"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span>AI</span>
      </button>
    </div>
  );
}
