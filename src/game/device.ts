import { Capacitor } from '@capacitor/core';
import type { PlayHeading } from './viewState';

/** Authored playfield: long axis is the combat depth, short is across. */
export const GAME_LONG = 1200;
export const GAME_SHORT = 600;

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

/**
 * Desktop keeps the landscape board. On touch/mobile, swap to 600×1200 in
 * portrait so FIT can fill the phone instead of letterboxing a 2:1 canvas.
 */
export function gameSizeForViewport(): { width: number; height: number } {
  if (!wantsTouchControls() || headingFromOrientation() === 'right') {
    return { width: GAME_LONG, height: GAME_SHORT };
  }
  return { width: GAME_SHORT, height: GAME_LONG };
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
