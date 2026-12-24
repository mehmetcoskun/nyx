// uState row 0 holds light and growth per neuron, row 1 its offset from home.
const NEURON_STATE = `
uniform sampler2D uState;
uniform float uTime;
vec4 stateOf(float id, int row) { return texelFetch(uState, ivec2(int(id + .5), row), 0); }
vec3 drift(vec3 p, float id) {
  return vec3(sin(uTime * .7 + id * 1.7 + p.y), cos(uTime * .6 + id * 2.3 + p.z), sin(uTime * .8 + id * .9 + p.x)) * .035;
}
`;

// Resting neurons are gray glass; electricity is the only colour.
const PAINT = `
vec3 paint(float light) {
  vec3 rest = vec3(.6, .62, .65) * (.03 + .66 * smoothstep(.06, .62, light));
  vec3 hot = mix(vec3(1., .8, .1), vec3(1., .96, .8), smoothstep(1.1, 2.3, light)) * (.35 + .75 * light);
  return mix(rest, hot, smoothstep(.62, 1.05, light));
}
`;

const FACING = `
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-m.xyz);
  gl_Position = projectionMatrix * m;
`;

export const CORTEX_SHADER = {
  vertexShader: `
attribute float crease;
varying vec3 vNormal, vView, vPoint;
varying float vCrease;
void main() {
  vec4 m = modelViewMatrix * vec4(position, 1.);
  vCrease = crease;
  vPoint = position;
  ${FACING}
}`,
  fragmentShader: `
uniform float uGrow;
uniform vec4 uFlash[8];
varying vec3 vNormal, vView, vPoint;
varying float vCrease;
void main() {
  vec3 n = normalize(vNormal);
  float rim = pow(1. - abs(dot(n, vView)), 3.), light = max(0., dot(n, normalize(vec3(.35, .85, .4)))), flash = 0.;
  float glass = (rim * .36 + light * .1 + .01) * (1. - vCrease * .8);
  for (int i = 0; i < 8; i++) { vec3 d = vPoint - uFlash[i].xyz; flash += uFlash[i].w * exp(-dot(d, d) * .62); }
  float shown = smoothstep(0., .18, uGrow * 1.25 - (4.6 - vPoint.z) / 9.4);
  vec3 electric = mix(vec3(1., .74, .1), vec3(1., .95, .75), rim) * flash * (.05 + rim * .62 + light * .16) * (1. - vCrease * .75);
  gl_FragColor = vec4((mix(vec3(.3, .31, .33), vec3(.74, .77, .8), rim) * glass + electric) * shown, 1.);
}`,
};

export const CELL_SHADER = {
  vertexShader: `${NEURON_STATE}
attribute vec3 dat;
varying vec3 vNormal, vView;
varying float vLight, vReach, vGrow;
void main() {
  vec4 s = stateOf(dat.x, 0);
  vGrow = s.y;
  vReach = dat.y;
  vLight = s.x;
  float open = smoothstep(0., .25, s.y * 1.3 - dat.y);
  vec4 m = modelViewMatrix * vec4(position + normal * dat.z * open + stateOf(dat.x, 1).xyz + drift(position, dat.x) * (.6 + dat.y), 1.);
  ${FACING}
}`,
  fragmentShader: `${PAINT}
varying vec3 vNormal, vView;
varying float vLight, vReach, vGrow;
void main() {
  if (vReach > vGrow * 1.3) discard;
  float edge = 1. - abs(dot(normalize(vNormal), vView));
  vec3 c = paint(vLight) * (.45 + .95 * edge) * (1. - .55 * vReach);
  gl_FragColor = vec4(c, clamp(smoothstep(.04, .5, vLight) * (1.15 - .7 * vReach), 0., 1.));
}`,
};

export const BODY_SHADER = {
  vertexShader: `${NEURON_STATE}
attribute vec3 home;
attribute vec2 dat;
varying vec3 vNormal, vView;
varying float vLight;
void main() {
  vec4 s = stateOf(dat.x, 0);
  vLight = s.x;
  float bump = 1. + .09 * sin(position.x * 5. + dat.x * 3.) * sin(position.y * 5. + dat.x) * sin(position.z * 4.);
  float size = dat.y * .66 * bump * smoothstep(0., .3, s.y) * smoothstep(.08, .26, s.x) * (1. + .03 * sin(uTime * 1.6 + dat.x));
  vec4 m = modelViewMatrix * vec4(home + position * size + stateOf(dat.x, 1).xyz + drift(home, dat.x) * .6, 1.);
  ${FACING}
}`,
  fragmentShader: `${PAINT}
varying vec3 vNormal, vView;
varying float vLight;
void main() {
  float front = abs(dot(normalize(vNormal), vView));
  vec3 c = paint(vLight);
  gl_FragColor = vec4(c * (.5 + .7 * pow(1. - front, 1.6)) + c * pow(front, 5.) * (.6 + .9 * vLight), 1.);
}`,
};

export const GLOW_SHADER = {
  vertexShader: `${NEURON_STATE}
uniform float uScale;
attribute vec2 dat;
varying float vLight;
void main() {
  vec4 s = stateOf(dat.x, 0);
  vLight = s.x * s.y;
  vec4 m = modelViewMatrix * vec4(position + stateOf(dat.x, 1).xyz + drift(position, dat.x) * .6, 1.);
  gl_Position = projectionMatrix * m;
  gl_PointSize = uScale * dat.y * (4. + 5. * vLight) / -m.z;
}`,
  fragmentShader: `${PAINT}
varying float vLight;
void main() {
  float a = pow(max(0., 1. - length(gl_PointCoord - .5) * 2.), 2.6);
  gl_FragColor = vec4(paint(vLight), a * .42 * smoothstep(.7, 1.3, vLight));
}`,
};

// uWire holds light, growth and resting brightness per axon.
export const AXON_SHADER = {
  vertexShader: `${NEURON_STATE}
uniform sampler2D uWire;
attribute vec3 dat;
attribute vec2 ends;
varying float vAlong;
varying vec4 vWire;
void main() {
  vWire = texelFetch(uWire, ivec2(int(dat.x + .5), 0), 0);
  vAlong = dat.y;
  vec3 p = position + normal * dat.z * (1. + vWire.x * .9) + mix(drift(position, ends.x), drift(position, ends.y), dat.y) * .6;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,
  fragmentShader: `
varying float vAlong;
varying vec4 vWire;
void main() {
  if (vAlong > vWire.y) discard;
  vec3 c = mix(vec3(.5, .52, .55), vec3(1., .82, .2), smoothstep(.1, .5, vWire.x));
  gl_FragColor = vec4(c, clamp(.15 * vWire.z + vWire.x * .5, 0., 1.));
}`,
};

export const BOLT_SHADER = {
  vertexShader: `
attribute vec2 dat;
varying vec2 vBolt;
void main() { vBolt = dat; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
varying vec2 vBolt;
void main() {
  float a = abs(vBolt.x), core = exp(-a * a * 70.), halo = exp(-a * a * 7.) * (1. - a);
  gl_FragColor = vec4((vec3(1., .95, .78) * core * 2.7 + vec3(1., .74, .08) * halo * .3) * vBolt.y, 1.);
}`,
};

const SCREEN_VERTEX = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const BLUR_SHADER = {
  vertexShader: SCREEN_VERTEX,
  fragmentShader: `
varying vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uStep;
uniform float uCut;
void main() {
  vec3 sum = vec3(0.);
  float weight = 0.;
  for (int i = -6; i <= 6; i++) {
    float k = exp(-float(i * i) / 14.);
    sum += min(max(texture2D(uImage, vUv + uStep * float(i)).rgb - uCut, 0.), vec3(6.)) * k;
    weight += k;
  }
  gl_FragColor = vec4(sum / weight, 1.);
}`,
};

// The page is #0b0b0c; the picture fades into it at the edges, and a little grain hides banding.
export const FILM_SHADER = {
  vertexShader: SCREEN_VERTEX,
  fragmentShader: `
varying vec2 vUv;
uniform sampler2D uImage, uNear, uMiddle, uWide;
uniform float uTime;
const vec3 GROUND = vec3(.0431, .0431, .0471);
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23)) + uTime) * 43758.5); }
void main() {
  vec3 s = texture2D(uImage, vUv).rgb + texture2D(uNear, vUv).rgb * .55 + texture2D(uMiddle, vUv).rgb * .6 + texture2D(uWide, vUv).rgb * .55;
  s = 1. - exp(-s * 1.25);
  s *= smoothstep(0., .05, vUv.x) * smoothstep(1., .95, vUv.x) * smoothstep(0., .05, vUv.y) * smoothstep(1., .95, vUv.y);
  gl_FragColor = vec4(GROUND + s * (1. - GROUND) + (grain(gl_FragCoord.xy) - .5) / 200., 1.);
}`,
};
