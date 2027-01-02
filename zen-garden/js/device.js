// What we are running on

export const isPhone = matchMedia('(pointer:coarse)').matches;
export const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const wantsStill = matchMedia('(prefers-reduced-motion:reduce)').matches;       // the garden waits to be raked, or for auto to be started
// How far the picture is turned in the phone, in degrees: by the phone itself, and then by turn.js
export const screenAngle = () => (((screen.orientation ? screen.orientation.angle : window.orientation) || 0) + (globalThis.deskTurn?.turn || 0) + 720) % 360;
