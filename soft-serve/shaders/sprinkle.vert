// All the sprinkles at once: a small rod for each
in vec3 place, normal;                       // a rod along z
in vec3 bead, tone, along;                   // where it is, its colour, and which way it lies
uniform mat4 view, sun;
out vec3 at, facing, own, colours; out vec4 inSun;
void main() {
  vec3 a = normalize(along), u = normalize(cross(a, abs(a.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), v = cross(a, u); mat3 turn = mat3(u, v, a);
  at = bead + turn * place; facing = turn * normal; own = place; colours = tone;
  inSun = sun * vec4(at + facing * .05, 1); gl_Position = view * vec4(at, 1);
}
