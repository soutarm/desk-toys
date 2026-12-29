// A tool painted by render/tool-art.js: its colours, and which way each part faces, lit like everything else
in vec2 at; in float high; out vec4 colour;
uniform sampler2D paint, facing;
uniform vec3 sun; uniform vec4 pose; uniform float seen, shadow;
void main() {
  if (shadow > 0.) {                // softer where the tool is higher
    float blur = clamp(.6 + log2(1. + high * shadow), 0., 5.), dark = 0.; vec2 e = exp2(blur) * .5 / vec2(textureSize(paint, 0));
    for (int i = 0; i < 9; i++) dark += textureLod(paint, at + e * vec2(i % 3 - 1, i / 3 - 1), blur).a / 9.;
    colour = vec4(0, 0, 0, dark * .46 * seen); return;
  }
  vec4 c = texture(paint, at); if (c.a < .004) discard;
  vec2 n = (texture(facing, at).rg / c.a - .5) * 2.; float s = sin(pose.z), k = cos(pose.z), z = sqrt(max(1. - dot(n, n), .02));
  vec3 normal = normalize(vec3(n.x * k - n.y * s, n.x * s + n.y * k, z)), light = normalize(vec3(sun.xy, sun.z * 1.5));
  vec3 body = pow(c.rgb / c.a, vec3(2.2));
  float lit = max(dot(normal, light), 0.), gleam = pow(max(dot(normal, normalize(light + vec3(0, 0, 1))), 0.), 40.) * .13;
  colour = vec4(pow(clamp(body * (vec3(1.5, 1.45, 1.35) * lit + vec3(.42, .44, .48)) + gleam, 0., 1.), vec3(1. / 2.2)), 1) * c.a * seen;
}
