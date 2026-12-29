import { Textarea } from '@/components/ui/textarea';
import type { MarkdownEditorProps } from './types';

/**
 * Plain markdown `<textarea>` fallback implementing `MarkdownEditorProps`.
 */
export function PlainMarkdownEditor({
  id = 'editor-text',
  ariaLabel = 'Body (markdown)',
  testId = 'editor-text',
  value,
  onChange,
  placeholder = 'Write your note in markdown...',
}: MarkdownEditorProps): JSX.Element {
  return (
    <Textarea
      id={id}
      aria-label={ariaLabel}
      data-testid={testId}
      rows={12}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="bg-[#fcfcfc] font-mono text-sm dark:bg-background"
    />
  );
}
