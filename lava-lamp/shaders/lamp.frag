// The whole lamp: liquid lit from below, wax in front of it, glass over both, then the metal cap and base
in vec2 uv;
out vec4 o;
uniform sampler2D field, soft, metal;       // field: wax and wax times warmth. soft: the same, very blurred.
uniform vec2 glass, size;                   // glass: where it starts and how tall it is, as shares of the window
uniform float time, heat;
uniform vec3 finger;
uniform vec3 waxDeep, waxMiddle, waxBright, liquidLow, liquidMiddle, liquidHigh;

float wax(vec2 q) { return texture(field, q).r * 2.; }
float thick(vec2 q) { return texture(soft, q).r * 2.; }

void main() {
  vec2 q = vec2(uv.x, (uv.y - glass.x) / glass.y), p = q * size;
  float high = clamp(q.y, 0., 1.), side = abs(q.x * 2. - 1.);

  // liquid: bright and warm over the bulb, deep at the top, darker where the round glass turns away
  float shimmer = sin(p.x * .06 + time * .11 + sin(p.y * .05 - time * .09) * 1.4) * .02;
  float level = high + shimmer + side * side * .10;
  vec3 liquid = mix(liquidLow, liquidMiddle, smoothstep(-.08, .42, level));
  liquid = mix(liquid, liquidHigh, smoothstep(.32, 1.08, level));
  vec2 bulb = vec2((q.x - .5) * 1.5, q.y * 1.7 + .12);
  liquid += waxBright * .42 * exp(-dot(bulb, bulb) * 5.) * (.75 + .25 * heat);

  float d = wax(q), t = thick(q);
  // light spills out of the wax into the liquid round it
  float warmth = texture(soft, q).g * 2. / max(t, .04);
  liquid += waxMiddle * smoothstep(0., .8, t) * (.16 + .22 * smoothstep(.4, .95, warmth));

  // the wax is rounded: its slope comes from the blurred copy, and turns away sharply at the edge
  vec2 e = 1.1 / size;
  vec2 slope = vec2(thick(q + vec2(e.x, 0)) - thick(q - vec2(e.x, 0)), thick(q + vec2(0, e.y)) - thick(q - vec2(0, e.y)));
  vec2 lip = vec2(wax(q + vec2(e.x, 0)) - wax(q - vec2(e.x, 0)), wax(q + vec2(0, e.y)) - wax(q - vec2(0, e.y)));
  float inside = smoothstep(.5, .95, d);
  vec3 n = normalize(vec3(-slope * 4.2 - lip * 1.1 * (1. - inside), 1.));

  // lit through from the bulb below, so undersides and low blobs shine and tops fall into deep colour
  float glow = .62 - .34 * high - n.y * .40 + (warmth - .5) * .42 + (heat - 1.) * .06;
  vec2 away = p - finger.xy;
  glow += finger.z * .38 * exp(-dot(away, away) / 90.);
  vec3 col = mix(waxDeep, waxMiddle, smoothstep(.0, .52, glow));
  col = mix(col, waxBright, smoothstep(.46, 1.08, glow));
  col += waxMiddle * .22 * pow(1. - n.z, 2.);
  // two glossy highlights, as on a plastic toy
  float shine = dot(n, normalize(vec3(-.52, .62, .62)));
  col = mix(col, vec3(1., .98, .94), smoothstep(.93, .995, shine) * .85);
  col += vec3(1., .9, .8) * pow(max(dot(n, normalize(vec3(.6, .5, .6))), 0.), 14.) * .13;

  float aa = max(fwidth(d), .012);
  vec3 k = mix(liquid, col, smoothstep(.5 - aa, .5 + aa, d));

  // the glass: darker at its turning edges, with long soft reflections
  k *= 1. - .34 * pow(side, 7.);
  float shape = smoothstep(.02, .10, high) * smoothstep(1., .86, high);
  float left = p.x, right = size.x - p.x;
  float strip = smoothstep(3., 4., left) * smoothstep(7.2, 6.2, left) + .55 * smoothstep(8.2, 8.7, left) * smoothstep(9.7, 9.2, left);
  float far = smoothstep(2.4, 3., right) * smoothstep(4.8, 4.2, right);
  k += (strip * .15 + far * .10) * shape;

  // shadow under the cap, light on the rim of the base, then the metal itself
  vec4 m = texture(metal, uv);
  k *= 1. - .45 * smoothstep(.93, 1.02, q.y);
  m.rgb = mix(m.rgb, m.rgb * mix(vec3(1), liquidLow * 1.25, .35), step(uv.y, .5));
  k = k * (1. - m.a) + m.rgb;
  k += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255.;
  o = vec4(k, 1);
}
