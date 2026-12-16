import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

/** A label stacked over its control. `htmlFor` must match the control's `id`. */
export function FormField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className="grid gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
