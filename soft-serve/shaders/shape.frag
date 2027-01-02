// Cartoon colours: each thing is its own flat colour, with one soft step into shade, a small shine and a light edge
in vec3 at, facing, own, colours; in vec4 inSun;
uniform vec3 eye, tint, wall;
uniform int what;                            // 0 a part of the machine, 1 the table, 2 the wall, 3 a cone, 4 ice cream, 5 a sprinkle
out vec4 colour;

void main() {
  vec3 n = normalize(facing), d = normalize(at - eye), c; float sun = lit(inSun);
  if (what == 2) {                                                                          // big soft dots, as on the wall behind the desk
    vec2 p = at.xy * .62, q = vec2(p.x + .5 * mod(floor(p.y), 2.), p.y); float dot_ = smoothstep(.17, .15, length(fract(q) - .5));
    c = mix(wall * 1.18, wall * .82, smoothstep(5., 0., at.y)); c = mix(c, c * 1.16 + .012, dot_);
  } else if (what == 1) {
    c = vec3(1., .5, .16) * mix(.86, 1.02, smoothstep(-4., 2., at.z)); c *= mix(SHADE, vec3(1), sun);
  } else {
    vec3 base = tint; if (what >= 4) base = colours;
    if (what == 3) { float a = atan(own.y, own.x) / 6.2832 * 10., h = own.z * 5.5; vec2 w = abs(fract(vec2(a + h, a - h)) - .5); base *= mix(1., .66, smoothstep(.37, .44, max(w.x, w.y)) * step(own.z, .735)); }        // waffle
    if (what == 3) {                                                                        // darker the further down inside, and a little under the edge
      float deep = .85 - own.z, inside = step(dot(n.xz, vec2(own.x, -own.y)), -.0005) * step(.5, own.z); vec3 dark = mix(vec3(1), vec3(.40, .27, .30), smoothstep(-.005, .13, deep));
      base *= mix(mix(vec3(.72, .62, .66), vec3(1), smoothstep(0., .14, abs(own.z - .735) + step(.735, own.z))), dark, inside); sun *= 1. - .75 * inside;
    }
    c = cartoon(base, n, d, sun, what == 4);
  }
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1);
}
