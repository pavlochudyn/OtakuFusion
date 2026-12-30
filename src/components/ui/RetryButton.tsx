import { Button } from './Button';
import type { ReactNode } from 'react';
export function RetryButton({
  retry,
  busy,
  children,
}: {
  retry: () => Promise<unknown>;
  busy: boolean;
  children: ReactNode;
}) {
  return (
    <Button tone="quiet" type="button" busy={busy} onClick={() => void retry()}>
      {children}
    </Button>
  );
}
