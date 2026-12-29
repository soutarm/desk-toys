// The lamp in its room: liquid lit from below, wax in front of it, glass over both, then the metal, and its light on the wall and desk
in vec2 uv;
out vec4 o;
uniform sampler2D field, soft, metal, room; // field: wax and wax times warmth. soft: the same, very blurred. Both also hold wax times how far back it is.
uniform vec2 page, size;                    // page: the window in CSS pixels. size: the glass in the simulation's units
uniform vec4 glass;                         // left, top, width and height of the glass, in CSS pixels
uniform float outline[65];                  // how wide the glass is from bottom to top, 1 at its widest
uniform vec3 stand;                         // the foot of the lamp, the back of the desk, half the lamp's width
uniform vec3 light;                         // the light the lamp throws on the room
uniform float time, heat;
uniform vec3 fingers[4];
uniform vec3 waxDeep, waxMiddle, waxBright, liquidLow, liquidMiddle, liquidHigh;

float wax(vec2 q) { return texture(field, q).r * 2.; }
float thick(vec2 q) { return texture(soft, q).r * 2.; }

float widthAt(float y) {
  float at = clamp(y, 0., 1.) * 64.;
  int i = min(int(at), 63);
  return mix(outline[i], outline[i + 1], at - float(i));
}

// The room with its lights off, and what the lamp adds. spot: CSS pixels, down from the top
vec3 roomAt(vec2 spot) {
  vec3 paint = texture(room, uv).rgb;
  vec2 middle = vec2(glass.x + glass.z * .5, clamp(spot.y, glass.y + glass.w * .2, glass.y + glass.w * .85));
  float reach = min(glass.w, page.x * .42);
  float far = max(length(spot - middle) - glass.z * .4, 0.) / reach;
  float near = .72 / (1. + pow(far * 2.5, 2.)) * (.86 + .14 * heat);
  // The bulb throws the shadows of the blobs on the wall behind, larger and softer. Follow the light back from the wall to where
  // it passed through the glass, and see how much wax was there.
  vec2 bulb = vec2(middle.x, glass.y + glass.w * 1.06), from = bulb + (spot - bulb) / 1.75;
  float shade = 0.;
  for (int i = 0; i < 9; i++) {
    vec2 at = from + vec2(float(i % 3) - 1., float(i / 3) - 1.) * glass.w * .035;
    vec2 g = vec2((at.x - glass.x) / glass.z, 1. - (at.y - glass.y) / glass.w);
    if (g.y > 0. && g.y < 1. && g.x > 0. && g.x < 1.) shade += smoothstep(.12, .85, thick(g)) / 9.;
  }
  float onDesk = smoothstep(stand.y - 1., stand.y + 1., spot.y);
  // the desk catches a pool of light, and the lamp's own shadow under its foot
  vec2 pool = (spot - vec2(middle.x, stand.x)) / vec2(stand.z * 3.2, stand.z * 1.1);
  near += onDesk * .5 * exp(-dot(pool, pool));
  // a little of the wax's colour comes through with the light
  shade *= 1. - onDesk;
  vec3 lit = paint * (vec3(.17, .19, .36) + light * near * 1.05 * (1. - .48 * shade) + waxMiddle * near * .16 * shade) + light * near * near * mix(.30, .05, onDesk) * (1. - .5 * shade);
  vec2 foot = (spot - vec2(middle.x, stand.x - 1.)) / vec2(stand.z * 1.12, max(3., stand.z * .2));
  return lit * (1. - onDesk * .5 * smoothstep(1.25, .55, length(foot)));
}

vec3 bottleAt(vec2 q, float half_) {
  vec2 p = q * size;
  float high = clamp(q.y, 0., 1.), side = min(abs(q.x * 2. - 1.) / half_, 1.);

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
  float body = smoothstep(.25, 1.05, t), back = texture(soft, q).b * 2. / max(t, .04);

  // Light under the skin. Walk from here towards the bulb and add up the wax in the way: what gets through has gone deeper
  // into the wax's own colour, so thin necks and undersides shine and thick middles are dark.
  vec2 way = vec2(size.x * .5, -8.) - p;
  float gone = length(way), through = 0.;
  way /= gone;
  for (int i = 1; i <= 8; i++) through += 1.9 * smoothstep(.2, .9, thick(q + way * (float(i) * 1.9 - .9) / size));
  vec3 stops = .014 + .085 * (1. - waxMiddle);
  vec3 bulbLight = mix(vec3(1., .96, .84), liquidLow, .08) * (1.25 - .55 * high) * (.8 + .2 * heat);
  vec3 lit = bulbLight * exp(-stops * through) * (.70 - .42 * n.y);
  // glowing liquid all round also gets in, but only a little way: the edges are the brightest
  vec3 round = mix(liquidLow, vec3(1.), .7) * exp(-stops * (2. + 30. * body)) * (1. - .75 * body);
  float hand = 0.;
  for (int i = 0; i < 4; i++) { vec2 away = p - fingers[i].xy; hand += fingers[i].z * .5 * exp(-dot(away, away) / 90.); }
  vec3 col = waxDeep * .30 + waxMiddle * (lit * .72 + round * .55 + (warmth - .5) * .22 + hand) + waxBright * (lit * lit * .42 + round * .55 + hand * .5);
  // what is behind shows through where the wax is thin, and the further back a blob is the more liquid is in front of it
  col = mix(liquid * 1.08 + waxMiddle * .18, col, mix(.52, .97, smoothstep(.05, .8, body)));
  col = mix(col, liquid, .04 + .34 * back);
  // glossy highlights, softer on blobs further back
  float shine = dot(n, normalize(vec3(-.52, .62, .62)));
  col = mix(col, vec3(1., .98, .94), smoothstep(.93, .998, shine) * .72 * (1. - .75 * back));
  col += vec3(1., .9, .8) * pow(max(dot(n, normalize(vec3(.6, .5, .6))), 0.), 14.) * .10 * (1. - back);

  float aa = max(fwidth(d), .012);
  vec3 k = mix(liquid, col, smoothstep(.5 - aa, .5 + aa, d));

  // the glass: darker at its turning edges, with long soft reflections
  k *= 1. - .34 * pow(side, 7.);
  float shape = smoothstep(.02, .10, high) * smoothstep(1., .86, high);
  float wall = size.x * .5 * half_, left = p.x - size.x * .5 + wall, right = size.x * .5 + wall - p.x;
  float strip = smoothstep(3., 4., left) * smoothstep(7.2, 6.2, left) + .55 * smoothstep(8.2, 8.7, left) * smoothstep(9.7, 9.2, left);
  float far = smoothstep(2.4, 3., right) * smoothstep(4.8, 4.2, right);
  k += (strip * .15 + far * .10) * shape;

  // shadow under the cap
  return k * (1. - .45 * smoothstep(.93, 1.02, q.y));
}

void main() {
  vec2 spot = vec2(uv.x, 1. - uv.y) * page;
  vec2 q = vec2((spot.x - glass.x) / glass.z, 1. - (spot.y - glass.y) / glass.w);
  vec3 k = roomAt(spot);
  if (q.y > 0. && q.y < 1.) {
    float half_ = widthAt(q.y), gap = (half_ - abs(q.x * 2. - 1.)) * glass.z * .5;      // CSS pixels inside the glass
    float lean = (widthAt(q.y + .01) - widthAt(q.y - .01)) * glass.z / (.04 * glass.w), px = page.y * fwidth(uv.y);
    float inside = clamp(gap / sqrt(1. + lean * lean) / px + .5, 0., 1.);
    if (inside > 0.) k = mix(k, bottleAt(q, half_), inside);
  }
  // metal, brighter and tinted where it is near the glass
  vec4 m = texture(metal, uv);
  float by = max(glass.y - spot.y, spot.y - glass.y - glass.w) / glass.w;
  vec3 shone = m.rgb * mix(vec3(.66, .66, .82), vec3(.78) + light * .60, exp(-max(by, 0.) * 7.)) * (1. + .32 * smoothstep(.72, 1., m.g));
  // the window and the candle flame keep their own light. Metal is always nearly grey, a flame never is.
  float most = max(m.r, max(m.g, m.b)), least = min(m.r, min(m.g, m.b));
  float own = abs(spot.x - glass.x - glass.z * .5) > stand.z * 1.1 ? 1. : smoothstep(.2, .28, (most - least) / max(most, .01)) * step(m.b, m.r);
  k = k * (1. - m.a) + mix(shone, m.rgb, own);
  k += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255.;
  o = vec4(k, 1);
}
