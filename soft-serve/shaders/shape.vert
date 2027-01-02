// Puts each shape in its place
in vec3 place, normal, mixed;
uniform mat4 model, view, sun;
out vec3 at, facing, own, colours; out vec4 inSun;
void main() {
  vec4 p = model * vec4(place, 1); at = p.xyz; own = place; colours = mixed; facing = transpose(inverse(mat3(model))) * normal;
  inSun = sun * vec4(at + normalize(facing) * .022, 1); gl_Position = view * p;
}
