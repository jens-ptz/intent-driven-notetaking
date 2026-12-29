import { useEffect, useMemo, useRef, useState } from 'react';
import { insertCodeBlock } from '@platejs/code-block';
import { CODE_DRAWING_TYPE, insertCodeDrawing, VIEW_MODE } from '@platejs/code-drawing';
import { insertColumnGroup } from '@platejs/layout';
import { ListStyleType, toggleList } from '@platejs/list';
import { insertEquation } from '@platejs/math';
import { insertImage } from '@platejs/media';
import { AudioPlugin, VideoPlugin } from '@platejs/media/react';
import { insertTable } from '@platejs/table';
import {
  Code2,
  Columns2,
  FileAudio,
  FileVideo,
  Heading1,
  Heading2,
  Image as ImageIcon,
  List,
  ListChecks,
  ListOrdered,
  Quote,
  Sigma,
  Sparkles,
  Table as TableIcon,
  Workflow,
} from 'lucide-react';
import type { Value } from 'platejs';
import { Plate, PlateContent, usePlateEditor } from 'platejs/react';
import { PlainMarkdownEditor } from '../PlainMarkdownEditor';
import type { MarkdownEditorProps } from '../types';
import { FloatingToolbar } from './FloatingToolbar';
import { createMarkdownPlusPlusPlugins, DEFAULT_NODE_COMPONENTS } from './plugins';

type EditorSurface = 'rich' | 'source';

function emptyValue(): Value {
  return [{ type: 'p', children: [{ text: '' }] }];
}

function safeDeserialize(
  editor: { api: { markdown?: { deserialize: (md: string) => Value } } },
  markdown: string,
): Value {
  if (!markdown || !editor.api.markdown) {
    return emptyValue();
  }
  try {
    const nodes = editor.api.markdown.deserialize(markdown);
    return Array.isArray(nodes) && nodes.length > 0 ? nodes : emptyValue();
  } catch {
    return markdown.split('\n').map((line) => ({ type: 'p', children: [{ text: line }] }));
  }
}

function safeSerialize(
  editor: { api: { markdown?: { serialize: () => string } } },
): string {
  if (!editor.api.markdown) {
    return '';
  }
  try {
    return editor.api.markdown
      .serialize()
      .replace(/\u200B/g, '')
      .replace(/\n+$/, '');
  } catch {
    return '';
  }
}

/**
 * Isolated Plate.js v53 Markdown++ WYSIWYG editor implementing `MarkdownEditorProps`.
 *
 * All Plate imports stay inside `components/editor/plate/`, so swapping the
 * editor engine later never touches `NoteEditorPage.tsx`.
 */
export function PlateEditor({
  id = 'editor-text',
  ariaLabel = 'Body (markdown)',
  testId = 'editor-text',
  value,
  onChange,
  placeholder = 'Write your note… type / for blocks or # / - / [] for shortcuts',
  onAiRequest,
}: MarkdownEditorProps): JSX.Element {
  const [surface, setSurface] = useState<EditorSurface>('rich');
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastMarkdownRef = useRef<string>(value);
  const syncingExternalRef = useRef(false);

  const plugins = useMemo(() => createMarkdownPlusPlusPlugins(), []);

  const editor = usePlateEditor({
    plugins,
    override: {
      components: DEFAULT_NODE_COMPONENTS,
    },
    value: (ed) => safeDeserialize(ed as unknown as Parameters<typeof safeDeserialize>[0], value),
  });

  // Sync external value changes (initial API load, Note Template selection, or switching back from Source mode).
  useEffect(() => {
    if (value === lastMarkdownRef.current) {
      return;
    }
    syncingExternalRef.current = true;
    lastMarkdownRef.current = value;
    const nextNodes = safeDeserialize(
      editor as unknown as Parameters<typeof safeDeserialize>[0],
      value,
    );
    editor.tf.setValue(nextNodes);
    syncingExternalRef.current = false;
  }, [editor, value]);

  // Listen for `/ai` slash command event.
  useEffect(() => {
    const onOpenAi = (): void => setAiOpen(true);
    window.addEventListener('plate-editor:open-ai', onOpenAi);
    return () => window.removeEventListener('plate-editor:open-ai', onOpenAi);
  }, []);

  function handlePlateChange(): void {
    if (syncingExternalRef.current) {
      return;
    }
    const nextMd = safeSerialize(editor as unknown as Parameters<typeof safeSerialize>[0]);
    if (nextMd !== lastMarkdownRef.current) {
      lastMarkdownRef.current = nextMd;
      onChange(nextMd);
    }
  }

  async function submitAiPrompt(): Promise<void> {
    const prompt = aiPrompt.trim();
    if (!prompt) return;
    if (!onAiRequest) {
      setAiStatus(
        'AI plugin is wired and ready — connect your Claude or Gemini API callback via `onAiRequest` to generate text here.',
      );
      return;
    }
    setAiBusy(true);
    setAiStatus(null);
    try {
      const selectedText = editor.selection ? editor.api.string(editor.selection) : undefined;
      const result = await onAiRequest({
        prompt,
        selectedText,
        documentMarkdown: value,
      });
      if (result.trim()) {
        const nodes = safeDeserialize(
          editor as unknown as Parameters<typeof safeDeserialize>[0],
          result,
        );
        editor.tf.insertNodes(nodes);
        setAiPrompt('');
        setAiOpen(false);
      }
    } catch (err) {
      setAiStatus(err instanceof Error ? err.message : 'AI request failed');
    } finally {
      setAiBusy(false);
    }
  }

  const toolbarBtn =
    'inline-flex h-7 items-center gap-1 rounded px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground';

  return (
    <div
      data-testid="plate-editor-shell"
      className="overflow-visible rounded-md border border-input bg-[#fcfcfc] shadow-xs dark:bg-background"
    >
      {/* Compact top bar: block inserts + Rich/Source switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-neutral-50/90 px-2 py-1.5 dark:bg-muted/40">
        {surface === 'rich' ? (
          <div className="flex flex-wrap items-center gap-0.5">
            <button
              type="button"
              title="Heading 1"
              onClick={() => {
                editor.tf.toggleBlock('h1');
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <Heading1 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Heading 2"
              onClick={() => {
                editor.tf.toggleBlock('h2');
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <Heading2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Checklist"
              onClick={() => {
                toggleList(editor, { listStyleType: 'todo' });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <ListChecks className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Bulleted list"
              onClick={() => {
                toggleList(editor, { listStyleType: ListStyleType.Disc });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Numbered list"
              onClick={() => {
                toggleList(editor, { listStyleType: ListStyleType.Decimal });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Blockquote"
              onClick={() => {
                editor.tf.toggleBlock('blockquote');
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-border" />
            <button
              type="button"
              title="Code block"
              onClick={() => {
                insertCodeBlock(editor);
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <Code2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Mermaid diagram"
              data-testid="plate-toolbar-mermaid"
              onClick={() => {
                insertCodeDrawing(editor, {
                  data: {
                    drawingType: CODE_DRAWING_TYPE.Mermaid,
                    drawingMode: VIEW_MODE.Both,
                    code: 'graph TD\n  A[Premise] --> B[Conclusion]',
                  },
                });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <Workflow className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Mermaid</span>
            </button>
            <button
              type="button"
              title="LaTeX formula"
              onClick={() => {
                insertEquation(editor);
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <Sigma className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Formula</span>
            </button>
            <button
              type="button"
              title="Table"
              onClick={() => {
                insertTable(editor, { colCount: 3, rowCount: 3, header: true });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <TableIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="2 Columns"
              onClick={() => {
                insertColumnGroup(editor, { columns: 2, select: true });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-border" />
            <button
              type="button"
              title="Image"
              onClick={() => {
                insertImage(editor, '');
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Audio"
              onClick={() => {
                editor.tf.insertNodes({ type: AudioPlugin.key, url: '', children: [{ text: '' }] });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <FileAudio className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Video"
              onClick={() => {
                editor.tf.insertNodes({ type: VideoPlugin.key, url: '', children: [{ text: '' }] });
                editor.tf.focus();
              }}
              className={toolbarBtn}
            >
              <FileVideo className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-border" />
            <button
              type="button"
              title="Ask AI (Claude / Gemini)"
              data-testid="plate-toolbar-ai"
              onClick={() => setAiOpen((prev) => !prev)}
              className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-primary hover:bg-accent"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI</span>
            </button>
          </div>
        ) : (
          <span className="px-1 text-xs text-muted-foreground">Raw Markdown source</span>
        )}

        <div
          role="group"
          aria-label="Editor surface"
          className="inline-flex shrink-0 items-center rounded border bg-background p-0.5 text-xs"
        >
          <button
            type="button"
            aria-pressed={surface === 'rich'}
            data-testid="editor-surface-rich"
            onClick={() => setSurface('rich')}
            className={`rounded-sm px-2 py-0.5 font-medium transition-colors ${
              surface === 'rich'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Rich (Plate)
          </button>
          <button
            type="button"
            aria-pressed={surface === 'source'}
            data-testid="editor-surface-source"
            onClick={() => setSurface('source')}
            className={`rounded-sm px-2 py-0.5 font-medium transition-colors ${
              surface === 'source'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Markdown
          </button>
        </div>
      </div>

      {/* Inline AI Prompt Bar (Claude / Gemini integration hook) */}
      {aiOpen && surface === 'rich' ? (
        <div
          data-testid="plate-ai-bar"
          className="space-y-1.5 border-b bg-primary/5 px-3 py-2 text-xs"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
            <input
              type="text"
              autoFocus
              value={aiPrompt}
              onChange={(event) => setAiPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void submitAiPrompt();
                } else if (event.key === 'Escape') {
                  setAiOpen(false);
                }
              }}
              placeholder="Ask Claude or Gemini to draft, summarize, or rewrite…"
              className="min-w-0 flex-1 rounded border border-input bg-background px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <button
              type="button"
              disabled={aiBusy || aiPrompt.trim().length === 0}
              onClick={() => void submitAiPrompt()}
              className="rounded bg-primary px-2.5 py-1 font-medium text-primary-foreground disabled:opacity-50"
            >
              {aiBusy ? 'Working…' : 'Run'}
            </button>
            <button
              type="button"
              onClick={() => setAiOpen(false)}
              className="rounded px-1.5 py-1 text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
          {aiStatus ? <p className="text-muted-foreground">{aiStatus}</p> : null}
        </div>
      ) : null}

      {surface === 'rich' ? (
        <div ref={containerRef} className="relative">
          <Plate editor={editor} onChange={handlePlateChange}>
            <FloatingToolbar containerRef={containerRef} onOpenAi={() => setAiOpen(true)} />
            <PlateContent
              id={id}
              aria-label={ariaLabel}
              data-testid={testId}
              placeholder={placeholder}
              className="min-h-[20rem] rounded-b-md bg-[#fcfcfc] px-4 py-3 text-sm focus:outline-none dark:bg-background"
            />
          </Plate>
        </div>
      ) : (
        <div className="p-2">
          <PlainMarkdownEditor
            id={id}
            ariaLabel={ariaLabel}
            testId={testId}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
          />
        </div>
      )}
    </div>
  );
}
