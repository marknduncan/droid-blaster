import { Capacitor } from '@capacitor/core';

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
