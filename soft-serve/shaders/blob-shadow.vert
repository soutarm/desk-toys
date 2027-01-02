// Loose ice cream, seen from the light
in vec3 place; in vec4 bead;
uniform mat4 sun; uniform float along;
void main() { gl_Position = sun * vec4(bead.xyz + vec3(along, 0, 0) + place * bead.w, 1); }
