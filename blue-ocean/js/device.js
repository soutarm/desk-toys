// What we are running on

export const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isPhone = matchMedia('(pointer:coarse)').matches;
export const isEmbedded = window.top !== window || !!window.claude;                // shown inside claude.ai
export const canRock = !matchMedia('(prefers-reduced-motion:reduce)').matches;     // people who ask for less motion get still water
// How far the picture is turned in the phone, in degrees: by the phone itself, and then by turn.js
export const screenAngle = () => (((screen.orientation ? screen.orientation.angle : window.orientation) || 0) + (globalThis.deskTurn?.turn || 0) + 720) % 360;
