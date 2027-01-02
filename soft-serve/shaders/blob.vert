// Loose ice cream as plain balls, one for each bead: for browsers that cannot melt them together (see wax.frag)
in vec3 place;
in vec4 bead;                                // where it is, and how big
in vec3 tone;                                // its colour
uniform mat4 view, sun; uniform float along;
out vec3 at, facing, own, colours; out vec4 inSun;
void main() {
  at = bead.xyz + vec3(along, 0, 0) + place * bead.w; own = place; colours = tone; facing = place;
  inSun = sun * vec4(at + facing * .03, 1); gl_Position = view * vec4(at, 1);
}
