import { colors, type Status } from '../../lib/list';

export function StatusDot({ status }: { status: Status }) {
  return (
    <i
      aria-hidden
      style={{
        background: colors[status],
        width: 8,
        height: 8,
        flexShrink: 0,
        borderRadius: '50%',
      }}
    />
  );
}
