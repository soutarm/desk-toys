// A square that faces us around each loose bead, for drop.frag
in vec3 place;                               // a corner, -1 to 1
in vec4 bead; in vec3 tone;
uniform mat4 view; uniform float along, far; uniform vec3 eye, right, up, toward;
out vec2 on; out vec3 colours; out float near, big;
void main() {
  vec3 c = bead.xyz + vec3(along, 0, 0); big = bead.w; on = place.xy * 1.75; colours = tone; near = far + dot(c - eye, toward);
  gl_Position = view * vec4(c + (right * on.x + up * on.y) * big, 1);
}
