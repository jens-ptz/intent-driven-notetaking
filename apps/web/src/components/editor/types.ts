export interface EditorAiRequest {
  prompt: string;
  selectedText?: string;
  documentMarkdown: string;
}

/**
 * Library-agnostic contract for the note body editor.
 *
 * Swapping Plate.js for another editor (Milkdown, TipTap, or plain Textarea)
 * only requires replacing the implementation imported by `MarkdownEditor.tsx`.
 */
export interface MarkdownEditorProps {
  id?: string;
  ariaLabel?: string;
  testId?: string;
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  /** Optional provider hook (Claude / Gemini API) invoked from the AI command bar. */
  onAiRequest?: (request: EditorAiRequest) => Promise<string>;
}
