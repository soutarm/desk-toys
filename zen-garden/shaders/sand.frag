// The sand seen from straight above: lit from low down, with a shadow behind every ridge and rock, and a grain
in vec2 uv; out vec4 colour;
uniform sampler2D sand, stone;      // heights in units
uniform vec2 size, cells;           // of the garden, in units and in cells
uniform vec3 sun;                   // xy: the way to the light. z: how fast it climbs.
uniform vec3 tint, fleck;           // the sand, and its odd dark grains
uniform float dots;                 // pixels to a unit

float smoothHeight(vec2 p) {        // the sand between cells, without corners
  p = p * cells / size - .5; vec2 i = floor(p), f = p - i;
  vec2 a = (1. - f) * (1. - f) * (1. - f) / 6., d = f * f * f / 6., b = (4. - 6. * f * f + 3. * f * f * f) / 6., c = 1. - a - b - d;
  vec2 s = a + b, t = c + d, u = i - .5 + b / s, v = i + 1.5 + d / t;
  u /= cells; v /= cells;
  return (texture(sand, u).r * s.x + texture(sand, vec2(v.x, u.y)).r * t.x) * s.y + (texture(sand, vec2(u.x, v.y)).r * s.x + texture(sand, v).r * t.x) * t.y;
}
float ground(vec2 p) { return texture(sand, p / size).r; }

void main() {
  vec2 p = vec2(uv.x, 1. - uv.y) * size;
  float h = smoothHeight(p), e = .55 * size.x / cells.x;
  vec2 slope = vec2(smoothHeight(p + vec2(e, 0)) - smoothHeight(p - vec2(e, 0)), smoothHeight(p + vec2(0, e)) - smoothHeight(p - vec2(0, e))) / (2. * e);

  // Grains: each has a colour of its own and leans its own way
  vec2 g = mat2(.83, .56, -.56, .83) * p / .37, cell = floor(g); float near = 9., second = 9.; vec2 lean = vec2(0); vec3 kind = vec3(0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = cell + vec2(i, j); vec3 r = hash3(c); vec2 away = g - c - r.xy; float d = dot(away, away);
    if (d < near) { second = near; near = d; lean = away; kind = hash3(c + 91.7); } else second = min(second, d);
  }
  float fade = smoothstep(2.5, 6., dots), gap = smoothstep(.0, .3, sqrt(second) - sqrt(near));
  vec3 normal = normalize(vec3(-slope + (lean * .75 + (kind.xy - .5) * .75) * mix(.35, .62, fade), 1.));
  vec3 whole = normalize(vec3(-slope, 1.));

  // Walk towards the light. Whatever stands above the line of it casts a shadow, softer the further away it is.
  float shade = 0., t = .16 + .1 * hash(gl_FragCoord.xy), top = h + .04;
  for (int i = 0; i < 17; i++) {
    vec2 q = p + sun.xy * t; vec2 at = q / size;
    float over = max(texture(sand, at).r, texture(stone, at).r) - top - t * sun.z;
    shade = max(shade, over / (.16 + t * .14)); t *= 1.29;
  }
  shade = smoothstep(0., 1., shade);

  // Hollows, and sand close beside a rock, see less of the sky
  float round_ = 0., rock = 0.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854 + .3; vec2 d = vec2(cos(a), sin(a));
    round_ += ground(p + d * 1.3); rock += texture(stone, (p + d * 1.1) / size).r + .6 * texture(stone, (p + d * 2.6) / size).r;
  }
  float open = clamp(1. - .5 * max(round_ / 8. - h, 0.), .5, 1.) * (1. - .42 * smoothstep(0., 9., rock));

  vec3 light = normalize(vec3(sun.xy, sun.z));
  float lit = max(dot(normal, light), 0.) * .8 + max(dot(whole, light), 0.) * .2;
  float drift = noise(vec3(p * .06, 3.)) - .5;
  vec3 body = tint * (.86 + .3 * kind.z) * (1. + .07 * drift) * mix(vec3(1), vec3(1.03, 1., .95), kind.x);
  body = mix(body, fleck, step(.965, kind.y) * .55 * fade);
  body = mix(body, vec3(1), step(.985, kind.x) * .3);
  body *= mix(1., .74 + .26 * gap, fade);
  vec3 bright = vec3(1.62, 1.55, 1.42) * lit * (1. - shade), sky = vec3(.47, .45, .43) * open * (.8 + .2 * whole.z);
  colour = vec4(pow(clamp(body * (bright + sky), 0., 1.), vec3(1. / 2.2)), 1);
}
