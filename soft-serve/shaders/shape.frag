// Cartoon colours: each thing is its own flat colour, with one soft step into shade, a small shine and a light edge
in vec3 at, facing, own, colours; in vec4 inSun;
uniform sampler2DShadow shadow;
uniform vec3 eye, tint, wall, light;         // light: the way to the lamp
uniform float shine;                         // 0 dull to 1 glossy
uniform int what;                            // 0 a part of the machine, 1 the table, 2 the wall, 3 a cone, 4 ice cream
out vec4 colour;

const vec3 SHADE = vec3(.62, .52, .78);      // what shade does to a colour: cooler, not black
float lit() {
  vec3 p = inSun.xyz * .5 + .5; if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.;
  float sum = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture(shadow, vec3(p.xy + vec2(x, y) * 1.6 / vec2(textureSize(shadow, 0)), p.z - .0014));
  return sum / 9.;
}
void main() {
  vec3 n = normalize(facing), d = normalize(at - eye), c; float sun = lit();
  if (what == 2) {                                                                          // big soft dots, as on the wall behind the desk
    vec2 p = at.xy * .62, q = vec2(p.x + .5 * mod(floor(p.y), 2.), p.y); float dot_ = smoothstep(.17, .15, length(fract(q) - .5));
    c = mix(wall * 1.18, wall * .82, smoothstep(5., 0., at.y)); c = mix(c, c * 1.16 + .012, dot_);
  } else if (what == 1) {
    c = vec3(1., .5, .16) * mix(.86, 1.02, smoothstep(-4., 2., at.z)); c *= mix(SHADE, vec3(1), sun);
  } else {
    vec3 base = tint; if (what == 4) base = colours;
    if (what == 3) { float a = atan(own.y, own.x) / 6.2832 * 10., h = own.z * 5.5; vec2 w = abs(fract(vec2(a + h, a - h)) - .5); base *= mix(1., .66, smoothstep(.37, .44, max(w.x, w.y)) * step(own.z, .735)); }        // waffle
    float turned = dot(n, light), bright = smoothstep(-.05, what == 4 ? .5 : .22, turned) * sun, edge = 1. - clamp(-dot(d, n), 0., 1.);
    c = base * mix(what == 4 ? vec3(.80, .68, .80) : SHADE, vec3(1.06), bright);
    if (what == 4) c += base * .16 * smoothstep(.35, 1., edge);                              // light comes through where it is thin
    c += vec3(1) * smoothstep(.945, .965, dot(reflect(d, n), light)) * shine * sun * .55 + vec3(.10) * smoothstep(.72, .8, edge) * shine * bright;
  }
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1);
}
