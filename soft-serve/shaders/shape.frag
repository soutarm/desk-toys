// Colour, light, shadow and reflections for every shape
in vec3 at, facing, own, colours; in vec4 inSun;
uniform sampler2DShadow shadow;
uniform vec3 eye, tint, wall;
uniform float metal, rough;                  // metal: 0 plastic, 1 steel. rough: 0 polished, 1 matt
uniform int what;                            // 0 a part of the machine, 1 the desk, 2 the wall, 3 a cone, 4 ice cream
uniform mat3 scoops;                         // the three colours it pours
out vec4 colour;
uniform vec3 light;                          // the way to the window
uniform vec2 slant;                          // how far its light has moved across the wall

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float lit() {
  vec3 p = inSun.xyz * .5 + .5; if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.;
  float sum = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture(shadow, vec3(p.xy + vec2(x, y) * 1.4 / vec2(textureSize(shadow, 0)), p.z - .0012));
  return sum / 9.;
}
vec3 wood(vec2 p) {
  float plank = floor(p.y / 1.5 + .5), along = p.x * 2.4 + plank * 7.3, grain = noise(vec2(along * .28, p.y * 12. + noise(vec2(along * .22, p.y * 1.7)) * 5.));
  return mix(vec3(.20, .072, .024), vec3(.40, .165, .055), grain) * (.9 + .2 * hash(vec2(plank, 3.))) * (1. - .5 * (1. - smoothstep(0., .03, abs(fract(p.y / 1.5) - .5) * 1.5)));
}
vec3 room(vec3 d, float soft) {              // what is around the block, for reflections: desk below, wall, ceiling, and the window
  vec3 c = mix(vec3(.12, .07, .045), wall * .9 + .04, smoothstep(-.12 - soft, .05 + soft, d.y)); c = mix(c, vec3(.45, .44, .43), smoothstep(.35, .95, d.y));
  float ahead = dot(d, light); if (ahead < .1) return c;
  vec3 u = normalize(cross(vec3(0, 1, 0), light)), v = cross(light, u); vec2 q = abs(vec2(dot(d, u), dot(d, v)) / ahead) / vec2(.34, .44); float e = .05 + soft * .9;
  float frame = smoothstep(1. + e, 1. - e, q.x) * smoothstep(1. + e, 1. - e, q.y), glass = mix(smoothstep(.03, .09, q.x) * smoothstep(.02, .07, q.y), .85, min(1., soft * 4.));
  return mix(c, vec3(4.) * mix(.15, 1., glass) / (1. + soft * 5.), frame);
}
void main() {
  vec3 n = normalize(facing), d = normalize(at - eye), c; float sun = lit() * max(0., dot(n, light));
  if (what == 2) {
    vec2 p = at.xy, q = (vec2(p.x + p.y * .32 + 1.7, p.y - 3.6) + slant * 1.6) / vec2(2.7, 3.2), a = abs(q);
    float pane = smoothstep(1.04, .96, a.x) * smoothstep(1.03, .97, a.y) * smoothstep(.03, .075, a.x) * smoothstep(.02, .06, abs(a.y - .36));
    c = wall * (.62 + .34 * smoothstep(11., 0., length(p - vec2(-1.3, 3.5)))) * (1. - .45 * exp(-p.y * 1.3)) + (wall * .55 + .1) * vec3(1.1, .95, .72) * pane * .85;
  } else if (what == 1) {
    vec2 q = abs(at.xz - vec2(0, -.25)) - vec2(1.1, 1.1); float off = min(length(max(q, 0.)), max(0., abs(at.z) - .5)), near = .7 * exp(-off * 3.6);
    c = wood(at.xz) * (1. - near) * (.34 * mix(vec3(1), wall * 1.6, .35) + 1.9 * sun * vec3(1, .93, .8)) * (1. - .35 * smoothstep(3., 12., length(at.xz)));
    c += room(reflect(d, n), .5) * (.02 + .25 * pow(1. - abs(d.y), 5.)) * (1. - near);
  } else {
    vec3 base = tint; if (what == 4) base = scoops * clamp(colours, 0., 1.);
    if (what == 3) {                                                                        // waffle: two sets of lines winding round it, pressed in
      float a = atan(own.y, own.x) / 6.2832 * 14., h = own.z * 7.5; vec2 w = abs(fract(vec2(a + h, a - h)) - .5); float line = smoothstep(.36, .47, max(w.x, w.y)) * step(own.z, .735);
      base *= mix(1., .58, line) * (.86 + .28 * own.z); n = normalize(n + vec3(0, 1, 0) * line * .18);
    }
    float edge = pow(1. - clamp(-dot(d, n), 0., 1.), 5.); vec3 r = room(reflect(d, n), rough);
    float under = .6 + .4 * smoothstep(-1., .6, n.y);                             // less light reaches what faces down
    vec3 plastic = base * (under * (vec3(.30, .31, .33) + wall * .22) + 1.55 * sun * vec3(1, .95, .86)) + r * (.045 + .5 * edge) * (.35 + .65 * lit());
    if (what == 4) plastic += base * (.10 + .16 * edge) * (.5 + .5 * lit());                  // a little light comes through it
    c = mix(plastic, r * mix(base, vec3(1), edge) * (.55 + .45 * lit()), metal);
  }
  c *= 1.08; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (hash(gl_FragCoord.xy) - .5) / 255., 1);
}
