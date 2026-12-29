import { PlateEditor } from './plate/PlateEditor';
import type { MarkdownEditorProps } from './types';

export type { EditorAiRequest, MarkdownEditorProps } from './types';

/**
 * Single swap point for the note body editor.
 *
 * Currently backed by the isolated Plate.js v53 Markdown++ implementation
 * (`./plate/PlateEditor`). To swap editors later (Milkdown, TipTap, or
 * `./PlainMarkdownEditor`), replace only this component's target import.
 */
export function MarkdownEditor(props: MarkdownEditorProps): JSX.Element {
  return <PlateEditor {...props} />;
}
