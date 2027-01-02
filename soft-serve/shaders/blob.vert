// Loose ice cream: one ball for each bead, all drawn at once. Its surface is bent towards the outside of the lump it is in, so that a heap of them looks like one soft mass.
in vec3 place;
in vec4 bead;                                // where it is, and how big
in vec3 tone, outward;                       // its colour, and the way out of the lump. That is shorter the less there is around it.
in vec3 other, side;                         // how the colour next to it differs, and on which side, so that the two meet halfway
uniform mat4 view, sun; uniform float along;
out vec3 at, facing, own, colours; out vec4 inSun;
void main() {
  at = bead.xyz + vec3(along, 0, 0) + place * bead.w; own = place; colours = tone + other * clamp(dot(side, place) * bead.w, 0., .5); facing = normalize(place + outward * 1.7);
  inSun = sun * vec4(at + facing * .03, 1); gl_Position = view * vec4(at, 1);
}
