import { useEffect, useState } from 'react';

export interface DeviceEnvInfo {
  coarsePointer?: boolean;
  finePointer?: boolean;
  hoverCapable?: boolean;
  maxTouchPoints?: number;
  userAgent?: string;
}

const MOBILE_TABLET_UA_RE =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|Silk/i;

/**
 * Returns true ONLY on mobile phones and tablets (including iPadOS desktop-mode UA
 * and browser mobile/tablet emulation). Always returns false on desktop/laptop PCs,
 * even when the browser window is resized narrow or on touchscreen laptops using a mouse.
 */
export function detectIsTouchDevice(env?: DeviceEnvInfo): boolean {
  if (!env && typeof window === 'undefined') return false;

  const coarsePointer =
    env?.coarsePointer ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false);

  const finePointer =
    env?.finePointer ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: fine)').matches
      : false);

  const hoverCapable =
    env?.hoverCapable ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: hover)').matches
      : false);

  const maxTouchPoints =
    env?.maxTouchPoints ??
    (typeof navigator !== 'undefined' ? (navigator.maxTouchPoints ?? 0) : 0);

  const userAgent =
    env?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');

  // Explicit mobile or tablet user-agent with touch support
  if (MOBILE_TABLET_UA_RE.test(userAgent) && maxTouchPoints > 0) {
    return true;
  }

  // Primary pointer is coarse (phones, iPads in desktop-Safari mode, Android tablets, DevTools mobile mode)
  if (coarsePointer && !finePointer) {
    return true;
  }

  // iPadOS / tablet fallback where primary pointer reports coarse or hover is unsupported with multi-touch
  if (maxTouchPoints > 1 && !hoverCapable && !finePointer) {
    return true;
  }

  return false;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  isTouchDevice: boolean;
  isCompactPhone: boolean;
  isShortLandscape: boolean;
}

function readViewportMetrics(): ViewportMetrics {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const height = typeof window !== 'undefined' ? window.innerHeight : 900;
  const isTouchDevice = detectIsTouchDevice();
  return {
    width,
    height,
    isTouchDevice,
    isCompactPhone: width < 640,
    isShortLandscape: height < 520,
  };
}

export function useViewportMetrics(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(() => readViewportMetrics());

  useEffect(() => {
    const update = () => {
      setMetrics((prev) => {
        const next = readViewportMetrics();
        if (
          prev.width === next.width &&
          prev.height === next.height &&
          prev.isTouchDevice === next.isTouchDevice &&
          prev.isCompactPhone === next.isCompactPhone &&
          prev.isShortLandscape === next.isShortLandscape
        ) {
          return prev;
        }
        return next;
      });
    };

    const mqlCoarse = window.matchMedia?.('(pointer: coarse)');
    const mqlFine = window.matchMedia?.('(pointer: fine)');
    const mqlHover = window.matchMedia?.('(hover: hover)');

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    mqlCoarse?.addEventListener?.('change', update);
    mqlFine?.addEventListener?.('change', update);
    mqlHover?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mqlCoarse?.removeEventListener?.('change', update);
      mqlFine?.removeEventListener?.('change', update);
      mqlHover?.removeEventListener?.('change', update);
    };
  }, []);

  return metrics;
}
