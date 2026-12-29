import Image from 'next/image';
export function WayLogo({ lazy = false }: { lazy?: boolean }) {
  return (
    <Image
      src="/brand/way.svg"
      alt="Way"
      width={98}
      height={32}
      loading={lazy ? 'lazy' : 'eager'}
      unoptimized
      style={{
        height: '1.36em',
        width: 'auto',
        display: 'inline-block',
        verticalAlign: 'middle',
        filter: 'drop-shadow(0 1px 3px #100c2b77)',
      }}
    />
  );
}
