// The whole picture. Follows light back from each pixel, bouncing off the metal until it reaches the desk, the wall or the window.
// js/render/quality.js puts three numbers above this: LOOKS at each pixel, how many MIRRORS deep to follow things in each other,
// and whether the BARS_SHADE the desk (1 or 0).
//
// Windows translates this before it can run, and an old computer can choke on that. What keeps it light: the big functions are called from
// as few places as possible, loops end at a number that is only known when it runs, so that they are not written out in full, and functions
// return in one place.
const int MOST = 7, BARS = 18;
uniform vec2 size;
uniform vec3 at, right, up, eye;            // the camera
uniform float lens, shift;
uniform int count, barCount, looks, deepest;  // how many balls and bars, and LOOKS and MIRRORS again, for the loops
uniform vec3 ball[MOST], hook[MOST];        // the balls, and the loop on top of each where the strings meet
uniform vec3 from[BARS], to[BARS];          // the ends of each bar of the frame
uniform float bar, top, cord;
uniform vec3 base;                          // half as wide, the height, and half as deep
uniform float deep;                         // how far apart the two frames are, halved
uniform vec3 tint, wall;                    // the metal, and the colour of the room
out vec4 colour;

const float WALL = -13., EDGE = 14.;        // where the desk ends behind, and in front as the metal sees it
uniform vec3 light;                         // the way to the window
uniform vec2 slant;                         // how far its light has moved across the wall

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// ---- What a line of sight meets first. Returns how far, and sets which thing it was and which way its surface faces.
float meetBall(vec3 o, vec3 d, vec3 c, float r) {
  vec3 p = o - c; float b = dot(p, d), h = b * b - dot(p, p) + r * r, t = -b - sqrt(max(h, 0.)); return h > 0. && t > .002 ? t : 1e9;
}
float meetBar(vec3 o, vec3 d, vec3 a, vec3 b, out vec3 n) {       // a round bar with round ends
  vec3 ab = b - a, ao = o - a; float bb = dot(ab, ab), bd = dot(ab, d), bo = dot(ab, ao), dO = dot(d, ao), oo = dot(ao, ao);
  float A = bb - bd * bd, B = bb * dO - bo * bd, C = bb * oo - bo * bo - bar * bar * bb, h = B * B - A * C, t = (-B - sqrt(max(h, 0.))) / A, y = bo + t * bd;
  bool side = y > 0. && y < bb; vec3 end = a + ab * clamp(y / bb, 0., 1.);
  if (!side) t = meetBall(o, d, end, bar);
  n = (o + d * t - end) / bar; return h > 0. && t > .002 ? t : 1e9;
}
bool misses(vec3 o, vec3 d) {                // everything is inside one box, so most of the picture stops here
  vec3 low = vec3(-base.x - cord, 0, -base.z), high = vec3(base.x + cord, top + bar, base.z), a = (low - o) / d, b = (high - o) / d, c = min(a, b), e = max(a, b);
  return max(max(c.x, c.y), c.z) > min(min(e.x, e.y), e.z) || min(min(e.x, e.y), e.z) < 0.;
}
int seek(vec3 o, vec3 d, bool first, out float t, out vec3 n) {
  t = 1e9; n = vec3(0, 1, 0); int what = 0; vec3 m;
  if (!misses(o, d)) {
  for (int i = 0; i < count; i++) {
    float s = meetBall(o, d, ball[i], 1.); if (s < t) { t = s; n = o + d * s - ball[i]; what = 1 + i; }
    if (first) { s = meetBall(o, d, hook[i], .16); if (s < t) { t = s; n = (o + d * s - hook[i]) / .16; what = 20 + i; } }
  }
  for (int i = 0; i < barCount; i++) { float s = meetBar(o, d, from[i], to[i], m); if (s < t) { t = s; n = m; what = 40 + i; } }
  // the base: a block with softened edges
  vec3 mid = vec3(0, base.y * .5, 0), h = vec3(base.x, base.y * .5, base.z), k = 1. / d, p = (o - mid) * k, q = abs(k) * h, s1 = -p - q, s2 = -p + q;
  float near = max(max(s1.x, s1.y), s1.z), far = min(min(s2.x, s2.y), s2.z);
  if (near < far && near > .002 && near < t) {
    t = near; n = -sign(d) * step(s1.yzx, s1.xyz) * step(s1.zxy, s1.xyz); what = 60 + int(dot(abs(n), vec3(0, 1, 2)));
    vec3 r = (o + d * t - mid) / h, soft = smoothstep(1. - .14 / h, vec3(1), abs(r)); n = normalize(n + sign(r) * soft * soft * .8);
  }
  }
  return what;
}

// ---- Light and shade
float shade(vec3 p, bool bars) {            // how much of the window reaches a point. Shadows are softer further from what casts them.
  float lit = 1.;
  for (int i = 0; i < count; i++) { vec3 o = ball[i] - p; float t = dot(o, light); if (t > 0.) { float w = .06 + .045 * t; lit *= smoothstep(1. - w, 1. + w, length(o - light * t)); } }
#if BARS_SHADE
  if (bars) for (int i = 0; i < barCount; i++) {
    vec3 u = to[i] - from[i], w = from[i] - p; float b = dot(u, light), c = dot(u, u), dd = dot(u, w), e = dot(light, w), s = clamp((b * e - dd) / max(c - b * b, 1e-4), 0., 1.);
    vec3 q = w + u * s; float t = dot(q, light); if (t > 0.) { float k = .04 + .045 * t; lit *= mix(1., smoothstep(bar - k, bar + k, length(q - light * t)), min(1., bar * 1.6 / k)); }
  }
#endif
  return lit;
}
vec3 desk(vec3 p, bool first) {
  float plank = floor(p.z / 3.6 + .5), along = p.x + plank * 7.3;
  float grain = noise(vec2(along * .28, p.z * 5. + noise(vec2(along * .22, p.z * .7)) * 5.)), fine = first ? noise(vec2(along * 1.4, p.z * 26.)) : .5;
  vec3 c = mix(vec3(.20, .072, .024), vec3(.40, .165, .055), grain * .75 + fine * .25) * (.9 + .2 * hash(vec2(plank, 3.)));
  c *= 1. - .5 * (1. - smoothstep(.0, .07, abs(fract(p.z / 3.6) - .5) * 3.6));
  // the shadow of the base, taken at three heights, and the dark line where it stands
  float lit = shade(p, first); vec2 h = base.xz;
  for (int i = 0; i < 3; i++) { float y = base.y * (float(i) * .45 + .1); vec2 q = abs(p.xz + light.xz / light.y * y) - h; lit = min(lit, smoothstep(-.12, .12 + .1 * y, max(q.x, q.y))); }
  vec2 q = abs(p.xz) - h; float off = length(max(q, 0.)) + min(max(q.x, q.y), 0.), dark = 1. - .62 * exp(-max(off, 0.) * 1.6);
  return c * dark * (.34 * mix(vec3(1), wall * 1.6, .35) + 1.35 * lit * vec3(1, .93, .8)) * (1. - .35 * smoothstep(8., 30., length(p.xz)));
}
vec3 wallAt(vec2 p) {                       // plain, with the light from the window falling across it
  vec2 q = (vec2(p.x + p.y * .32 + 3.2, p.y - 11.) + slant * 4.) / vec2(6.2, 7.6), a = abs(q);
  float pane = smoothstep(1.04, .96, a.x) * smoothstep(1.03, .97, a.y) * smoothstep(.03, .075, a.x) * smoothstep(.02, .06, abs(a.y - .36));
  return wall * (.62 + .34 * smoothstep(26., 0., length(p - vec2(-3, 10)))) * (1. - .45 * exp(-p.y * .55)) + (wall * .55 + .1) * vec3(1.1, .95, .72) * pane * .85;
}
vec3 room(vec3 d) {                         // the rest of the room, only ever seen in the metal
  vec3 c = mix(wall * .28 + vec3(.02), wall * 1.1 + vec3(.05, .045, .04), smoothstep(-.1, .55, d.y)); c = mix(c, vec3(.42, .41, .40), smoothstep(.4, .95, d.y));
  float ahead = dot(d, light);
  if (ahead > .2) {
    vec3 u = normalize(cross(vec3(0, 1, 0), light)), v = cross(light, u); vec2 q = abs(vec2(dot(d, u), dot(d, v)) / ahead) / vec2(.36, .46);
    float frame = smoothstep(1.04, .96, q.x) * smoothstep(1.04, .96, q.y), glass = smoothstep(.03, .08, q.x) * smoothstep(.02, .06, q.y);
    c = mix(c, mix(vec3(.5), vec3(4.6, 4.5, 4.3), glass), frame); c += vec3(.5, .47, .4) * exp(-3.5 * max(0., length(q) - 1.)) * (1. - frame);
  }
  return c;
}
vec3 around(vec3 o, vec3 d, bool first) {   // the desk, the wall, or the rest of the room, whichever is that way
  vec3 low = o - d * (o.y / min(d.y, -1e-4)), back = o + d * ((WALL - o.z) / min(d.z, -1e-4)), c;
  bool onDesk = d.y < -1e-4 && low.z > WALL && (first || low.z < EDGE), onWall = !onDesk && d.z < -1e-4 && back.y > 0. && back.y < 40.;
  vec2 lit = back.xy; if (onDesk) lit = vec2(low.x + d.x / -d.z * (low.z - WALL), max(0., -d.y / -d.z * (low.z - WALL)));        // the desk shines a little, and shows the wall
  if (onDesk) c = desk(low, first); else c = room(d);
  if (onWall || onDesk && first) c = mix(c, wallAt(lit), onWall ? 1. : .03 + .5 * pow(1. + d.y, 5.));
  return c;
}
vec3 sight(vec2 pixel) { vec2 q = pixel / size * 2. - 1.; return normalize(-eye + right * q.x * lens * size.x / size.y + up * (q.y + shift) * lens); }

vec2 spot(int i) {                          // where in the pixel each look goes
  if (looks == 1) return vec2(0);
  vec2 p = i < 2 ? vec2(-.125, -.375) : vec2(.375, -.125); return i == 1 || i == 3 ? -p : p;
}

void main() {
  // Several looks at each pixel, but only where they meet different things, metal or a rounded edge, which keeps outlines and small reflections
  // smooth. Anything flat only needs it once.
  int turns = 1; float t = 1e9, close = 0.; vec3 n, c = vec3(0), d;
#if LOOKS > 1
  int before = -1;
  for (int i = 0; i < looks; i++) {
    int what = seek(at, sight(gl_FragCoord.xy + spot(i)), true, t, n);
    bool flatter = what == 0 || what >= 60 && max(abs(n.x), max(abs(n.y), abs(n.z))) > .999;
    if (!flatter || i > 0 && what != before) turns = looks;
    before = what; if (turns > 1) break;
  }
#endif
  for (int i = 0; i < turns; i++) {
    vec3 o = at, sum = vec3(0), left = vec3(1); d = sight(gl_FragCoord.xy + spot(i));
    int last = 0; bool first = true, black = false;        // last: what the light left from. black: it is heading for the base, too deep to follow
    for (int bounce = 0; bounce <= deepest; bounce++) {
      int what = seek(o, d, bounce == 0, t, n); if (bounce == 0) close = max(close, t);
      if (what == 0) break;
      first = false; last = what; vec3 p = o + d * t; float facing = clamp(-dot(n, d), 0., 1.), edge = pow(1. - facing, 5.);
      if (what >= 60) {                     // black lacquer: mostly its own colour, with a clear reflection on top
        float lit = shade(p, bounce == 0) * max(0., dot(n, light)), shine = .05 + .55 * edge;
        sum += left * (1. - shine) * vec3(.016, .017, .021) * (.6 + 3. * lit); left *= shine;
      } else left *= mix(tint, vec3(1), edge);
      o = p + n * .003; d = reflect(d, n);
      if (what >= 40 && what < 60) break;   // the bars are too thin to show more than the room
      if (bounce == deepest && what < 40 && d.y < -.01) { vec2 q = abs(o.xz - d.xz * (o.y - base.y) / d.y); black = q.x < base.x && q.y < base.z; }
    }
    vec3 far = around(o, d, first), up = vec3(d.x, abs(d.y), d.z);
    if (d.y < 0. && (black || last >= 40 && last < 60)) {
      vec3 above = room(black ? up : up * vec3(1, .8, 1)); far = black ? mix(vec3(.022, .023, .028), above, .05 + .55 * pow(1. + d.y, 5.)) : mix(far, above, .62);
    }
    c += min(sum + left * far, vec3(looks > 1 ? 1.6 : 9.)) / float(turns);
  }
  // the strings are thinner than a pixel, so they are laid over the picture by how much of it they cover
  d = sight(gl_FragCoord.xy);
  if (!misses(at, d)) for (int i = 0; i < count; i++) for (int k = 0; k < 2; k++) {
    vec3 a = hook[i], u = vec3(float(2 * i - count + 1), top, k == 0 ? deep : -deep) - a, w = at - a;
    float b = dot(u, d), cc = dot(u, u), dd = dot(u, w), e = dot(d, w), s = clamp((dd - b * e) / (cc - b * b), 0., 1.), z = b * s - e;
    float pixel = z * 2. * lens / size.y, off = length(w + d * z - u * s), thick = .028; float cover = clamp((max(thick, pixel * .5) - off) / pixel + .5, 0., 1.) * min(1., thick / (pixel * .5));
    if (z < close) c = mix(c, vec3(.92, .9, .86) * (k == 0 ? .95 : .7), cover * .8);
  }
  c *= 1.08; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);           // keeps the window from washing out
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (hash(gl_FragCoord.xy) - .5) / 255., 1);
}
