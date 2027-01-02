// Where everything solid is. The ice cream lands on these, and render/parts.js draws them.
export const NOZZLE = 2.62, EDGE = 1.26, TOP = .29;        // how high the end of the nozzle, the edge of a cone and the top of the belt are
export const STEP = 1.16, BELT = .62, ROOF = 2.84;         // STEP: from one cone to the next. BELT: half its width. ROOF: the underside of its head.
const TIP = .4, RIM = .34, BED = EDGE - .1;                // the cone: where its point is, how wide its edge is, and how high it is filled inside
export const BOWL = {x: -.5, z: 1.17, wide: .27, high: .2}, JAR = {x: .58, z: 1.17, wide: .125, high: .42};       // what stands on the desk in front of the belt
// Where more can be seen to the sides there is more room, so the machine is wider, its levers are further apart, and the bowl and the jar stand further out. half: how far to the side can be seen
export const room = {wide: 1, levers: [-.56, 0, .56]};
export function spread(half) { const more = Math.min(3, Math.max(0, half - 1.6)); room.wide = 1 + more * .17; room.levers[0] = -.56 * room.wide; room.levers[2] = .56 * room.wide; BOWL.x = -.5 - more * .52; JAR.x = .58 + more * .52; }
const CUP = [.64, .27], STAND = [TOP + .1, .38];           // [how high, how wide] the two parts of the stand are

// Pushes a place out of whatever solid it is in. at: [x, y, z], changed in place, where x is along the belt. r: how thick the rope is there. Returns 0 for nothing, 1 if it is resting on something and 2 if it is against a side.
export function outOf(at, r, shift) {
  let hit = 0; const near = Math.round(at[0] / STEP) * STEP, dx = at[0] - near, dz = at[2], out = Math.hypot(dx, dz) || 1e-5, low = r * .7;
  const aside = wide => { const k = (wide + low) / out; at[0] = near + dx * k; at[2] = dz * k; hit = Math.max(hit, 2); };
  if (at[1] < EDGE + low) {
    if (at[1] > EDGE - .2 && out < RIM) { const floor = out < RIM - .09 ? BED + low : EDGE + low; if (at[1] < floor) { at[1] = floor; return 1; } }
    else if (at[1] > TIP) { const wide = at[1] > EDGE - .1 ? RIM : .05 + (RIM - .05) * (at[1] - TIP) / (EDGE - .1 - TIP); if (at[1] > CUP[0]) { if (out < wide + low) aside(wide); } }
    if (at[1] < CUP[0] + low && out < CUP[1] + low) { if (at[1] > CUP[0] - .06) { at[1] = CUP[0] + low; return 1; } aside(CUP[1]); }
    if (at[1] < STAND[0] + low && out < STAND[1]) { at[1] = STAND[0] + low; return 1; }
  }
  if (Math.abs(at[2]) < BELT && at[1] < TOP + low) { if (at[1] > TOP - .12) { at[1] = TOP + low; hit = 1; } else { at[2] = Math.sign(at[2]) * (BELT + low); hit = Math.max(hit, 2); } }
  const base = Math.abs(at[0] + shift) < 1.16 * room.wide && at[2] < .86 ? .14 : 0; if (at[1] < base + low) { at[1] = base + low; hit = 3; }          // 3: on the desk, which stays where it is when the belt moves
  for (const {x, z, wide, high} of [BOWL, JAR]) { const a = at[0] + shift - x, c = at[2] - z, d = Math.hypot(a, c) || 1e-5; if (d < wide + low && at[1] < high) { at[0] += a / d * (wide + low - d); at[2] += c / d * (wide + low - d); hit = Math.max(hit, 2); } }
  if (at[1] > ROOF - low && at[1] < ROOF + .4 && Math.abs(at[0] + shift) < 1.05 * room.wide && at[2] < .56) { at[1] = ROOF - low; hit = Math.max(hit, 2); }
  return hit;
}
