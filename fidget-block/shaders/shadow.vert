// The same shapes, seen from the light, to find out what is in shadow
in vec3 place;
uniform mat4 model, sun;
void main() { gl_Position = sun * model * vec4(place, 1); }
