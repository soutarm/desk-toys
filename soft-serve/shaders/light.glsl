// The cartoon light that everything is in. It goes in front of the other shaders that draw colours.
uniform sampler2DShadow shadow;
uniform vec3 light;                          // the way to the lamp
uniform float shine;                         // 0 dull to 1 glossy
const vec3 SHADE = vec3(.62, .52, .78);      // what shade does to a colour: cooler, not black
float lit(vec4 inSun) {
  vec3 p = inSun.xyz * .5 + .5; if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.;
  float sum = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture(shadow, vec3(p.xy + vec2(x, y) * 1.6 / vec2(textureSize(shadow, 0)), p.z - .0014));
  return sum / 9.;
}
// base: its own colour. n: the way it faces. d: the way we look. sun: how much light reaches it
vec3 cartoon(vec3 base, vec3 n, vec3 d, float sun, bool cream) {
  float turned = dot(n, light), bright = smoothstep(-.05, cream ? .5 : .22, turned) * sun, edge = 1. - clamp(-dot(d, n), 0., 1.);
  vec3 c = base * mix(cream ? vec3(.80, .68, .80) : SHADE, vec3(1.06), bright);
  if (cream) c += base * .16 * smoothstep(.35, 1., edge);                                    // light comes through where it is thin
  return c + vec3(1) * smoothstep(.945, .965, dot(reflect(d, n), light)) * shine * sun * .55 + vec3(.10) * smoothstep(.72, .8, edge) * shine * bright;
}
