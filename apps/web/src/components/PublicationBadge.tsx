import type { PublicationState } from '@notes/shared';
import { Badge } from '@/components/ui/badge';

const STATE_LABEL: Record<PublicationState, string> = {
  PRIVATE: 'private',
  PENDING: 'pending publication',
  PUBLISHED: 'published',
};

const STATE_VARIANT: Record<PublicationState, 'default' | 'secondary' | 'outline'> = {
  PRIVATE: 'outline',
  PENDING: 'secondary',
  PUBLISHED: 'default',
};

/** A note's publication state; the text is exactly the state's label. */
export function PublicationBadge({
  state,
  ...props
}: { state: PublicationState } & Omit<React.ComponentProps<typeof Badge>, 'children' | 'variant'>): JSX.Element {
  return (
    <Badge variant={STATE_VARIANT[state]} {...props}>
      {STATE_LABEL[state]}
    </Badge>
  );
}
