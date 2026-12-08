export const BONES = 32

const HASH = `
float h1(float a, float b) {
  vec3 p3 = fract(vec3(a, b, a) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float n1(float x, float sd) {
  float i = floor(x);
  float f = x - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(h1(i, sd), h1(i + 1.0, sd), f) * 2.0 - 1.0;
}
`

export const STROKE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 a_pos;
layout(location=1) in vec2 a_nrm;
layout(location=2) in vec2 a_arc;
layout(location=3) in vec4 a_shape;
layout(location=4) in vec4 a_color;
layout(location=5) in vec4 a_bind;
layout(location=6) in vec4 a_anim;
uniform mat3 uView;
uniform vec3 uBones[${BONES * 2}];
uniform float uPx;
uniform float uPenLaw;
uniform float uTime;
uniform float uBoilK;
uniform float uBoil;
uniform float uWind;
out vec2 v_local;
out vec2 v_tan;
out float v_lat;
out float v_s;
flat out float v_L;
flat out float v_hw;
flat out float v_seed;
flat out float v_born;
flat out vec3 v_col;
flat out float v_tool;
flat out float v_press;
flat out float v_body;
flat out float v_law;
flat out float v_thin;
${HASH}
void main() {
  int b0 = int(a_bind.z * 255.0 + 0.5);
  int b1 = int(a_bind.w * 255.0 + 0.5);
  float wt = a_anim.x;
  vec3 p3 = vec3(a_pos, 1.0);
  vec2 pa = vec2(dot(uBones[b0 * 2], p3), dot(uBones[b0 * 2 + 1], p3));
  vec2 pb = vec2(dot(uBones[b1 * 2], p3), dot(uBones[b1 * 2 + 1], p3));
  vec2 p = mix(pa, pb, wt);
  vec2 na = vec2(dot(uBones[b0 * 2].xy, a_nrm), dot(uBones[b0 * 2 + 1].xy, a_nrm));
  vec2 nb = vec2(dot(uBones[b1 * 2].xy, a_nrm), dot(uBones[b1 * 2 + 1].xy, a_nrm));
  vec2 n = normalize(mix(na, nb, wt) + vec2(1e-6, 0.0));
  float flip = sign(uBones[b0 * 2].x * uBones[b0 * 2 + 1].y - uBones[b0 * 2].y * uBones[b0 * 2 + 1].x);
  float s = a_arc.x;
  float seed = a_shape.y;
  float sway = a_shape.w * uWind;
  if (sway != 0.0) {
    float ph = a_anim.z * 6.2832;
    p += sway * vec2(sin(uTime * 0.9 + ph + p.x * 0.006) + 0.45 * sin(uTime * 2.1 + ph * 1.7 + p.x * 0.013), 0.25 * sin(uTime * 1.3 + ph));
  }
  float bo = a_anim.y * 2.0 * uBoil;
  if (bo > 0.0) {
    float q = s / 17.0;
    float k = uBoilK;
    p += bo * vec2(
      0.7 * n1(q, seed + k * 7.13) + 0.45 * n1(s / 6.5, seed + k * 3.31 + 11.0),
      0.7 * n1(q + 13.1, seed + k * 5.77 + 5.0) + 0.45 * n1(s / 6.5 + 9.7, seed + k * 2.17 + 23.0));
  }
  float tool = floor(a_color.a * 255.0 + 0.5);
  float isPen = step(0.5, tool) * step(tool, 1.5);
  float law = isPen > 0.5 ? uPenLaw : 1.0;
  float hw = a_shape.x * law;
  float minHw = 0.5 / uPx;
  float thin = 1.0;
  if (hw < minHw) { thin = hw / minHw; hw = minHw; }
  float geo = isPen > 0.5 ? max(hw * 1.4, 3.2 * law) + 1.0 / uPx + 0.6 : hw + 2.6 + 1.0 / uPx;
  float code = floor(a_bind.x * 255.0 + 0.5);
  float side = mod(code, 2.0) * 2.0 - 1.0;
  float cap = floor(code * 0.5);
  vec2 tg = vec2(n.y, -n.x) * flip;
  float along = cap > 1.5 ? geo : (cap > 0.5 ? -geo : 0.0);
  vec2 q2 = p + n * side * geo + tg * along;
  v_local = q2;
  v_tan = tg;
  v_lat = side * geo;
  v_s = s + along;
  v_L = a_arc.y;
  v_hw = hw;
  v_seed = seed;
  v_born = a_shape.z;
  v_col = a_color.rgb;
  v_tool = tool;
  v_press = a_bind.y * 1.3;
  v_body = a_anim.w;
  v_law = law;
  v_thin = thin;
  gl_Position = vec4((uView * vec3(q2, 1.0)).xy, 0.0, 1.0);
}
`

export const STROKE_FS = `#version 300 es
precision highp float;
in vec2 v_local;
in vec2 v_tan;
in float v_lat;
in float v_s;
flat in float v_L;
flat in float v_hw;
flat in float v_seed;
flat in float v_born;
flat in vec3 v_col;
flat in float v_tool;
flat in float v_press;
flat in float v_body;
flat in float v_law;
flat in float v_thin;
uniform sampler2D uTooth;
uniform vec3 uGrain;
uniform vec3 uPaper;
uniform vec2 uReveal;
uniform float uCount;
uniform float uFade;
out vec4 frag;
${HASH}

void tooth(vec2 uv, vec2 dir, float drag, out float th, out float th0, out float low) {
  vec3 c = texture(uTooth, uv).rgb;
  th0 = c.r;
  low = c.g;
  float v = c.r;
  if (drag > 0.0) {
    vec2 d = dir * (drag / 512.0);
    float a = texture(uTooth, uv + d).r;
    float b = texture(uTooth, uv - d).r;
    v = clamp(0.5 + ((a + b + 2.0 * c.r) * 0.25 - 0.5) * 1.42, 0.0, 1.0);
  }
  th = clamp(v + (c.b - 0.5) * 0.1, 0.0, 1.0);
}

float waxCover(float th, float low, float A, out float film) {
  float r = min(0.99, 0.02 + (1.0 - (1.0 - A) * (1.0 - A)));
  float tau = clamp((th - (1.0 - r)) / 0.22 + 0.5, 0.0, 1.0);
  float pit = 0.0;
  if (A > 0.45) pit = 0.8 * clamp((A - 0.45) / 0.35, 0.0, 1.0) * clamp(low / 0.12, 0.0, 1.0);
  film = tau * (1.0 - exp(-4.0 * A));
  return pit + (1.0 - pit) * tau * (0.72 + 0.28 * tau);
}

vec4 wax() {
  float seed = v_seed;
  float hw0 = v_hw;
  float w = 2.0 * hw0;
  float s = v_s;
  float L = v_L;
  float e = L - s;
  float p = clamp(v_press, 0.08, 1.3);
  float thread = step(p, 0.55);
  float heap = (1.0 - thread) * step(h1(seed, 1.0), 0.3);
  float v = 0.2 + 0.55 * h1(seed, 2.0);
  float lift = step(0.55, v);
  float setLen = mix(2.0 + 2.5 * h1(seed, 3.0), 3.0 + 5.0 * h1(seed, 3.0), thread);
  float liftLen = min(8.0 + v * 30.0, L * 0.45);
  float tilt = (h1(seed, 4.0) - 0.5) * 0.3;
  float rag = clamp(0.55 + 0.018 * w, 0.55, 1.5) * min(1.0, hw0 / 2.5);
  float sc = clamp(s, 0.0, L);
  float ww = hw0 * (1.0 + 0.07 * (1.0 - v) * min(1.0, p)) * (1.0 + 0.05 * n1(sc / 35.0, seed + 41.0));
  if (sc < setLen) {
    float u = sc / setLen;
    ww *= mix(1.06 - 0.06 * u, 0.3 + 0.7 * u * u, thread);
  }
  if (lift > 0.5 && e < liftLen) ww *= 0.3 + 0.7 * sqrt(clamp(e / liftLen, 0.0, 1.0));
  float eL = rag * (0.55 * n1(sc / 1.7, seed + 51.0) + 0.3 * n1(sc / 5.5, seed + 52.0) + 0.35 * n1(sc / 22.0, seed + 53.0));
  float eR = rag * (0.55 * n1(sc / 1.7, seed + 61.0) + 0.3 * n1(sc / 5.5, seed + 62.0) + 0.35 * n1(sc / 22.0, seed + 63.0));
  float bi = floor(sc / 34.0);
  if (h1(seed + 400.0, bi) < 0.35) {
    float c = (bi + h1(seed + 401.0, bi)) * 34.0;
    float l = 3.0 + 5.0 * h1(seed + 402.0, bi);
    float d = sc - (c - l * 0.5);
    if (d > 0.0 && d < l) {
      float u = sin(3.14159 * d / l) * (0.4 + 1.1 * h1(seed + 403.0, bi)) * (0.6 + 0.02 * w) * min(1.0, hw0 / 4.0);
      if (h1(seed + 404.0, bi) < 0.5) eL -= u; else eR -= u;
    }
  }
  float lo = -max(0.3, ww + eL);
  float hi = max(0.3, ww + eR);
  float lat = v_lat;
  float aa = fwidth(lat) * 0.7 + 1e-4;
  float as = fwidth(s) * 0.7 + 1e-4;
  float inside = smoothstep(lo - aa, lo + aa, lat) * (1.0 - smoothstep(hi - aa, hi + aa, lat));
  if (inside <= 0.001) return vec4(0.0);
  float f = clamp((lat - lo) / (hi - lo), 0.0, 1.0);
  float eF = clamp(1.7 / w, 0.07, 0.3);
  float kIn = clamp(floor((w - 3.4) / 5.0 + 0.5), 1.0, 15.0);
  float j;
  float bm;
  bool edge = false;
  if (f < eF) { j = 0.0; bm = eF * 0.5; edge = true; }
  else if (f > 1.0 - eF) { j = kIn + 1.0; bm = 1.0 - eF * 0.5; edge = true; }
  else {
    float g = (f - eF) / (1.0 - 2.0 * eF);
    g = clamp(g + (0.3 / kIn) * n1(g * kIn * 1.3 + 3.0, seed + 200.0), 0.0, 0.9999);
    float ji = floor(g * kIn);
    j = ji + 1.0;
    bm = eF + (ji + 0.5) / kIn * (1.0 - 2.0 * eF);
  }
  float lh = edge ? 0.5 : 0.72 + 0.28 * h1(seed + 201.0, j);
  if (!edge && kIn > 1.5) {
    float ng = 1.0 + floor(h1(seed, 202.0) * 2.4);
    for (int g = 0; g < 2; g++) {
      float gf = float(g);
      float c = 1.0 + floor(h1(seed + 203.0, gf) * kIn);
      if (gf < ng && abs(j - c) < 0.5) lh *= 1.0 - 0.42 * (0.5 + 0.5 * h1(seed + 204.0, gf));
    }
  }
  float lTilt = 1.0 + tilt * (2.0 * bm - 1.0);
  float skew = (h1(seed, 5.0) - 0.5) * 6.0;
  float ls = max(0.0, skew * (bm - 0.5) + mix(0.4, 1.5, thread) * h1(seed + 301.0, j) + thread);
  float le = lift > 0.5
    ? L - min(liftLen * 0.55, L * 0.3) * h1(seed + 300.0, j) * (0.5 + 0.5 * (edge ? 1.5 : 1.0))
    : L - 1.6 * h1(seed + 300.0, j);
  float laneOn = smoothstep(ls - as, ls + as, s) * (1.0 - smoothstep(le - as, le + as, s));
  if (laneOn <= 0.001) return vec4(0.0);
  float patchK = 1.0 + 0.12 * n1(sc / 26.0, seed + 31.0) + 0.04 * n1(sc / 12.0, seed + 32.0);
  if (sc < setLen) {
    float u = sc / setLen;
    patchK *= thread > 0.5 ? 0.45 + 0.55 * u : (heap > 0.5 ? 1.25 - 0.25 * u : 1.1 - 0.1 * u);
  }
  if (lift > 0.5) {
    if (e < liftLen) { float q = clamp(e / liftLen, 0.0, 1.0); patchK *= 0.2 + 0.8 * q * q; }
  } else if (e < 8.0) patchK *= 1.0 + 0.22 * (1.0 - max(e, 0.0) / 8.0);
  float pe = (0.10 + 0.95 * p) * lh * lTilt * patchK * (1.0 + 0.12 * n1(sc / 30.0, seed + 100.0 + j));
  float A = clamp(pe, 0.0, 0.985);
  float streak = 0.0;
  if (!edge && w > 9.0) {
    float wi = floor(sc / 70.0);
    float sf = 0.12 + 0.76 * h1(seed + 820.0, wi);
    float s0 = (wi + h1(seed + 840.0, wi) * 0.5) * 70.0;
    float sl = 14.0 + 52.0 * h1(seed + 860.0, wi);
    float hf = (0.35 + 0.35 * h1(seed + 880.0, wi)) / max(4.0, w);
    if (h1(seed + 800.0, wi) < 0.6 && sc > s0 && sc < s0 + sl && abs(f - sf) < hf) streak = 1.0;
  }
  float cs = dot(v_col, vec3(13.1, 71.7, 37.3));
  vec2 off = vec2(h1(cs, 1.0), h1(cs, 2.0));
  float bias = (h1(seed, 77.0) - 0.5) * 0.07;
#ifdef LITE
  float thA; float t0A; float lowA;
  tooth(v_local * (uGrain.z < 0.5 ? uGrain.x : uGrain.y) + off, v_tan, 0.0, thA, t0A, lowA);
  float film;
  float cov = waxCover(clamp(thA + bias, 0.0, 1.0), lowA, A, film);
  float t0 = t0A;
#else
  float drag = hw0 > 2.0 ? 1.6 : 0.0;
  float thA; float t0A; float lowA; float thB; float t0B; float lowB;
  tooth(v_local * uGrain.x + off, v_tan, drag, thA, t0A, lowA);
  tooth(v_local * uGrain.y + off, v_tan, drag, thB, t0B, lowB);
  float filmA; float filmB;
  float covA = waxCover(clamp(thA + bias, 0.0, 1.0), lowA, A, filmA);
  float covB = waxCover(clamp(thB + bias, 0.0, 1.0), lowB, A, filmB);
  float cov = mix(covA, covB, uGrain.z);
  float film = mix(filmA, filmB, uGrain.z);
  float t0 = mix(t0A, t0B, uGrain.z);
#endif
  vec3 col = v_col;
  if (streak > 0.5) {
    float lum = dot(col, vec3(0.3, 0.59, 0.11));
    col = mix(col, uPaper, clamp(0.16 + 0.44 * pow(1.0 - lum, 2.2), 0.0, 0.62) * 0.55);
  }
  vec3 packd = col * (1.0 + (t0 - 0.5) * 0.10);
  vec3 thinc = mix(col, uPaper, 0.27);
  vec3 c = mix(thinc, packd, film);
  return vec4(c, cov * inside * laneOn);
}

vec4 pen() {
  float seed = v_seed;
  float s = v_s;
  float L = v_L;
  float hw0 = v_hw;
  float sc = clamp(s, 0.0, L);
  float e = L - sc;
  float pr0 = clamp(v_press, 0.05, 1.3);
  float base = 0.35 + 3.25 * v_body;
  float sp0 = 0.42 + 0.3 * h1(seed, 1.0);
  float land = 0.3 + 0.4 * h1(seed, 2.0);
  float headLen = 2.0 + 2.0 * h1(seed, 3.0);
  float headSwell = 0.1 + 0.1 * h1(seed, 4.0) * (0.5 + land);
  float flick = step(h1(seed, 6.0), 0.72);
  float tailLen = flick > 0.5 ? 4.0 + 6.0 * h1(seed, 7.0) : 3.0 + 3.0 * h1(seed, 7.0);
  tailLen = min(tailLen, L * 0.4);
  float swPer = 10.0 + 20.0 * h1(seed, 8.0);
  float swPh = h1(seed, 9.0) * 6.283;
  float sp = clamp(sp0 + 0.12 * n1(sc / 30.0, seed + 21.0), 0.05, 1.0);
  float pr = pr0 + 0.14 * (n1(sc / 17.0, seed + 22.0) * 0.6 + n1(sc / 61.0, seed + 23.0) * 0.4);
  float wf = 1.0;
  float af = 1.0;
  if (sc < headLen) {
    float u = sc / headLen;
    sp *= 0.35 + 0.65 * u;
    pr += land * 0.25 * (1.0 - u);
    wf = 1.0 + headSwell * sin(3.14159 * min(1.0, u * 1.4));
  }
  if (e < tailLen) {
    float u = max(0.0, e / tailLen);
    if (flick > 0.5) { wf *= 0.35 + 0.65 * pow(u, 0.7); af *= 0.45 + 0.55 * pow(u, 0.6); sp = min(1.0, sp + (1.0 - u) * 0.3); }
    else { sp *= 0.4 + 0.6 * u; pr += 0.15 * (1.0 - u); }
  }
  float starve = 1.0 - 0.5 * smoothstep(0.66, 0.92, n1(sc / 15.0, seed + 24.0) * 0.5 + 0.5);
  float gi = floor(sc / 200.0);
  float inGap = 0.0;
  if (h1(seed + 100.0, gi) < 0.55) {
    float gc = (gi + h1(seed + 101.0, gi)) * 200.0;
    if (gc > 10.0) {
      float gl = 0.8 + 2.4 * h1(seed + 102.0, gi);
      float ramp = 1.6 + 2.0 * h1(seed + 103.0, gi);
      float dg = abs(sc - gc) - gl * 0.5;
      if (dg < 0.0) inGap = 1.0;
      starve = min(starve, 0.25 + 0.75 * clamp(dg / ramp, 0.0, 1.0));
    }
  }
  float slowF = clamp(1.0 - sp * 1.4, 0.0, 1.0);
  float swA = 0.27 * (0.3 + 0.7 * slowF);
  float phase = 6.283 * (sc / swPer + 0.35 * n1(sc / 45.0, seed + 25.0)) + swPh;
  float sw = 0.75 * sin(phase) + 0.25 * sin(phase * 0.37 + 1.3);
  float ink = 0.2 * n1(sc / 12.0, seed + 26.0);
  float hwE = hw0 * (0.55 + 0.7 * pr) * (1.06 - 0.12 * sp) * (1.0 + swA * sw) * (1.0 + 0.14 * ink) * wf * (0.62 + 0.38 * starve) * (1.0 + 0.045 * n1(sc / 2.1, seed + 27.0));
  float dens = base * (0.25 + 1.1 * pr) * (1.18 - 0.42 * sp) * (1.0 + ink) * af * (0.45 + 0.55 * starve);
  float d = length(vec2(s - sc, v_lat));
  float aa = fwidth(v_lat) * 0.7 + 1e-4;
  float line = (1.0 - smoothstep(hwE - aa, hwE + aa, d)) * (1.0 - inGap);
  float D = dens * line;
  float burn = n1(sc / 25.0, seed + 30.0) * 0.5 + 0.5;
  if (h1(seed, 5.0) < 0.4 && L > 16.0 && v_thin > 0.99) {
    float r = (2.1 + 0.6 * h1(seed, 12.0)) * (0.8 + 0.2 * clamp(pr0 / 0.6, 0.0, 1.4)) * v_law * min(1.0, hw0 / (1.2 * v_law));
    float st = 1.06 + 0.28 * h1(seed, 14.0);
    float db = length(vec2((s - h1(seed, 13.0) * 0.3 * r) / st, v_lat));
    float blob = 1.0 - smoothstep(r - aa, r + aa, db);
    float rim = smoothstep(r * 0.5, r * 0.85, db);
    D = max(D, blob * 2.5 * (0.55 + 0.45 * base / 2.25) * (0.62 + 0.38 * rim));
    burn = max(burn, blob);
  }
  if (flick < 0.5 && h1(seed, 15.0) < 0.14 && L > 16.0 && v_thin > 0.99) {
    float r = (1.7 + 0.3 * h1(seed, 16.0)) * v_law * min(1.0, hw0 / (1.2 * v_law));
    float db = length(vec2(s - L, v_lat));
    float blob = 1.0 - smoothstep(r - aa, r + aa, db);
    D = max(D, blob * 2.1 * (0.55 + 0.45 * base / 2.25));
  }
  if (D <= 0.003) return vec4(0.0);
#ifdef LITE
  float thA; float t0A; float lowA;
  tooth(v_local * (uGrain.z < 0.5 ? uGrain.x : uGrain.y), v_tan, 0.0, thA, t0A, lowA);
  float t = t0A;
  float skA = 0.7 * t0A * t0A + 0.5 * pow(t0A, 6.0);
  float gate = clamp((D - skA) / 0.12 + 0.5, 0.0, 1.0);
#else
  float thA; float t0A; float lowA; float thB; float t0B; float lowB;
  tooth(v_local * uGrain.x, v_tan, 0.0, thA, t0A, lowA);
  tooth(v_local * uGrain.y, v_tan, 0.0, thB, t0B, lowB);
  float t = mix(t0A, t0B, uGrain.z);
  float skA = 0.7 * t0A * t0A + 0.5 * pow(t0A, 6.0);
  float skB = 0.7 * t0B * t0B + 0.5 * pow(t0B, 6.0);
  float gate = mix(clamp((D - skA) / 0.12 + 0.5, 0.0, 1.0), clamp((D - skB) / 0.12 + 0.5, 0.0, 1.0), uGrain.z);
#endif
  if (gate <= 0.0) return vec4(0.0);
  float de = D * gate * (1.0 + (0.5 - t) * 0.10);
  float ds = de < 1.2 ? de : 1.2 + 2.8 * (1.0 - exp(-(de - 1.2) / 1.9));
  vec3 c0 = v_col;
  float lum = dot(c0, vec3(0.3, 0.59, 0.11));
  float keep = lum * lum;
  vec3 light = mix(c0, vec3(1.0), 0.27 * (1.0 - keep));
  vec3 mid = mix(c0, vec3(1.0), 0.10 * (1.0 - keep));
  vec3 deep = c0 * mix(vec3(0.65, 0.69, 0.79), vec3(1.0), keep);
  vec3 blobc = c0 * mix(vec3(0.49, 0.54, 0.63), vec3(1.0), keep);
  vec3 c;
  if (ds < 1.0) c = light;
  else if (ds < 1.9) c = mix(light, mid, (ds - 1.0) / 0.9);
  else if (ds < 2.7) c = mix(mid, c0, (ds - 1.9) / 0.8);
  else if (ds < 3.5) c = mix(c0, deep, (ds - 2.7) / 0.8);
  else c = mix(deep, blobc, clamp((ds - 3.5) / 0.5, 0.0, 1.0));
  if (ds > 2.4) {
    vec3 sheen = mix(vec3(0.275, 0.333, 0.498), c0, keep);
    c = mix(c, sheen, clamp((ds - 2.4) / 1.3, 0.0, 1.0) * burn * 0.4);
  }
  float a = pow(clamp(ds, 0.0, 1.0), 0.6) * gate;
  return vec4(c, a);
}

// Opaque paint from a flat brush: full cover in the body, bristle lanes that vary a little in value, a soft start, a
// lifting end that runs dry, and broken edges where the dry brush lets the paper's tooth show through.
vec4 gouache() {
  float seed = v_seed;
  float hw = v_hw;
  float s = v_s;
  float L = v_L;
  float sc = clamp(s, 0.0, L);
  float p = clamp(v_press, 0.08, 1.3);
  float ww = hw * (1.0 + 0.04 * n1(sc / 40.0, seed + 3.0));
  ww *= 0.8 + 0.2 * sqrt(clamp(sc / max(hw * 0.8, 1.0), 0.0, 1.0));
  ww *= 0.6 + 0.4 * sqrt(clamp((L - sc) / max(hw * 1.4, 1.0), 0.0, 1.0));
  float rag = min(1.2, 0.035 * hw + 0.25);
  float eL = rag * (0.6 * n1(sc / 2.3, seed + 11.0) + 0.4 * n1(sc / 9.0, seed + 12.0));
  float eR = rag * (0.6 * n1(sc / 2.3, seed + 21.0) + 0.4 * n1(sc / 9.0, seed + 22.0));
  float lo = -max(0.3, ww + eL);
  float hi = max(0.3, ww + eR);
  float lat = v_lat;
  float aa = fwidth(lat) * 0.7 + 1e-4;
  float inside = smoothstep(lo - aa, lo + aa, lat) * (1.0 - smoothstep(hi - aa, hi + aa, lat));
  if (inside <= 0.001) return vec4(0.0);
  float f = clamp((lat - lo) / (hi - lo), 0.0, 1.0);
  float nb = clamp(hw * 0.45, 3.0, 36.0);
  float lane = 0.5 + 0.5 * n1(f * nb + 0.15 * n1(sc / 50.0, seed + 34.0), seed + 31.0);
  float dry = clamp(sc / max(L, 1.0) * 1.2 - 0.85 + (1.0 - p) * 0.7, 0.0, 1.0);
  float rim = 1.0 - smoothstep(0.0, 0.22, min(f, 1.0 - f));
  float cs = dot(v_col, vec3(13.1, 71.7, 37.3));
  vec2 off = vec2(h1(cs, 1.0), h1(cs, 2.0));
  float th; float t0; float low;
  tooth(v_local * uGrain.x + off, v_tan, hw > 2.0 ? 1.6 : 0.0, th, t0, low);
  // the dry brush skips the low grain first: at the edges, along the weak bristles and toward the end
  float need = clamp(dry * (0.55 + 0.45 * (1.0 - lane)) + rim * (0.08 + 0.6 * dry), 0.0, 1.0);
  float cov = smoothstep(need - 0.12, need + 0.02, th + 0.08);
  float lum = (lane - 0.5) * 0.07 + (t0 - 0.5) * 0.04;
  vec3 c = v_col * (1.0 + lum);
  return vec4(c, cov * inside);
}

void main() {
  float span = max(uReveal.y, 1e-4);
  float rv = (uReveal.x * (1.0 + span) - v_born / max(uCount, 1.0)) / span;
  if (rv <= 0.0) discard;
  float tip = rv * v_L;
  vec4 c = v_tool > 1.5 ? gouache() : v_tool > 0.5 ? pen() : wax();
  float a = c.a * v_thin * uFade;
  if (rv < 1.0) {
    float edge = 0.0;
    if (v_tool < 0.5 || v_tool > 1.5) {
      float u = clamp(v_lat / max(v_hw, 1.0), -1.0, 1.0);
      edge = v_hw * (0.9 * u * u + 0.35 * n1(v_lat * 0.45, v_seed + 91.0));
    }
    a *= 1.0 - smoothstep(tip - 1.0, tip + 0.5, v_s + edge);
  }
  if (a <= 0.004) discard;
  frag = vec4(c.rgb * a, a);
}
`

export const FLAT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 a_pos;
uniform mat3 uView;
void main() {
  gl_Position = vec4((uView * vec3(a_pos, 1.0)).xy, 0.0, 1.0);
}
`

export const FLAT_FS = `#version 300 es
precision highp float;
uniform vec4 uColor;
out vec4 frag;
void main() {
  frag = uColor;
}
`
