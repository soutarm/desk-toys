// The liquid around the wax. It is not simulated in full: slow swirls stretch the blobs and keep any two from rising alike,
// and a shake adds small fierce swirls that tear the wax up.

let clock = 0;
export let jolt = 0;              // 1 just after a shake, then fades
export const shakeUp = strength => { jolt = Math.min(1, Math.max(jolt, strength)); };

export function moveCurrents(dt) {
  clock += dt; jolt *= Math.exp(-dt * 1.5); if (jolt < .004) jolt = 0;
}

// Each swirl is the slope of a rolling surface turned a quarter, so liquid never piles up anywhere
export const flow = {x: 0, y: 0};       // the answer from the two functions below
export function currentAt(x, y, W, H) {
  const t = clock, a = Math.PI / W, b = Math.PI / H, n = Math.max(1, Math.round(W / 45)), m = Math.max(1, Math.round(H / 45));
  let u = 0, v = 0;
  const roll = (i, j, size, sway) => {
    const k = a * i, l = b * j, s = size * sway;
    u += s * l / Math.hypot(k, l) * Math.sin(k * x) * Math.cos(l * y); v -= s * k / Math.hypot(k, l) * Math.cos(k * x) * Math.sin(l * y);
  };
  roll(n, m, 1.7, Math.sin(t * .21)); roll(n + 1, m, 1.5, Math.sin(t * .16 + 1.3)); roll(n, m + 1, 1.5, Math.sin(t * .13 + 4)); roll(n + 1, m + 2, 1.1, Math.sin(t * .27 + 2.2));
  flow.x = u; flow.y = v;
}

// The push of a shake at a point, in every direction at once at the scale of a droplet
export function joltAt(x, y) {
  const t = clock * 3;
  flow.x = Math.sin(y * .52 + t) + Math.sin(y * .31 - x * .43 + t * 1.3) + .8 * Math.sin(x * .74 + y * .2 - t);
  flow.y = Math.sin(x * .47 - t * 1.1) + Math.sin(x * .36 + y * .29 + t * .8) + .8 * Math.sin(y * .69 - x * .23 + t);
}
