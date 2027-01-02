// Loose ice cream, as the one smooth surface that melt.frag has made of it, like the wax in the lava lamp
in vec2 on;
uniform sampler2D skin, form;
uniform mat4 view, sun; uniform vec3 eye, right, up, toward; uniform vec2 wide; uniform float far, lift;
out vec4 colour;

const float EDGE = .27;
void main() {
  vec4 s = texture(skin, on), f = texture(form, on); float soft = max(fwidth(s.a), .004); if (s.a < EDGE - soft) discard;
  vec3 n = normalize(f.xyz), at = eye + (-toward + right * (on.x * 2. - 1.) * wide.x + up * (on.y * 2. - 1. + lift) * wide.y) * (far - f.w), c = cartoon(s.rgb, n, normalize(at - eye), lit(sun * vec4(at + n * .05, 1)), true);
  vec4 p = view * vec4(at, 1); gl_FragDepth = p.z / p.w * .5 + .5;
  colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), smoothstep(EDGE - soft, EDGE + soft, s.a));
}
