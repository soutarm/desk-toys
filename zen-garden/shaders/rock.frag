// One rock, half sunk. The outline and height are copies of rim() and crown() in js/sim/rocks.js.
in vec2 spot; out vec4 colour;
uniform vec4 place; uniform vec3 look;      // look: seed, tone, spin
uniform vec3 sun, tint; uniform float dots, shadow;   // shadow: above 0, draw only its shadow, this soft

float outside(vec2 p) {
  float a = atan(p.y, p.x) - look.z, s = look.x;
  return length(p) / (place.z * (1. + .15 * cos(2. * a + s) + .07 * cos(3. * a + s * 2.3) + .03 * cos(5. * a + s * 4.1)));
}
vec2 own(vec2 p) { float c = cos(look.z), s = sin(look.z); return vec2(p.x * c + p.y * s, p.y * c - p.x * s); }     // turns with the rock
float skin(vec2 p) {                        // height with every bump
  float o = outside(p), z = place.z * .9 * pow(max(1. - pow(min(o, 1.), 2.4), 0.), .55);
  vec3 q = vec3(own(p), z) / place.z + look.x * 3.;
  float facet = abs(noise(q * 1.5 + 5.) - .5) * 2., pits = layers(q * 5.);
  return z + place.z * (.34 * (facet - .4) * smoothstep(1., .6, o) + .12 * (pits - .5)) + .05 * (layers(q * place.z * 2.2) - .5);
}
void main() {
  float o = outside(spot);
  if (shadow > 0.) { colour = vec4(0, 0, 0, .5 * smoothstep(1. + shadow, 1. - shadow, o)); return; }
  float edge = (1. - o) * place.z * dots;
  if (edge < -.5) discard;
  float e = .9 / dots, z = skin(spot);
  vec3 normal = normalize(vec3(skin(spot - vec2(e, 0)) - skin(spot + vec2(e, 0)), skin(spot - vec2(0, e)) - skin(spot + vec2(0, e)), 2. * e));
  vec3 light = normalize(vec3(sun.xy, sun.z * 1.25)), q = vec3(own(spot), z) + look.x * 9.;

  float shade = 0., t = .3;
  for (int i = 0; i < 6; i++) { shade = max(shade, (skin(spot + sun.xy * t) - z - t * sun.z * 1.25) / (.2 + t * .2)); t *= 1.6; }

  float cloud = layers(q * .35), speck = noise(q * 5.5), vein = smoothstep(.035, .0, abs(layers(q * vec3(.28, .5, .4) + 11.) - .5));
  vec3 stone = mix(mix(vec3(.105, .115, .125), vec3(.20, .195, .185), smoothstep(.1, .5, look.y)), mix(vec3(.23, .185, .15), vec3(.14, .165, .16), step(.75, look.y)), step(.5, look.y));
  stone *= .72 + .75 * cloud; stone = mix(stone, stone * 1.9, step(.74, speck) * .5); stone = mix(stone, stone * .45, step(speck, .24) * .6);
  stone = mix(stone, vec3(.42, .41, .38), vein * .3 * step(.4, fract(look.x * 5.)));
  float dust = smoothstep(.80, 1.02, o + .22 * (layers(vec3(spot * 1.6, 2.)) - .5)) * smoothstep(.15, .6, normal.z + .25);        // sand caught low down
  stone = mix(stone, tint * .8, dust * .7);

  float lit = max(dot(normal, light), 0.) * (1. - smoothstep(0., 1., shade));
  vec3 sky = vec3(.34, .37, .42) * (.45 + .55 * normal.z) * mix(1., .55, smoothstep(.75, 1., o));
  float gleam = pow(max(dot(normal, normalize(light + vec3(0, 0, 1))), 0.), 22.) * .05 * (1. - shade);
  colour = vec4(pow(clamp(stone * (vec3(2.1, 2., 1.85) * lit + sky * 1.25) + max(gleam, 0.), 0., 1.), vec3(1. / 2.2)), 1) * clamp(edge + .5, 0., 1.);
}
