// What we are running on

export const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isPhone = matchMedia('(pointer:coarse)').matches;
export const isEmbedded = window.top !== window || !!window.claude;                // shown inside claude.ai
export const canRock = !matchMedia('(prefers-reduced-motion:reduce)').matches;     // people who ask for less motion get still water
export const screenAngle = () => (((screen.orientation ? screen.orientation.angle : window.orientation) || 0) % 360 + 360) % 360;
