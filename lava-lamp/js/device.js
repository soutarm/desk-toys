// What we are running on

export const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isPhone = matchMedia('(pointer:coarse)').matches;
export const wantsStill = matchMedia('(prefers-reduced-motion:reduce)').matches;       // the wax waits to be touched or tilted
export const screenAngle = () => (((screen.orientation ? screen.orientation.angle : window.orientation) || 0) % 360 + 360) % 360;
