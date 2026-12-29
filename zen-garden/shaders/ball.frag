// The ball: polished stone, turning as it rolls
in vec2 spot; out vec4 colour;
uniform vec4 place; uniform mat3 roll; uniform vec3 sun; uniform float dots, seen, shadow;
void main() {
  float r = length(spot) / place.z;
  if (shadow > 0.) { colour = vec4(0, 0, 0, .5 * smoothstep(1. + shadow, 1. - shadow, r) * seen); return; }
  float edge = (1. - r) * place.z * dots; if (edge < -.5) discard;
  vec3 normal = vec3(spot / place.z, sqrt(max(1. - r * r, 0.))), light = normalize(vec3(sun.xy, sun.z * 1.5)), q = normal * roll;
  float cloud = layers(q * 1.7 + 4.), vein = smoothstep(.05, 0., abs(layers(q * 1.3 + 9.) - .5));
  vec3 stone = mix(vec3(.10, .17, .155), vec3(.24, .33, .29), cloud) * (.9 + .2 * noise(q * 14.)); stone = mix(stone, vec3(.62, .66, .60), vein * .55);
  float lit = max(dot(normal, light), 0.), gleam = pow(max(dot(normal, normalize(light + vec3(0, 0, 1))), 0.), 90.) * .55;
  float bounce = (1. - normal.z) * .22;
  colour = vec4(pow(clamp(stone * (vec3(1.7, 1.62, 1.5) * lit + vec3(.36, .39, .43) * (.4 + .6 * normal.z) + bounce) + gleam, 0., 1.), vec3(1. / 2.2)), 1) * clamp(edge + .5, 0., 1.) * seen;
}
