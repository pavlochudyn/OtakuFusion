import Image from 'next/image';
import { dubKey } from '@/features/watch/lib/dub-groups';
import logos from './studio-logos.json';

const byName = new Map(
  Object.entries(logos).map(([name, file]) => [dubKey(name), file])
);

export function StudioLogo({
  name,
  size = 30,
}: {
  name: string;
  size?: number;
}) {
  const file = byName.get(dubKey(name));
  const style = {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.26),
    flexShrink: 0,
  };
  return file ? (
    <Image
      alt=""
      src={'/studios/' + file}
      width={size}
      height={size}
      style={{ ...style, objectFit: 'contain', background: '#111521' }}
    />
  ) : (
    <span
      aria-hidden
      style={{
        ...style,
        display: 'inline-grid',
        placeItems: 'center',
        background: 'linear-gradient(135deg,#6653ab,#334572)',
        fontSize: size * 0.44,
        color: 'white',
      }}
    >
      {Array.from(name)[0]}
    </span>
  );
}
