// Makes one smooth surface of what near.frag and drop.frag found: its colour and amount, and the way it faces and how near it is
uniform sampler2D nearest, front, much;
uniform vec3 eye, right, up, toward; uniform vec2 wide; uniform float far, lift;
layout(location = 0) out vec4 skin; layout(location = 1) out vec4 form;

float height(ivec2 q, float other) { q = clamp(q, ivec2(0), textureSize(front, 0) - 1); float w = texelFetch(front, q, 0).a; return w > .5 ? max(texelFetch(nearest, q, 0).r + log(w) / NEARER - .05, other - .12) : other - .12; }
vec3 seen(vec2 q, float near) { vec2 p = q / vec2(textureSize(front, 0)) * 2. - 1.; return (-toward + right * p.x * wide.x + up * (p.y + lift) * wide.y) * (far - near); }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); vec4 f = texelFetch(front, q, 0); if (f.a < .5) { skin = vec4(0); form = vec4(toward, 0); return; }
  float near = height(q, -99.); const int E = 2; vec2 x = vec2(E, 0), y = vec2(0, E), c = gl_FragCoord.xy;
  vec3 n = normalize(cross(seen(c + x, height(q + ivec2(E, 0), near)) - seen(c - x, height(q - ivec2(E, 0), near)), seen(c + y, height(q + ivec2(0, E), near)) - seen(c - y, height(q - ivec2(0, E), near))));
  skin = vec4(f.rgb / f.a, texelFetch(much, q, 0).r); form = vec4(n, near);
}
