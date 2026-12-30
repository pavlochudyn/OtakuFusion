import { tStatic } from '@/i18n/t';


function skipIntroOutroHtml(): string {
  return `
  <div class="of-skip-segment">
    <button type="button" class="of-skip-segment__btn" data-skip-segment>
      <span class="of-skip-segment__label">${tStatic('player.skipIntro')}</span><small></small>
      <svg class="of-skip-segment__icon" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <circle cx="14" cy="14" r="13" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="2"/>
        <circle data-progress cx="14" cy="14" r="13" fill="none" stroke="currentColor" stroke-width="2" pathLength="1" stroke-dasharray="1" transform="rotate(-90 14 14)"/>
        <path fill="white" d="M10 9v10l7-5zm7.5 0h1.7v10h-1.7z"/>
      </svg>
    </button>
  </div>
`;
}

export function createSkipIntroOutroLayer() {
  return {
    name: 'skipIntroOutro',
    html: skipIntroOutroHtml(),
    style: {
      display: 'none',
      position: 'absolute',
      pointerEvents: 'none',
    } as Partial<CSSStyleDeclaration>,
  };
}
