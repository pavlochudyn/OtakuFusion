import Image from 'next/image';
export function WayLogo() {
  return (
    <Image
      src="/brand/aniway.svg"
      alt="Aniway"
      width={140}
      height={32}
      loading="eager"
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
