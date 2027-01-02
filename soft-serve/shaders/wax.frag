// Loose ice cream: one smooth surface around all the beads that drop.frag has added up, like the wax in the lava lamp
in vec2 on;
uniform sampler2D front, much;
uniform mat4 view, sun; uniform vec3 eye, right, up, toward; uniform vec2 wide; uniform float far, lift;
out vec4 colour;

const float EDGE = .27;
// The place seen at a point of the window, and how near the surface is there
vec3 seen(vec2 q, float other) {
  float w = texture(front, q).a, near = w > 1e-7 ? max(log(w) / NEARER + MIDDLE - .05, other - .12) : other - .12;
  return eye + (-toward + right * (q.x * 2. - 1.) * wide.x + up * (q.y * 2. - 1. + lift) * wide.y) * (far - near);
}
void main() {
  float m = texture(much, on).r, soft = max(fwidth(m), .004); if (m < EDGE - soft) discard;
  vec4 f = texture(front, on); if (f.a <= 1e-7) discard; float near = log(f.a) / NEARER + MIDDLE - .05;
  vec2 e = 1.5 / vec2(textureSize(front, 0)); vec3 at = seen(on, near), n = normalize(cross(seen(on + vec2(e.x, 0), near) - seen(on - vec2(e.x, 0), near), seen(on + vec2(0, e.y), near) - seen(on - vec2(0, e.y), near)));
  vec3 c = cartoon(f.rgb / f.a, n, normalize(at - eye), lit(sun * vec4(at + n * .05, 1)), true);
  vec4 p = view * vec4(at, 1); gl_FragDepth = p.z / p.w * .5 + .5;
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), smoothstep(EDGE - soft, EDGE + soft, m));
}
