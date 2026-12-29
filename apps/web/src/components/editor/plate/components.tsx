import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CODE_DRAWING_TYPE,
  CODE_DRAWING_TYPE_ARRAY,
  insertCodeDrawing,
  VIEW_MODE,
  VIEW_MODE_ARRAY,
  type CodeDrawingData,
  type TCodeDrawingElement,
  type ViewMode,
} from '@platejs/code-drawing';
import { insertCodeBlock } from '@platejs/code-block';
import { useComboboxInput } from '@platejs/combobox/react';
import { insertColumnGroup } from '@platejs/layout';
import { isOrderedList, ListStyleType, toggleList } from '@platejs/list';
import { useTodoListElement, useTodoListElementState } from '@platejs/list/react';
import { insertEquation, insertInlineEquation } from '@platejs/math';
import { insertImage } from '@platejs/media';
import { AudioPlugin, MediaEmbedPlugin, VideoPlugin } from '@platejs/media/react';
import {
  deleteColumn,
  deleteRow,
  deleteTable,
  insertTable,
  insertTableColumn,
  insertTableRow,
} from '@platejs/table';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import mermaid from 'mermaid';
import {
  Columns2,
  Columns3,
  Code2,
  FileAudio,
  FileVideo,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Sigma,
  Sparkles,
  Table as TableIcon,
  Workflow,
} from 'lucide-react';
import {
  PlateElement,
  PlateLeaf,
  useEditorRef,
  type PlateElementProps,
  type PlateLeafProps,
  type RenderNodeWrapperProps,
} from 'platejs/react';

let mermaidInitialized = false;
function ensureMermaid(): void {
  if (mermaidInitialized) return;
  mermaidInitialized = true;
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral' });
}

// --- Basic Blocks & Leaves --------------------------------------------------

export function ParagraphElement(props: PlateElementProps): JSX.Element {
  return (
    <PlateElement {...props} className="my-1 leading-relaxed">
      {props.children}
    </PlateElement>
  );
}

const HEADING_CLASSES: Record<number, string> = {
  1: 'mt-5 mb-2 text-2xl font-bold tracking-tight',
  2: 'mt-4 mb-2 text-xl font-semibold tracking-tight',
  3: 'mt-3 mb-1.5 text-lg font-semibold',
  4: 'mt-2.5 mb-1 text-base font-semibold',
  5: 'mt-2 mb-1 text-sm font-semibold',
  6: 'mt-2 mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground',
};

export function HeadingElement(props: PlateElementProps & { level: 1 | 2 | 3 | 4 | 5 | 6 }): JSX.Element {
  const { level, ...rest } = props;
  const tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  return (
    <PlateElement {...rest} as={tag} className={HEADING_CLASSES[level]}>
      {props.children}
    </PlateElement>
  );
}

export function BlockquoteElement(props: PlateElementProps): JSX.Element {
  return (
    <PlateElement
      {...props}
      as="blockquote"
      className="my-2 border-l-2 border-primary/50 pl-4 italic text-muted-foreground"
    >
      {props.children}
    </PlateElement>
  );
}

export function HorizontalRuleElement(props: PlateElementProps): JSX.Element {
  return (
    <PlateElement {...props} className="my-4">
      <div contentEditable={false}>
        <hr className="border-t border-border" />
      </div>
      {props.children}
    </PlateElement>
  );
}

export function CodeLeaf(props: PlateLeafProps): JSX.Element {
  return (
    <PlateLeaf
      {...props}
      as="code"
      className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.875em]"
    >
      {props.children}
    </PlateLeaf>
  );
}

export function HighlightLeaf(props: PlateLeafProps): JSX.Element {
  return (
    <PlateLeaf {...props} as="mark" className="rounded bg-amber-200/70 px-0.5 dark:bg-amber-500/30">
      {props.children}
    </PlateLeaf>
  );
}

export function LinkElement(props: PlateElementProps): JSX.Element {
  const url = String((props.element as { url?: string }).url ?? '');
  return (
    <PlateElement
      {...props}
      as="a"
      attributes={{
        ...props.attributes,
        href: url,
        target: '_blank',
        rel: 'noopener noreferrer',
      }}
      className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
    >
      {props.children}
    </PlateElement>
  );
}

// --- Lists & Checkboxes -----------------------------------------------------

function TodoListWrapper({ element, children }: { element: PlateElementProps['element']; children: ReactNode }): JSX.Element {
  const state = useTodoListElementState({ element });
  const { checkboxProps } = useTodoListElement(state);
  const indent = Number((element as { indent?: number }).indent ?? 1);
  return (
    <div
      className="my-0.5 flex items-start gap-2"
      style={{ paddingLeft: `${Math.max(0, indent - 1) * 1.5}rem` }}
    >
      <span contentEditable={false} className="mt-1 flex shrink-0 select-none items-center">
        <input
          type="checkbox"
          checked={Boolean(checkboxProps.checked)}
          onMouseDown={checkboxProps.onMouseDown}
          onChange={(event) => checkboxProps.onCheckedChange(event.target.checked)}
          className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
        />
      </span>
      <div className={`min-w-0 flex-1 ${checkboxProps.checked ? 'text-muted-foreground line-through' : ''}`}>
        {children}
      </div>
    </div>
  );
}

export function ListBelowNodes(props: RenderNodeWrapperProps) {
  const element = props.element as PlateElementProps['element'] & {
    listStyleType?: string;
    listStart?: number;
    indent?: number;
  };
  if (!element.listStyleType) return undefined;

  if (element.listStyleType === 'todo') {
    return ({ children }: { children: ReactNode }) => (
      <TodoListWrapper element={element}>{children}</TodoListWrapper>
    );
  }

  const ordered = isOrderedList(element);
  const indent = Number(element.indent ?? 1);
  return ({ children }: { children: ReactNode }) => {
    const Tag = ordered ? 'ol' : 'ul';
    return (
      <Tag
        start={element.listStart}
        style={{
          listStyleType: element.listStyleType,
          paddingLeft: `${indent * 1.5}rem`,
        }}
        className="my-0.5"
      >
        <li>{children}</li>
      </Tag>
    );
  };
}

// --- Code Block -------------------------------------------------------------

export function CodeBlockElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const lang = String((props.element as { lang?: string }).lang ?? '');

  function setLang(next: string): void {
    const path = editor.api.findPath(props.element);
    if (path) {
      editor.tf.setNodes({ lang: next } as Record<string, unknown>, { at: path });
    }
  }

  return (
    <PlateElement {...props} className="my-3 overflow-hidden rounded-md border bg-muted/50">
      <div
        contentEditable={false}
        className="flex items-center justify-between border-b bg-muted/80 px-3 py-1 text-xs text-muted-foreground"
      >
        <span>Code block</span>
        <input
          type="text"
          value={lang}
          onChange={(event) => setLang(event.target.value)}
          placeholder="language (ts, bash, ...)"
          className="w-36 rounded border border-input bg-background px-2 py-0.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
        <code>{props.children}</code>
      </pre>
    </PlateElement>
  );
}

export function CodeLineElement(props: PlateElementProps): JSX.Element {
  return (
    <PlateElement {...props} className="block min-h-[1.25rem]">
      {props.children}
    </PlateElement>
  );
}

// --- Code Drawing (Mermaid / PlantUML / Graphviz / Flowchart) ---------------

export function CodeDrawingElement(props: PlateElementProps<TCodeDrawingElement>): JSX.Element {
  const editor = useEditorRef();
  const renderId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const data: CodeDrawingData = props.element.data ?? {};
  const drawingType = data.drawingType ?? CODE_DRAWING_TYPE.Mermaid;
  const drawingMode: ViewMode = data.drawingMode ?? VIEW_MODE.Both;
  const code = data.code ?? 'graph TD\n  A[Idea] --> B[Note]';

  const [svg, setSvg] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);

  function updateData(patch: Partial<CodeDrawingData>): void {
    const path = editor.api.findPath(props.element);
    if (!path) return;
    editor.tf.setNodes(
      { data: { ...data, drawingType, drawingMode, code, ...patch } } as Partial<TCodeDrawingElement>,
      { at: path },
    );
  }

  useEffect(() => {
    let cancelled = false;
    if (drawingType !== CODE_DRAWING_TYPE.Mermaid) {
      setSvg('');
      setRenderError(`Live preview is enabled for Mermaid; ${drawingType} is stored as source.`);
      return;
    }
    const trimmed = code.trim();
    if (!trimmed) {
      setSvg('');
      setRenderError(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        ensureMermaid();
        const result = await mermaid.render(`plate-mermaid-${renderId}-${Date.now()}`, trimmed);
        if (!cancelled) {
          setSvg(result.svg);
          setRenderError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Invalid Mermaid syntax');
        }
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code, drawingType, renderId]);

  const showCode = drawingMode === VIEW_MODE.Both || drawingMode === VIEW_MODE.Code;
  const showPreview = drawingMode === VIEW_MODE.Both || drawingMode === VIEW_MODE.Image;

  return (
    <PlateElement {...props} className="my-3">
      <div
        contentEditable={false}
        data-testid="plate-mermaid-block"
        className="overflow-hidden rounded-md border bg-card shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/60 px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2">
            <Workflow className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-medium">Diagram</span>
            <select
              aria-label="Diagram type"
              value={drawingType}
              onChange={(event) => updateData({ drawingType: event.target.value as CodeDrawingData['drawingType'] })}
              className="rounded border border-input bg-background px-1.5 py-0.5 text-xs"
            >
              {CODE_DRAWING_TYPE_ARRAY.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1">
            {VIEW_MODE_ARRAY.map((mode) => (
              <button
                key={mode.value}
                type="button"
                onClick={() => updateData({ drawingMode: mode.value })}
                className={`rounded px-2 py-0.5 text-xs transition-colors ${
                  drawingMode === mode.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {mode.label === 'Image' ? 'Preview' : mode.label}
              </button>
            ))}
          </div>
        </div>
        <div className={`grid gap-0 ${showCode && showPreview ? 'md:grid-cols-2 md:divide-x' : ''}`}>
          {showCode ? (
            <textarea
              aria-label="Diagram code"
              rows={6}
              value={code}
              onChange={(event) => updateData({ code: event.target.value })}
              className="w-full resize-y bg-muted/20 p-3 font-mono text-xs focus:outline-none"
              placeholder="graph TD&#10;  A[Start] --> B[End]"
            />
          ) : null}
          {showPreview ? (
            <div className="flex min-h-[10rem] items-center justify-center overflow-x-auto p-4">
              {renderError ? (
                <p className="text-xs text-amber-700 dark:text-amber-400">{renderError}</p>
              ) : svg ? (
                <div
                  className="max-w-full [&_svg]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              ) : (
                <p className="text-xs text-muted-foreground">Enter Mermaid syntax to preview…</p>
              )}
            </div>
          ) : null}
        </div>
      </div>
      {props.children}
    </PlateElement>
  );
}

// --- Formulas (KaTeX Block & Inline Equations) ------------------------------

function renderKatexHtml(tex: string, displayMode: boolean): { html: string; error?: string } {
  if (!tex.trim()) {
    return { html: '' };
  }
  try {
    return {
      html: katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: false,
      }),
    };
  } catch (err) {
    return { html: '', error: err instanceof Error ? err.message : 'Invalid LaTeX' };
  }
}

export function EquationElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const texExpression = String((props.element as { texExpression?: string }).texExpression ?? '');
  const [editing, setEditing] = useState(texExpression.trim().length === 0);
  const rendered = useMemo(() => renderKatexHtml(texExpression, true), [texExpression]);

  function setTex(next: string): void {
    const path = editor.api.findPath(props.element);
    if (path) {
      editor.tf.setNodes({ texExpression: next } as Record<string, unknown>, { at: path });
    }
  }

  return (
    <PlateElement {...props} className="my-3">
      <div
        contentEditable={false}
        className="rounded-md border bg-muted/25 px-4 py-3 transition-colors hover:border-primary/40"
      >
        {editing ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-medium">Block formula (LaTeX)</span>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded bg-primary px-2 py-0.5 text-xs text-primary-foreground"
              >
                Done
              </button>
            </div>
            <textarea
              rows={2}
              autoFocus
              value={texExpression}
              onChange={(event) => setTex(event.target.value)}
              placeholder="e.g. \int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}"
              className="w-full rounded border border-input bg-background p-2 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        ) : null}
        <div
          onClick={() => setEditing(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') setEditing(true);
          }}
          className="cursor-pointer overflow-x-auto py-1 text-center"
        >
          {rendered.html ? (
            <span dangerouslySetInnerHTML={{ __html: rendered.html }} />
          ) : (
            <span className="text-xs italic text-muted-foreground">Click to enter LaTeX formula…</span>
          )}
        </div>
      </div>
      {props.children}
    </PlateElement>
  );
}

export function InlineEquationElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const texExpression = String((props.element as { texExpression?: string }).texExpression ?? '');
  const [editing, setEditing] = useState(texExpression.trim().length === 0);
  const rendered = useMemo(() => renderKatexHtml(texExpression, false), [texExpression]);

  function setTex(next: string): void {
    const path = editor.api.findPath(props.element);
    if (path) {
      editor.tf.setNodes({ texExpression: next } as Record<string, unknown>, { at: path });
    }
  }

  return (
    <PlateElement {...props} as="span" className="relative mx-0.5 inline-block align-baseline">
      <span
        contentEditable={false}
        onClick={() => setEditing((prev) => !prev)}
        className="cursor-pointer rounded bg-muted/60 px-1.5 py-0.5 hover:bg-muted"
      >
        {rendered.html ? (
          <span dangerouslySetInnerHTML={{ __html: rendered.html }} />
        ) : (
          <span className="font-mono text-xs text-muted-foreground">$formula$</span>
        )}
      </span>
      {editing ? (
        <span
          contentEditable={false}
          className="absolute top-full left-0 z-30 mt-1 flex items-center gap-1 rounded-md border bg-popover p-1.5 shadow-md"
        >
          <input
            type="text"
            autoFocus
            value={texExpression}
            onChange={(event) => setTex(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === 'Escape') {
                event.preventDefault();
                setEditing(false);
              }
            }}
            placeholder="E = mc^2"
            className="w-44 rounded border border-input bg-background px-2 py-0.5 font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded bg-primary px-2 py-0.5 text-xs text-primary-foreground"
          >
            OK
          </button>
        </span>
      ) : null}
      {props.children}
    </PlateElement>
  );
}

// --- Tables -----------------------------------------------------------------

export function TableElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  return (
    <PlateElement {...props} className="my-3 space-y-1.5">
      <div data-testid="plate-table-block" className="space-y-1.5">
        <div
          contentEditable={false}
          className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
        >
          <button
            type="button"
            onClick={() => insertTableRow(editor)}
            className="rounded border px-2 py-0.5 hover:bg-accent hover:text-foreground"
          >
            + Row
          </button>
          <button
            type="button"
            onClick={() => insertTableColumn(editor)}
            className="rounded border px-2 py-0.5 hover:bg-accent hover:text-foreground"
          >
            + Col
          </button>
          <button
            type="button"
            onClick={() => deleteRow(editor)}
            className="rounded border px-2 py-0.5 hover:bg-accent hover:text-foreground"
          >
            - Row
          </button>
          <button
            type="button"
            onClick={() => deleteColumn(editor)}
            className="rounded border px-2 py-0.5 hover:bg-accent hover:text-foreground"
          >
            - Col
          </button>
          <button
            type="button"
            onClick={() => deleteTable(editor)}
            className="rounded border border-destructive/40 px-2 py-0.5 text-destructive hover:bg-destructive/10"
          >
            Delete table
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse rounded-md border text-sm">
            <tbody>{props.children}</tbody>
          </table>
        </div>
      </div>
    </PlateElement>
  );
}

export function TableRowElement(props: PlateElementProps): JSX.Element {
  return (
    <PlateElement {...props} as="tr" className="border-b last:border-b-0">
      {props.children}
    </PlateElement>
  );
}

export function TableCellElement(props: PlateElementProps & { isHeader?: boolean }): JSX.Element {
  const { isHeader, ...rest } = props;
  return (
    <PlateElement
      {...rest}
      as={isHeader ? 'th' : 'td'}
      className={`min-w-[6rem] border-r px-3 py-1.5 text-left align-top last:border-r-0 ${
        isHeader ? 'bg-muted/60 font-semibold' : ''
      }`}
    >
      {props.children}
    </PlateElement>
  );
}

// --- Multi-column Layout ----------------------------------------------------

export function ColumnGroupElement(props: PlateElementProps): JSX.Element {
  return (
    <PlateElement {...props} className="my-3">
      <div className="flex flex-col gap-3 rounded-md border border-dashed border-border/80 bg-muted/15 p-3 md:flex-row">
        {props.children}
      </div>
    </PlateElement>
  );
}

export function ColumnElement(props: PlateElementProps): JSX.Element {
  const width = (props.element as { width?: string }).width;
  return (
    <PlateElement
      {...props}
      className="min-w-0 flex-1 rounded border border-border/50 bg-background/80 p-2.5"
      style={width ? { flexBasis: width } : undefined}
    >
      {props.children}
    </PlateElement>
  );
}

// --- Media (Image, Audio, Video, Embed) -------------------------------------

function MediaUrlBar({
  label,
  url,
  onChangeUrl,
}: {
  label: string;
  url: string;
  onChangeUrl: (next: string) => void;
}): JSX.Element {
  return (
    <div className="flex items-center gap-2 border-b bg-muted/50 px-2.5 py-1 text-xs">
      <span className="shrink-0 font-medium text-muted-foreground">{label}</span>
      <input
        type="text"
        value={url}
        onChange={(event) => onChangeUrl(event.target.value)}
        placeholder="https://... or /api/v1/assets/<id>/content"
        className="min-w-0 flex-1 rounded border border-input bg-background px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      />
    </div>
  );
}

export function ImageElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const url = String((props.element as { url?: string }).url ?? '');
  const alt = String((props.element as { alt?: string }).alt ?? '');

  function setUrl(next: string): void {
    const path = editor.api.findPath(props.element);
    if (path) editor.tf.setNodes({ url: next } as Record<string, unknown>, { at: path });
  }

  return (
    <PlateElement {...props} className="my-3">
      <figure contentEditable={false} className="overflow-hidden rounded-md border bg-card">
        <MediaUrlBar label="Image" url={url} onChangeUrl={setUrl} />
        {url ? (
          <div className="flex justify-center p-2">
            <img src={url} alt={alt} className="max-h-96 rounded object-contain" />
          </div>
        ) : (
          <p className="p-4 text-center text-xs text-muted-foreground">Paste an image URL above</p>
        )}
      </figure>
      {props.children}
    </PlateElement>
  );
}

export function AudioElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const url = String((props.element as { url?: string }).url ?? '');

  function setUrl(next: string): void {
    const path = editor.api.findPath(props.element);
    if (path) editor.tf.setNodes({ url: next } as Record<string, unknown>, { at: path });
  }

  return (
    <PlateElement {...props} className="my-3">
      <div contentEditable={false} className="overflow-hidden rounded-md border bg-card">
        <MediaUrlBar label="Audio" url={url} onChangeUrl={setUrl} />
        <div className="p-3">
          {url ? (
            <audio controls src={url} className="w-full" />
          ) : (
            <p className="text-center text-xs text-muted-foreground">Paste an audio URL above</p>
          )}
        </div>
      </div>
      {props.children}
    </PlateElement>
  );
}

export function VideoElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const url = String((props.element as { url?: string }).url ?? '');

  function setUrl(next: string): void {
    const path = editor.api.findPath(props.element);
    if (path) editor.tf.setNodes({ url: next } as Record<string, unknown>, { at: path });
  }

  return (
    <PlateElement {...props} className="my-3">
      <div contentEditable={false} className="overflow-hidden rounded-md border bg-card">
        <MediaUrlBar label="Video" url={url} onChangeUrl={setUrl} />
        <div className="p-3">
          {url ? (
            <video controls src={url} className="max-h-96 w-full rounded" />
          ) : (
            <p className="text-center text-xs text-muted-foreground">Paste a video URL above</p>
          )}
        </div>
      </div>
      {props.children}
    </PlateElement>
  );
}

export function MediaEmbedElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const url = String((props.element as { url?: string }).url ?? '');

  function setUrl(next: string): void {
    const path = editor.api.findPath(props.element);
    if (path) editor.tf.setNodes({ url: next } as Record<string, unknown>, { at: path });
  }

  return (
    <PlateElement {...props} className="my-3">
      <div contentEditable={false} className="overflow-hidden rounded-md border bg-card">
        <MediaUrlBar label="Embed" url={url} onChangeUrl={setUrl} />
        <div className="p-3 text-center text-xs text-muted-foreground">
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline">
              {url}
            </a>
          ) : (
            'Paste a video or embed URL above'
          )}
        </div>
      </div>
      {props.children}
    </PlateElement>
  );
}

// --- `/` Slash-Command Powerbox Menu ----------------------------------------

interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  icon: ReactNode;
  run: (editor: ReturnType<typeof useEditorRef>) => void;
}

const SLASH_ITEMS: SlashCommandItem[] = [
  {
    id: 'h1',
    label: 'Heading 1',
    description: 'Large section heading',
    keywords: ['h1', 'title', 'heading'],
    icon: <Heading1 className="h-4 w-4" />,
    run: (editor) => editor.tf.toggleBlock('h1'),
  },
  {
    id: 'h2',
    label: 'Heading 2',
    description: 'Medium section heading',
    keywords: ['h2', 'subtitle', 'heading'],
    icon: <Heading2 className="h-4 w-4" />,
    run: (editor) => editor.tf.toggleBlock('h2'),
  },
  {
    id: 'h3',
    label: 'Heading 3',
    description: 'Small section heading',
    keywords: ['h3', 'heading'],
    icon: <Heading3 className="h-4 w-4" />,
    run: (editor) => editor.tf.toggleBlock('h3'),
  },
  {
    id: 'todo',
    label: 'Checklist',
    description: 'Interactive to-do list item',
    keywords: ['todo', 'checkbox', 'task', 'check'],
    icon: <ListChecks className="h-4 w-4" />,
    run: (editor) => toggleList(editor, { listStyleType: 'todo' }),
  },
  {
    id: 'ul',
    label: 'Bulleted list',
    description: 'Unordered list',
    keywords: ['bullet', 'list', 'ul'],
    icon: <List className="h-4 w-4" />,
    run: (editor) => toggleList(editor, { listStyleType: ListStyleType.Disc }),
  },
  {
    id: 'ol',
    label: 'Numbered list',
    description: 'Ordered list',
    keywords: ['number', 'ordered', 'ol', 'list'],
    icon: <ListOrdered className="h-4 w-4" />,
    run: (editor) => toggleList(editor, { listStyleType: ListStyleType.Decimal }),
  },
  {
    id: 'quote',
    label: 'Blockquote',
    description: 'Quoted text block',
    keywords: ['quote', 'blockquote'],
    icon: <Quote className="h-4 w-4" />,
    run: (editor) => editor.tf.toggleBlock('blockquote'),
  },
  {
    id: 'code',
    label: 'Code block',
    description: 'Fenced code block',
    keywords: ['code', 'snippet', 'pre'],
    icon: <Code2 className="h-4 w-4" />,
    run: (editor) => insertCodeBlock(editor),
  },
  {
    id: 'mermaid',
    label: 'Mermaid diagram',
    description: 'Live Mermaid diagram with code + preview',
    keywords: ['mermaid', 'diagram', 'flowchart', 'chart', 'graph'],
    icon: <Workflow className="h-4 w-4" />,
    run: (editor) =>
      insertCodeDrawing(editor, {
        data: {
          drawingType: CODE_DRAWING_TYPE.Mermaid,
          drawingMode: VIEW_MODE.Both,
          code: 'graph TD\n  A[Premise] --> B[Conclusion]',
        },
      }),
  },
  {
    id: 'equation',
    label: 'Block formula',
    description: 'Display LaTeX equation (KaTeX)',
    keywords: ['math', 'formula', 'equation', 'latex', 'katex'],
    icon: <Sigma className="h-4 w-4" />,
    run: (editor) => insertEquation(editor),
  },
  {
    id: 'inline-equation',
    label: 'Inline formula',
    description: 'Inline LaTeX expression',
    keywords: ['inline', 'math', 'formula', 'latex'],
    icon: <Sigma className="h-4 w-4" />,
    run: (editor) => insertInlineEquation(editor, 'E = mc^2'),
  },
  {
    id: 'table',
    label: 'Table',
    description: '3×3 GFM table',
    keywords: ['table', 'grid'],
    icon: <TableIcon className="h-4 w-4" />,
    run: (editor) => insertTable(editor, { colCount: 3, rowCount: 3, header: true }),
  },
  {
    id: 'columns-2',
    label: '2 Columns',
    description: 'Two-column layout block',
    keywords: ['columns', 'layout', '2'],
    icon: <Columns2 className="h-4 w-4" />,
    run: (editor) => insertColumnGroup(editor, { columns: 2, select: true }),
  },
  {
    id: 'columns-3',
    label: '3 Columns',
    description: 'Three-column layout block',
    keywords: ['columns', 'layout', '3'],
    icon: <Columns3 className="h-4 w-4" />,
    run: (editor) => insertColumnGroup(editor, { columns: 3, select: true }),
  },
  {
    id: 'image',
    label: 'Image',
    description: 'Embed image by URL',
    keywords: ['image', 'img', 'picture', 'photo'],
    icon: <ImageIcon className="h-4 w-4" />,
    run: (editor) => insertImage(editor, ''),
  },
  {
    id: 'audio',
    label: 'Audio',
    description: 'Embed audio player',
    keywords: ['audio', 'sound', 'podcast', 'mp3'],
    icon: <FileAudio className="h-4 w-4" />,
    run: (editor) =>
      editor.tf.insertNodes({ type: AudioPlugin.key, url: '', children: [{ text: '' }] }),
  },
  {
    id: 'video',
    label: 'Video',
    description: 'Embed video player',
    keywords: ['video', 'movie', 'mp4', 'youtube'],
    icon: <FileVideo className="h-4 w-4" />,
    run: (editor) =>
      editor.tf.insertNodes({ type: VideoPlugin.key, url: '', children: [{ text: '' }] }),
  },
  {
    id: 'embed',
    label: 'Media embed',
    description: 'Embed external media link',
    keywords: ['embed', 'media', 'youtube'],
    icon: <FileVideo className="h-4 w-4" />,
    run: (editor) =>
      editor.tf.insertNodes({ type: MediaEmbedPlugin.key, url: '', children: [{ text: '' }] }),
  },
  {
    id: 'hr',
    label: 'Divider',
    description: 'Horizontal rule',
    keywords: ['hr', 'divider', 'line'],
    icon: <Minus className="h-4 w-4" />,
    run: (editor) => editor.tf.insertNodes({ type: 'hr', children: [{ text: '' }] }),
  },
  {
    id: 'ai',
    label: 'Ask AI',
    description: 'Open Claude / Gemini AI prompt bar',
    keywords: ['ai', 'claude', 'gemini', 'write', 'assist'],
    icon: <Sparkles className="h-4 w-4" />,
    run: () => {
      window.dispatchEvent(new CustomEvent('plate-editor:open-ai'));
    },
  },
];

export function SlashInputElement(props: PlateElementProps): JSX.Element {
  const editor = useEditorRef();
  const ref = useRef<HTMLSpanElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const search = useMemo(() => {
    const raw = editor.api.string(props.element).replace(/^\//, '').trim().toLowerCase();
    return raw;
  }, [editor, props.element]);

  const matches = useMemo(() => {
    if (!search) return SLASH_ITEMS;
    return SLASH_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(search) ||
        item.keywords.some((kw) => kw.includes(search)),
    );
  }, [search]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  const { props: comboboxProps, removeInput } = useComboboxInput({
    cancelInputOnBlur: true,
    cancelInputOnEscape: true,
    cancelInputOnBackspace: true,
    ref,
  });

  function executeItem(item: SlashCommandItem): void {
    removeInput(true);
    editor.tf.focus();
    item.run(editor);
    editor.tf.focus();
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (matches.length === 0) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % matches.length);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + matches.length) % matches.length);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const item = matches[selectedIndex];
        if (item) executeItem(item);
      }
    }
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [matches, selectedIndex]);

  return (
    <PlateElement {...props} as="span" className="relative inline-block">
      <span
        ref={ref}
        {...comboboxProps}
        className="rounded bg-primary/10 px-1 font-mono text-sm text-primary"
      >
        {props.children}
      </span>
      <div
        contentEditable={false}
        data-testid="plate-slash-menu"
        className="absolute top-full left-0 z-50 mt-1 max-h-72 w-72 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg"
      >
        {matches.length === 0 ? (
          <p className="px-2.5 py-2 text-xs text-muted-foreground">No matching block…</p>
        ) : (
          matches.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                executeItem(item);
              }}
              onMouseEnter={() => setSelectedIndex(idx)}
              className={`flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-sm ${
                idx === selectedIndex ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50'
              }`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border bg-background text-muted-foreground">
                {item.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium leading-tight">{item.label}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {item.description}
                </span>
              </span>
            </button>
          ))
        )}
      </div>
    </PlateElement>
  );
}
