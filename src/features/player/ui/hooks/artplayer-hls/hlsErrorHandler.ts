import type Artplayer from 'artplayer';
import Hls from 'hls.js';

import {
  isHardHttpFailure,
  isRetryableHttpFailure,
} from '../../playerPlaybackPreferences';
import { tryDowngradeHlsQualityLevel } from '../../playback-preferences/hlsQualityFallback';

import type { ArtplayerHlsRuntimeContext } from './types';

const RATE_LIMIT_RECOVERY_DELAYS_MS = [2500] as const;

export interface HlsRecoveryState {
  hlsRecoverNetworkTried: boolean;
  hlsMediaRecoveryStep: number;
  hlsQualityDowngrades: number;
  hlsRateLimitRecoveries: number;
}

function logHlsErrorInDev(data: {
  fatal?: boolean;
  type?: string;
  response?: { code?: number };
  details?: unknown;
  reason?: unknown;
}) {
  if (typeof process === 'undefined' || process.env.NODE_ENV !== 'development')
    return;

  const http = data.response?.code;
  const payload: Record<string, unknown> = {
    type: data.type,
    fatal: data.fatal,
    details: data.details,
  };
  if (http != null) payload.http = http;
  if (data.reason != null && data.reason !== '') payload.reason = data.reason;

  const detailsStr = String(data.details ?? '');
  const isNoisyMseDetails =
    detailsStr === 'bufferAddCodecError' || detailsStr === 'bufferAppendError';
  const log =
    data.type === Hls.ErrorTypes.MEDIA_ERROR && isNoisyMseDetails
      ? console.debug
      : console.warn;
  log('[Aniway][Hls]', payload);
}

function isLevelLoadHttpFailure(data: {
  type?: string;
  details?: string;
  response?: { code?: number };
}): boolean {
  if (data.type !== Hls.ErrorTypes.NETWORK_ERROR) return false;
  if (
    data.details !== Hls.ErrorDetails.LEVEL_LOAD_ERROR &&
    data.details !== Hls.ErrorDetails.FRAG_LOAD_ERROR
  ) {
    return false;
  }
  const http = data.response?.code;
  return typeof http === 'number' && http >= 400;
}

/** CDN often returns 522/502 only for broken renditions — step down before hls.js exhausts retries. */
function tryDowngradeOnLevelHttpFailure(
  hls: InstanceType<typeof Hls>,
  data: { type?: string; details?: string; response?: { code?: number } },
  recoveryState: HlsRecoveryState
): boolean {
  if (isRetryableHttpFailure(data)) return false;
  if (!isLevelLoadHttpFailure(data)) return false;
  if (recoveryState.hlsQualityDowngrades >= 1) return false;
  if (!tryDowngradeHlsQualityLevel(hls)) return false;
  recoveryState.hlsQualityDowngrades += 1;
  return true;
}

function tryRecoverRateLimit(
  hls: InstanceType<typeof Hls>,
  recoveryState: HlsRecoveryState,
  effectActive: () => boolean,
  retry: () => void,
  onFailure: () => void,
  retryAfter?: string | null
): boolean {
  if (
    recoveryState.hlsRateLimitRecoveries >= RATE_LIMIT_RECOVERY_DELAYS_MS.length
  ) {
    return false;
  }
  const minimum =
    RATE_LIMIT_RECOVERY_DELAYS_MS[recoveryState.hlsRateLimitRecoveries] ?? 2500;
  const hint = retryAfter?.trim() || '';
  const requested = /^\d+$/.test(hint)
    ? Number(hint) * 1000
    : Date.parse(hint) - Date.now();
  const delayMs = Number.isNaN(requested)
    ? minimum
    : Math.max(minimum, requested);
  // Longer cooldowns exceed the playback timeout. Leave recovery to an explicit retry.
  if (delayMs > 30000) return false;
  recoveryState.hlsRateLimitRecoveries += 1;
  try {
    hls.stopLoad();
  } catch {
    /* noop */
  }
  globalThis.setTimeout(() => {
    if (!effectActive()) return;
    try {
      retry();
    } catch {
      onFailure();
    }
  }, delayMs);
  return true;
}

function tryRecoverHlsError(
  hls: InstanceType<typeof Hls>,
  data: { type?: string; fatal?: boolean; details?: string },
  recoveryState: HlsRecoveryState
): boolean {
  if (!data.fatal) return false;

  const isLevelLoadFailure =
    data.type === Hls.ErrorTypes.NETWORK_ERROR &&
    (data.details === Hls.ErrorDetails.LEVEL_LOAD_ERROR ||
      data.details === Hls.ErrorDetails.FRAG_LOAD_ERROR);

  if (
    isLevelLoadFailure &&
    recoveryState.hlsQualityDowngrades < 1 &&
    tryDowngradeHlsQualityLevel(hls)
  ) {
    recoveryState.hlsQualityDowngrades += 1;
    return true;
  }

  if (
    data.type === Hls.ErrorTypes.NETWORK_ERROR &&
    !recoveryState.hlsRecoverNetworkTried
  ) {
    recoveryState.hlsRecoverNetworkTried = true;
    try {
      hls.startLoad();
      return true;
    } catch {
      return false;
    }
  }

  if (
    data.type === Hls.ErrorTypes.MEDIA_ERROR &&
    recoveryState.hlsMediaRecoveryStep < 2
  ) {
    recoveryState.hlsMediaRecoveryStep += 1;
    try {
      if (recoveryState.hlsMediaRecoveryStep === 1) {
        hls.recoverMediaError();
      } else {
        hls.swapAudioCodec();
        hls.recoverMediaError();
      }
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

export function bindM3u8HlsInstanceHandler(
  ctx: ArtplayerHlsRuntimeContext,
  reportError: (art: Artplayer) => void,
  recoveryState: HlsRecoveryState
) {
  return (hls: InstanceType<typeof Hls>, art: Artplayer) => {
    let cooling = false;
    hls.on(
      Hls.Events.ERROR,
      (
        _evt: unknown,
        data: {
          networkDetails?: {
            getResponseHeader?: (name: string) => string | null;
            headers?: Headers;
          };
          url?: string;
          fatal?: boolean;
          type?: string;
          response?: { code?: number };
          details?: string;
        }
      ) => {
        if (!ctx.effectActive() || art.hls !== hls || cooling) return;

        logHlsErrorInDev(data as Parameters<typeof logHlsErrorInDev>[0]);

        const manifest =
          data.type === Hls.ErrorTypes.NETWORK_ERROR &&
          (data.details === Hls.ErrorDetails.MANIFEST_LOAD_ERROR ||
            data.details === Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT);
        // startLoad cannot fetch an initial manifest that never arrived.
        const url = data.url;
        const limited = data.response?.code === 429;
        if (manifest && !data.fatal && !limited) return;
        if (manifest && (!url || isHardHttpFailure(data))) {
          reportError(art);
          return;
        }
        const retry = () => {
          cooling = false;
          if (manifest && url) hls.loadSource(url);
          else hls.startLoad();
        };
        if (isRetryableHttpFailure(data)) {
          if (!data.fatal && !limited) return;
          cooling = true;
          if (
            tryRecoverRateLimit(
              hls,
              recoveryState,
              () => ctx.effectActive() && art.hls === hls,
              retry,
              () => reportError(art),
              data.networkDetails?.getResponseHeader?.('Retry-After') ??
                data.networkDetails?.headers?.get?.('Retry-After')
            )
          )
            return;
          reportError(art);
          return;
        }

        if (manifest) {
          if (!recoveryState.hlsRecoverNetworkTried) {
            recoveryState.hlsRecoverNetworkTried = true;
            try {
              retry();
              return;
            } catch {
              /* report below */
            }
          }
          reportError(art);
          return;
        }

        if (tryDowngradeOnLevelHttpFailure(hls, data, recoveryState)) return;
        if (
          data?.type === Hls.ErrorTypes.NETWORK_ERROR &&
          isHardHttpFailure(data)
        ) {
          reportError(art);
          return;
        }

        if (tryRecoverHlsError(hls, data, recoveryState)) return;

        if (data?.fatal) {
          reportError(art);
        }
      }
    );
  };
}
