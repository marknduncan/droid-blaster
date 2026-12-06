import { Capacitor } from '@capacitor/core';
import type { PlayHeading } from './viewState';

/** Phones / native shells get lighter FX, 30fps, and touch combat controls. */
export function isLeanDevice(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  if (Capacitor.isNativePlatform()) {
    return true;
  }
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

/** True when a coarse pointer or touch screen is available (including desktop tablets). */
export function wantsTouchControls(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  if (isLeanDevice()) {
    return true;
  }
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  return coarse || (navigator.maxTouchPoints ?? 0) > 1;
}

/** Landscape → side-scroller; portrait → vertical shmup. */
export function headingFromOrientation(): PlayHeading {
  if (typeof window === 'undefined') {
    return 'right';
  }
  const type = window.screen?.orientation?.type;
  if (type?.startsWith('portrait')) {
    return 'up';
  }
  if (type?.startsWith('landscape')) {
    return 'right';
  }
  return window.matchMedia('(orientation: landscape)').matches ? 'right' : 'up';
}

/** Fire when the device flips between landscape and portrait. */
export function onOrientationChange(handler: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }
  const mql = window.matchMedia('(orientation: landscape)');
  const onChange = () => handler();
  mql.addEventListener('change', onChange);
  window.screen?.orientation?.addEventListener?.('change', onChange);
  window.addEventListener('orientationchange', onChange);
  return () => {
    mql.removeEventListener('change', onChange);
    window.screen?.orientation?.removeEventListener?.('change', onChange);
    window.removeEventListener('orientationchange', onChange);
  };
}
