// GLSL for the three passes: paint (shapes + sparkles), light (bloom), composite.

export const MAX_LIGHTS = 8;
export const SHAPE_TEXELS = 22;   // 0-12 paint and form, 13-18 the value ramp (.a: dry, grade from, grade to), 19 the grade paint, 20 reflect, 21 distance

const common = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

// ---------------------------------------------------------------- paint: shapes
export const paintVS = common + /* glsl */ `
layout(location=0) in vec2 aLocal;
layout(location=1) in float aD;
layout(location=2) in vec2 aN;
layout(location=3) in vec3 aBone;   // bone0, bone1, weight of bone1
layout(location=4) in float aShape;
layout(location=5) in vec4 aSt;      // stroke: u, v, kind (0 fill, 1 stroke, 2 accent), seed
layout(location=6) in vec4 aCt;      // stroke: center (local), length, width
uniform sampler2D uBones;            // 2 texels per bone: (a,b,c,d) (tx,ty,_,_)
uniform sampler2D uShapes;
uniform mat3 uView;                  // picture -> clip
uniform vec2 uKey;                   // direction toward the key light, picture space
uniform vec4 uCam;                   // the camera: x, y (px at the subject), z (distance units)
uniform vec4 uLens;                  // vanishing point x, y; the subject's distance; px the ground at distance 1 lies under the horizon
// a point lying on the ground: its distance is read from its y, then it is projected for this camera
vec2 onFloor(vec2 p) {
  float dy = p.y - uLens.y; if (dy < 1.0 || uLens.w <= 0.0) return p;
  float d = uLens.w / dy, m = d / max(d - uCam.z, 0.06);
  return uLens.xy + m * (p - uLens.xy - uCam.xy * uLens.z / d);
}
out vec2 vLocal; out float vD; out vec2 vP; out vec2 vLk; out float vS; out vec2 vWorld; out vec2 vNw; out vec2 vEdgeNw;
flat out int vShape;
out vec2 vUV; flat out vec4 vStroke; flat out vec2 vCenter; out vec2 vWorldF;
out float vDist;                     // log2 of the distance from the camera (focus)

void boneOf(int i, out mat2 L, out vec2 T) {
  ivec2 c = ivec2((i % 1024) * 2, i / 1024);
  vec4 a = texelFetch(uBones, c, 0), b = texelFetch(uBones, c + ivec2(1, 0), 0);
  L = mat2(a.x, a.y, a.z, a.w); T = b.xy;
}
void main() {
  int sid = int(aShape + 0.5); vShape = sid;
  vec4 t4 = texelFetch(uShapes, ivec2(4, sid), 0);   // frame center, half size
  vec4 t5 = texelFetch(uShapes, ivec2(5, sid), 0);   // frame angle ...
  mat2 L0, L1; vec2 T0, T1;
  boneOf(int(aBone.x + 0.5), L0, T0); boneOf(int(aBone.y + 0.5), L1, T1);
  float w = aBone.z;
  mat2 L = mat2(mix(L0[0], L1[0], w), mix(L0[1], L1[1], w));
  vec2 wp = mix(L0 * aLocal + T0, L1 * aLocal + T1, w);
  // a stroke is ONE loaded brush: its shading is evaluated once, at its center
  bool isStroke = aSt.z > 0.5;
  // ...unless the shape asks for low stroke contrast (skin): then shading moves toward the
  // fragment, so the strokes blend into a smooth painted gradient instead of a patchwork
  float sc = texelFetch(uShapes, ivec2(10, sid), 0).w;
  vec2 shp = isStroke ? mix(aLocal, aCt.xy, clamp(sc * 1.6, 0.0, 1.0)) : aLocal;
  vUV = aSt.xy; vStroke = vec4(aSt.z, aSt.w, aCt.z, aCt.w); vCenter = aCt.xy;
  float ca = cos(t5.x), sa = sin(t5.x);
  mat2 R = mat2(ca, sa, -sa, ca);                     // frame -> local
  vec2 q = transpose(R) * (shp - t4.xy);
  vP = q / t4.zw;                                     // normalised shape coords (~unit disc)
  mat2 Li = inverse(L);
  // elongated shapes are cylinders, not domes: no light or normal along the long axis
  float cyl = smoothstep(1.6, 3.2, t4.z / t4.w);
  vec2 lk = transpose(R) * (Li * uKey);
  // not a plain normalize: when the key runs along a cylinder the cross term is ~0 and
  // normalize() would blow noise up into blotches. Keep weak directions weak.
  vec2 lk2 = vec2(lk.x * (1.0 - cyl) * 0.6, lk.y) / max(length(lk), 1e-6);
  vLk = lk2 / max(length(lk2), 0.6);
  vec2 pc = vec2(vP.x * (1.0 - cyl), vP.y);
  vS = dot(pc, -vLk);                                // shade coordinate: across the axis only for cylinders
  vec2 g = R * (pc / t4.zw);                          // ellipse / cylinder gradient in local space
  vNw = normalize(transpose(Li) * g + 1e-6) * length(pc);
  vEdgeNw = dot(aN, aN) > 0.0 ? normalize(transpose(Li) * aN) : vec2(0.0);
  vWorld = isStroke ? mix(L0 * shp + T0, L1 * shp + T1, w) : wp;
  bool flr = texelFetch(uShapes, ivec2(16, sid), 0).a > 0.5;
  // distance from the camera: a floor point's from its y, an upright shape's from its plane
  float dz = flr && uLens.w > 0.0 ? uLens.w / max(wp.y - uLens.y, 1.0) : texelFetch(uShapes, ivec2(21, sid), 0).x;
  vDist = log2(max(dz - uCam.z, 0.06));
  if (flr) { wp = onFloor(wp); vWorld = onFloor(vWorld); }
  vWorldF = wp; vLocal = aLocal; vD = aD;
  gl_Position = vec4((uView * vec3(wp, 1.0)).xy, 0.0, 1.0);
}`;

export const paintFS = common + /* glsl */ `
in vec2 vLocal; in float vD; in vec2 vP; in vec2 vLk; in float vS; in vec2 vWorld; in vec2 vNw; in vec2 vEdgeNw;
flat in int vShape;
in vec2 vUV; flat in vec4 vStroke; flat in vec2 vCenter; in vec2 vWorldF;
in float vDist;
uniform vec4 uFocus;                      // focus: log2 distance in focus, screen px of softness per stop away, most px, on
uniform sampler2D uShapes;
uniform sampler2D uOcc;                   // caster ids (shape id + 1), half resolution, picture order
uniform vec4 uLightScr[${MAX_LIGHTS}];    // light and its floor point in device px
uniform int uShadows;
uniform int uShadowSamples;
uniform float uScatter, uAirGlow;
uniform sampler2D uNoise;
uniform sampler2D uTooth;                 // paper tooth (R), valleys (G), cockle (B); ranked
uniform sampler2D uPortal, uPortalE;      // the picture behind an aperture (renderer: view.inner), device px
uniform int uHasPortal;                   // 0: no inner picture this frame, an aperture is its own paint (a pupil)
uniform vec3 uHaze; uniform float uHazeAmt;
uniform int uNumLights;
uniform vec4 uLightPos[${MAX_LIGHTS}];   // xyz, range
uniform vec4 uLightCol[${MAX_LIGHTS}];   // rgb * intensity, rim
uniform float uLightFloor[${MAX_LIGHTS}]; // picture y of the ground under the light (0 = none)
uniform float uLightWarm;
uniform float uBoil;
uniform vec4 uDusk;                       // the night's glaze on every paint: colour, amount (kit/cahaya.js waktu)
uniform vec4 uFill;                       // sky fill: colour, amount (soft light from above on everything)                      // boil frame (0, 1, 2) x amount: shifts only the edge's noise
layout(location=0) out vec4 oColor;
layout(location=1) out vec4 oEmit;
layout(location=2) out vec4 oDof;      // blur px / 16, (log2 distance + 4) / 24: the focus gather's input

vec4 N(vec2 texels) { return texture(uNoise, texels * (1.0 / 512.0)); }
vec4 TP(vec2 texels) { return texture(uTooth, texels * (1.0 / 512.0)); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

void main() {
  vec4 T0 = texelFetch(uShapes, ivec2(0, vShape), 0);  // base, depth
  vec4 T1 = texelFetch(uShapes, ivec2(1, vShape), 0);  // shade, mode
  vec4 T2 = texelFetch(uShapes, ivec2(2, vShape), 0);  // light side, amount
  vec4 T3 = texelFetch(uShapes, ivec2(3, vShape), 0);  // line, width
  vec4 T5 = texelFetch(uShapes, ivec2(5, vShape), 0);  // frameAngle, streakAngle, texAmt, speckle
  vec4 T6 = texelFetch(uShapes, ivec2(6, vShape), 0);  // shadeAt, softness, roundness, emissive
  vec4 T7 = texelFetch(uShapes, ivec2(7, vShape), 0);  // rough, pool, texOffset
  vec4 T8 = texelFetch(uShapes, ivec2(8, vShape), 0);  // spot center, radius, amount
  vec4 T9 = texelFetch(uShapes, ivec2(9, vShape), 0);  // spot color, edge softness
  vec4 T10 = texelFetch(uShapes, ivec2(10, vShape), 0); // ground, receive, hasStrokes
  vec4 T11 = texelFetch(uShapes, ivec2(11, vShape), 0); // drift colour, amount
  vec4 T12 = texelFetch(uShapes, ivec2(12, vShape), 0); // cast, ramp steps, ramp variety, wash
  float dryK = texelFetch(uShapes, ivec2(13, vShape), 0).a;   // dry brush: strokes dragged with little paint
  bool isStroke = vStroke.x > 0.5;

  float depth = T0.a;
  vec2 lp = vLocal + T7.zw;
  // streak frame (shape-local): u along the brush, v across
  vec2 sd = vec2(cos(T5.y), sin(T5.y));
  vec2 sp = vec2(dot(lp, sd), dot(lp, vec2(-sd.y, sd.x)));
  float strA = N(sp * vec2(32.0 / 300.0, 32.0 / 4.5)).r;            // long dry-brush streaks
  float strB = N(sp * vec2(32.0 / 70.0, 32.0 / 1.8) + 91.0).r;      // short bristle marks
  vec2 lpS = isStroke ? vCenter + T7.zw : lp;        // where shading decisions are sampled
  float blot = N(lpS * (64.0 / 170.0) + 37.0).b;                     // broad loading of the brush
  if (isStroke) { strA = N(lpS * (32.0 / 40.0) + 7.0).r; strB = 0.5; }
  float speck = N(lp * (2.0 / 1.6) + 211.0).g;
  vec2 boilOff = uBoil * vec2(41.3, 23.7);            // a new hand-drawn edge every boil frame
  float eN = N(lp * (16.0 / 7.0) + 53.0 + boilOff).a;
  float eF = N(lp * (2.0 / 1.3) + 17.0 + boilOff).g;

  // ---- 1. silhouette: ragged, thinning, pooling edge
  // the edge may wander only a fraction of the local half-thickness: on a thin shape a full
  // 1-2 px wander eats through it. Strokes carry no thickness (they use their own stamp).
  float thk = isStroke ? 99.0 : vUV.x;
  float rough = T7.x * clamp((thk - 0.6) / 4.0, 0.12, 1.0);
  float wob = (eN - 0.5) * 2.2 * rough + (eF - 0.5) * 0.9 * rough;
  float de = vD - wob;                               // signed distance to the ragged edge
  // far layers were painted wet-in-wet: their edges melt into what is behind
  float aa = max(fwidth(vD), 1e-3) * 0.8 + T9.a + depth * depth * 5.0;
  float cov = 1.0 - smoothstep(-aa, aa, de);
  // out of focus (kit/kamera.js): how wide this paint is blurred (device px), written with its distance
  // for the composite's gather. Softening each shape's own edge instead ate small shapes into grain.
  float dof = uFocus.w > 0.0 ? min(abs(vDist - uFocus.x) * uFocus.y, uFocus.z) : 0.0;
  vec2 dofOut = vec2(dof / 16.0, (vDist + 4.0) / 24.0);
  float thin = smoothstep(-3.5 - T9.a * 2.0, 0.0, de);           // 1 at the edge
  float edgeProx = smoothstep(-10.0, 0.0, vD);
  float gap = smoothstep(0.6, 0.85, strB) * thin;    // bristle gaps where paint runs out
  cov *= 1.0 - gap * 0.6;
  // dry edge: where the paint thins at the silhouette, it catches only the peaks of the
  // paper's tooth (shape-local, so it sticks). A ranked tooth makes this a percentile cut.
  float toothL = TP(lp * 0.8 + 333.0 + boilOff).r;
  if (rough > 0.0 && T9.a < 1.5) {   // a soft (wet) edge stays soft: no dry break
    float load = 1.0 - smoothstep(-2.6 * rough * (1.0 - depth * 0.7), 0.3, de);       // paint left on the brush
    float x = load - (1.0 - toothL) * 0.85, wx = max(0.08, fwidth(x));   // wider than a pixel: no 1x jaggies
    cov *= smoothstep(-wx, wx, x);
  }
  // ---- 4a. brush stroke stamp: round loaded start, tapering dry tail, bristle gaps
  float bristle = 0.5;
  if (isStroke) {
    float u = vUV.x, v = vUV.y, Ls = vStroke.z, Ws = vStroke.w, sd = vStroke.y;
    float along = u * Ls, across = v * Ws * 0.5;
    bristle = N(vec2(along * (32.0 / 55.0), across * (32.0 / 1.1)) + vec2(sd * 3.1, sd * 1.7)).r;
    float wu = sqrt(clamp(u / 0.10, 0.0, 1.0)) * (1.0 - 0.5 * smoothstep(0.45, 1.0, u));
    bool blade = vStroke.x > 2.5 && vStroke.x < 3.5;      // a grass blade: pressed at the root, flicked off to a point
    bool facet = vStroke.x > 3.5;      // a facet: one flat pull of a loaded flat brush, square at both ends
    if (blade) wu = sqrt(clamp(u / 0.06, 0.0, 1.0)) * pow(max(1.0 - u, 0.0), 0.75);
    if (facet) wu = smoothstep(0.0, 0.05, u) * (1.0 - 0.12 * smoothstep(0.7, 1.0, u));
    float rag = (N(vec2(along * (16.0 / 5.0), sd * 7.0 + v * 3.0)).a - 0.5) * 0.35;
    float r = abs(v) / max(wu, 1e-3) + rag;
    // paint load across the stroke: full in the middle, thinning to the sides; a dry brush
    // along the tail. Where the load runs out, paint holds only on the paper's tooth peaks
    // and in bristle lanes, so the stroke's sides and tail break up instead of ending in a
    // clean vector edge (the crayon lesson from dino-zoom: tooth decides which grains take it).
    float dry = (blade ? 0.1 + 0.3 * u : facet ? 0.06 + 0.3 * smoothstep(0.6, 1.0, u) : 0.12 + 0.8 * smoothstep(0.3, 1.0, u)) * clamp(T5.z, 0.15, 1.2);
    dry = min(dry * (1.0 + dryK * 4.0) + dryK * 0.35, 1.6);   // a dry brush skips over the tooth along its whole length
    float lane = N(vec2(across * (32.0 / 1.4) + sd * 5.3, along * (32.0 / 400.0) + sd)).r;
    float load = clamp((0.95 - r) * 4.5, 0.0, 1.0);
    load *= 1.0 - smoothstep(0.62, 0.92, lane) * dry * 0.9;
    load *= 1.0 - smoothstep(0.72 - dry * 0.35, 0.93, bristle) * dry * 0.8;
    load *= 1.0 - smoothstep(facet ? 0.95 : 0.86, 1.0, u + (bristle - 0.5) * (facet ? 0.08 : 0.2));
    float th = TP(vec2(along, across) * 0.85 + vec2(sd * 17.0, sd * 29.0)).r;
    float need = (1.0 - th) * (0.35 + 0.6 * dry);
    float wn = max(0.07, fwidth(load - need));
    float sa = smoothstep(need - wn, need + wn, load);
    cov *= sa * 0.96;
  }
  if (cov < 0.002) discard;
  // ---- an aperture: the shape is a hole cut in this picture's paint; the next picture shows
  // through it, ringed by a rim of the shape's own paint along the ragged edge
  vec4 T17 = texelFetch(uShapes, ivec2(17, vShape), 0), T18 = texelFetch(uShapes, ivec2(18, vShape), 0);
  if (T17.a > 0.5 && uHasPortal == 1) {
    vec2 suv = gl_FragCoord.xy / vec2(textureSize(uPortal, 0));
    // the hole's own edge sits inside the mesh's and wanders (two scales of noise, shape-local so it
    // grows with the hole and never swims); between them a lip of the shape's paint, dry where it meets
    // the hole: it breaks on the paper's tooth and pools darker at its inner edge
    float R = max(T18.a, 0.01), pn = N(lp * (1.0 / 90.0) + 71.0).r * 0.65 + N(lp * (1.0 / 22.0) + 13.0).g * 0.35;
    float eD = vD + R * 0.55 + (pn - 0.5) * R * 1.1, fw = max(fwidth(vD), 1e-4);
    float rimK = smoothstep(-fw, fw, eD + (toothL - 0.55) * R * 0.35);
    vec3 lip = T0.rgb * (0.8 + 0.35 * toothL) * mix(1.0, 0.6, smoothstep(R * 0.3, 0.0, eD) * T7.y);
    vec3 pc = mix(texture(uPortal, suv).rgb, lip, rimK);
    oColor = vec4(pc * cov, cov);
    oEmit = vec4(texture(uPortalE, suv).rgb * (1.0 - rimK) * cov, cov);
    oDof = vec4(dofOut * cov, 0.0, cov);
    return;
  }

  // ---- 6. point lights fall on the shape (computed first: they fill the key shade) (diffuse on the facing side, rim on facing edges)
  float rnd = T6.z;
  vec3 n = normalize(vec3(vNw * rnd, sqrt(max(1.0 - rnd * rnd * dot(vNw, vNw), 0.04))));
  if (dot(vEdgeNw, vEdgeNw) > 0.0) n = normalize(mix(n, vec3(vEdgeNw * 0.9, 0.44), edgeProx * rnd));
  float gnd = T10.x;                                  // ground: faces up the picture, recedes in y
  // strokes: light mostly per fragment (smooth, like the reference), a little per stroke
  vec2 wpos = isStroke ? mix(vWorld, vWorldF, 0.7) : vWorldF;
  vec3 lit = vec3(0.0), rim = vec3(0.0), scat = vec3(0.0), bnc = vec3(0.0); vec2 ldir = vec2(0.0);
  float myId = float(vShape + 1);
  float jit = hash12(gl_FragCoord.xy);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uNumLights) break;
    vec3 Lv = vec3(uLightPos[i].xy - wpos, uLightPos[i].z);
    vec3 nn = n;
    float fl = uLightFloor[i];
    if (gnd > 0.5 && fl > 0.0) {   // on the floor plane: (x, depth) with the light hanging above its floor point
      Lv = vec3(uLightPos[i].x - wpos.x, (fl - wpos.y) * 1.3, (fl - uLightPos[i].y) + uLightPos[i].z * 0.3);
      nn = vec3(0.0, 0.0, 1.0);
    }
    float dist = length(Lv);
    vec3 ld = Lv / dist;
    // falloff: a soft inverse square (gentle core, long tail) that reaches zero at the range
    // softly. The old cubic peaked hard at the lamp and read as one hot spot.
    float Rr = uLightPos[i].w * (1.0 + gnd * 0.3);                       // pools spread wider on the floor
    float qd = dist / (Rr * 0.3);
    float fall = 1.1 / (1.0 + qd * qd) * (1.0 - smoothstep(0.45, 1.0, dist / Rr));
    // ---- 2D occlusion: march toward the light (or its floor point, for the ground) through
    // the caster mask. Only casters painted AFTER this shape (in front of it) can block it.
    float vis = 1.0;
    if (uShadows > 0 && i < 4 && T6.w <= 0.0 && fall > 0.004) {   // no march where the lamp can't reach
      vec2 p0 = gl_FragCoord.xy, p1 = (gnd > 0.5 && uLightScr[i].w > 0.0) ? uLightScr[i].zw : uLightScr[i].xy;
      float occ = 0.0;
      // the lamp has a size: aim each sample at a different point of its disc, so the shadow
      // gets a penumbra that widens away from the caster (a point light gives a ruled edge)
      vec2 dir = normalize(p1 - p0 + 1e-4), perp = vec2(-dir.y, dir.x);
      float lampPx = 70.0 * length(vec2(dFdx(vWorldF.x), dFdy(vWorldF.x))) > 0.0 ? 70.0 / max(length(vec2(dFdx(vWorldF.x), dFdy(vWorldF.x))), 0.05) : 70.0;
      // stratified, not random: per-pixel random offsets turn the penumbra into stipple.
      // Fixed offsets per sample + a tiny dither give a smooth graded shadow.
      float ns = float(uShadowSamples);
      for (int k = 0; k < 32; k++) {
        if (k >= uShadowSamples) break;
        float t = (float(k) + 0.5 + (jit - 0.5) * 0.6) / ns * 0.94;
        float h = (fract(float(k) * 0.618034) - 0.5) + (jit - 0.5) * 0.05;
        vec2 q = mix(p0, p1 + perp * h * lampPx, t);
        vec4 mk = texelFetch(uOcc, ivec2(q * 0.5), 0);
        float id = floor(mk.r * 255.0 + 0.5) + floor(mk.g * 255.0 + 0.5) * 256.0;
        occ += (id > myId + 0.5) ? (1.0 - t * 0.5) : 0.0;
      }
      vis = exp(-occ * 0.65 * 20.0 / ns);
    }
    // wrapped diffuse: the light turns round the form gradually (a painter's soft terminator)
    float diff = pow(clamp((dot(nn, ld) + 0.6) / 1.6, 0.0, 1.0), 1.4);
    lit += uLightCol[i].rgb * diff * fall * vis;
    ldir += normalize(uLightPos[i].xy - wpos + 1e-4) * fall * dot(uLightCol[i].rgb, vec3(0.33)) * (0.3 + 0.7 * vis);
    float face = max(dot(vEdgeNw, normalize(Lv.xy + 1e-4)), 0.0);
    // rim: a THIN line on the facing edge (~3 px); a 9 px band read as a glowing outline
    rim += uLightCol[i].rgb * uLightCol[i].a * 0.55 * pow(face, 1.5) * fall * vis * smoothstep(-3.5, -0.4, de);
    // bounce: the lit floor under the lamp throws warm light back up onto the undersides and
    // shade sides of what stands near it, so a lamp lights more than one side of a thing
    if (gnd < 0.5 && fl > 0.0) {
      float db = length((wpos - vec2(uLightPos[i].x, fl)) * vec2(1.0, 1.4)) / (uLightPos[i].w * 0.5);
      float upw = clamp(0.5 + 0.6 * n.y, 0.0, 1.0);                     // faces down (picture +y): takes more
      bnc += uLightCol[i].rgb * exp(-db * db * 1.6) * upw * smoothstep(-30.0, 60.0, fl - wpos.y + 40.0);
    }
    // light scattered in the air: depends on distance in the picture, not on surfaces
    // tight: lit air hugs the lamp; a wide scatter washes the whole picture green
    float d2 = length(uLightPos[i].xy - vWorldF) / (uLightPos[i].w * 0.7);
    float sc = exp(-d2 * d2 * 3.5) * 0.7 + exp(-d2 * 9.0) * 0.3;
    scat += uLightCol[i].rgb * sc;
  }
  // ---- contact shadow: ground right under a caster that stands on it gets darker (AO)
  float ao = 0.0;
  if (uShadows > 0 && gnd > 0.5) {
    for (int k = 0; k < 8; k++) {
      float fk = float(k);
      // short reach: only where a caster actually touches the floor (a floating thing leaves none)
      vec2 off = vec2((fract(fk * 0.618034) - 0.5) * 14.0, 1.5 + fk * 1.6 + jit * 1.2);
      vec4 mk = texelFetch(uOcc, ivec2((gl_FragCoord.xy + off) * 0.5), 0);
      float idA = floor(mk.r * 255.0 + 0.5) + floor(mk.g * 255.0 + 0.5) * 256.0;
      ao += (idA > myId + 0.5) ? (1.0 - fk / 8.5) : 0.0;    // only casters painted in front
    }
    ao = smoothstep(0.0, 3.2, ao);
    lit *= 1.0 - ao * 0.6;
  }
  lit += bnc * 0.3;
  lit *= T10.y; rim *= mix(1.0, T10.y, 0.5);           // receive: parts of the lamp itself take little of its light
  float litL = dot(lit, vec3(0.3, 0.5, 0.2));

  // ---- 2./3. base fill + form shade (+ light side)
  vec3 col = T0.rgb;
  float s = vS;                                      // >0 away from the key light
  // when a lamp dominates, the form shade turns away from the lamp, not the key
  // Its strength fades with distance, so it must stay SOFT: a hard cut that fades
  // out leaves a sharp-edged island (round-15 mistake).
  float lw = smoothstep(0.1, 0.8, length(ldir)) * 0.85 * (1.0 - T10.x);
  float sL = lw > 0.0 ? dot(vNw, -normalize(ldir)) * 1.1 : -9.0;
  s = mix(s, -0.5, lw * 0.8);                       // the key shade gives way to the lamp
  int mode = int(T1.a + 0.5);
  float m = 0.0;
  if (mode == 1) {        // cut: hard edge, broken by the brush
    float j = ((blot - 0.5) * 0.26 + (strA - 0.5) * 0.10 + (strB - 0.5) * 0.04) * min(1.0, length(vLk) * 1.25);
    float x = s - T6.x + j;
    // strokes take ONE colour each: a hard step would make a stroke flip colour in a single
    // frame when its center crosses the cut during animation (popping). Give them a short ramp.
    float w = isStroke ? 0.09 : fwidth(s) * 0.9 + 0.003;
    m = smoothstep(-w, w, x);
    m *= 1.0 - smoothstep(0.75, 0.95, strB) * 0.5 * (1.0 - smoothstep(0.0, 0.25, x));  // dry break at the cut
  } else if (mode == 2) { // soft: painted gradient, wraps around the edge on the shade side
    float j = (blot - 0.5) * 0.25 + (strA - 0.5) * 0.12;
    m = smoothstep(-T6.y, T6.y, s - T6.x + j);
    m = max(m, edgeProx * 0.55 * smoothstep(-0.3, 0.7, s));
  }
  m *= 1.0 - smoothstep(0.05, 0.9, litL) * 0.85;        // lamp light fills the key shade
  if (lw > 0.0 && mode != 0 && T6.w <= 0.0) m = max(m, smoothstep(-0.7, 0.95, sL - T6.x + (blot - 0.5) * 0.2) * lw * 0.88);
  int nR = int(T12.y + 0.5);
  if (nR > 0) {
    // a value ramp: the form is painted in a few mixed paints, light to dark, never blended.
    // Every stroke (a facet) takes exactly one of them, chosen by where it sits on the form and
    // nudged a step by its own seed, so neighbours differ and the planes of the form show.
    float hq = isStroke ? fract(sin(vStroke.y * 51.73) * 9173.3) : blot;
    // under a lamp the ramp turns to the lamp's side (s itself was flattened above to let the lamp fill the key shade)
    float sr = lw > 0.0 ? mix(vS, sL, lw) : s;
    float tone = 0.5 + 0.5 * (sr - T6.x) / 0.85 + T6.z * 0.32 * (dot(vP, vP) - 0.45);
    float fi = clamp(tone, 0.0, 0.999) * float(nR) + (hq - 0.5) * T12.z * (isStroke ? 1.7 : 0.5);
    int idx = clamp(int(floor(fi)), 0, nR - 1);
    col = texelFetch(uShapes, ivec2(13 + idx, vShape), 0).rgb;
    m = clamp(tone, 0.0, 1.0) * (1.0 - smoothstep(0.05, 0.9, litL) * 0.85);
  } else col = mix(col, T1.rgb, m);
  if (T2.a > 0.0 && nR == 0) {
    float j = (blot - 0.5) * 0.3 + (strA - 0.5) * 0.25;
    float x = -s - 0.38 + j;
    float l = mode == 2 ? smoothstep(-0.35, 0.35, x) : smoothstep(-fwidth(s) - 0.003, fwidth(s) + 0.003, x);
    col = mix(col, T2.rgb, l * T2.a * (1.0 - m));
  }
  if (T8.w > 0.0) {       // a soft painted spot (cheek blush)
    // a wet, soft wash: per fragment (not per stroke) and only a little broken, or it reads as a rash
    float r = length(vLocal - T8.xy) / T8.z + (N(vLocal * (64.0 / 90.0) + 71.0).b - 0.5) * 0.12;
    col = mix(col, T9.rgb, (1.0 - smoothstep(0.0, 1.0, r)) * T8.w);
  }

  // ---- colour drift: the brush picks up a second paint in places (value kept)
  if (T11.a > 0.0) {
    float dn = N(lpS * (64.0 / 320.0) + 500.0).b;
    float dw = smoothstep(0.35, 0.85, dn) * T11.a;
    float lc = dot(col, vec3(0.3, 0.55, 0.15)), ld = dot(T11.rgb, vec3(0.3, 0.55, 0.15));
    col = mix(col, T11.rgb * (lc / max(ld, 0.02)), dw);
  }
  // ---- reflected light: the ground's colour comes back up into the shade side, near the rim
  vec4 T20 = texelFetch(uShapes, ivec2(20, vShape), 0);
  if (T20.a > 0.0) {
    float rimR = smoothstep(0.42, 0.95, dot(vP, vP)) * smoothstep(0.05, 0.6, s + 0.25 * vP.y);
    float stepR = isStroke ? step(0.45, rimR + (fract(sin(vStroke.y * 91.7) * 4375.5) - 0.5) * 0.5) : step(0.5, rimR + (blot - 0.5) * 0.55 + (strA - 0.5) * 0.3);
    col = mix(col, T20.rgb, stepR * T20.a);
  }
  // ---- grade: one wash running from one paint into another down the sheet, the meeting ragged
  vec4 T19 = texelFetch(uShapes, ivec2(19, vShape), 0);
  if (T19.a > 0.0) {
    float g0 = texelFetch(uShapes, ivec2(14, vShape), 0).a, g1 = texelFetch(uShapes, ivec2(15, vShape), 0).a;
    float gn = (N(lpS * (64.0 / 380.0) + 77.0).b - 0.5) * 0.9 + (N(lpS * (64.0 / 90.0) + 13.0).g - 0.5) * 0.3;
    col = mix(col, T19.rgb, smoothstep(0.0, 1.0, (vLocal.y - g0) / max(g1 - g0, 1.0) + gn) * T19.a);
  }
  // ---- per-stroke paint: each stroke is its own mix (value, warm/cool), accents lean to light/shade
  if (isStroke) {
    float sd = vStroke.y, jv = (1.0 - depth) * (1.0 - depth) * T10.w;   // far layers: strokes melt into the haze
    float h1 = fract(sin(sd * 12.9898) * 43758.5453), h2 = fract(sin(sd * 78.233) * 12345.678);
    col *= 1.0 + (h1 - 0.5) * (vStroke.x > 2.5 && vStroke.x < 3.5 ? 0.42 : vStroke.x > 3.5 ? 0.07 : 0.13) * jv;   // blades: each its own value
    col *= mix(vec3(1.0), h2 > 0.5 ? vec3(1.035, 1.0, 0.94) : vec3(0.96, 1.0, 1.05), abs(h2 - 0.5) * 2.0 * jv);
    if (vStroke.x > 1.5 && vStroke.x < 2.5) col = s < T6.x ? mix(col, T2.rgb, 0.16 * jv) : mix(col, T1.rgb, 0.18 * jv);
    col *= 1.0 + (bristle - 0.5) * 0.18 * T5.z * jv;   // ridges of the bristles
    col *= 1.0 - (1.0 - vUV.x) * 0.04;                  // more paint where the stroke starts
    if (vStroke.x > 2.5 && vStroke.x < 3.5) col *= mix(0.82, 1.14, vUV.x * vUV.x) * (1.0 - depth) + depth;   // blade: dark root, light tip
  }

  // ---- 4. brush texture, stronger where paint is thin
  float tex = T5.z * (0.6 + 1.3 * thin + 0.7 * m) * (1.0 - depth * 0.85) * (isStroke ? 0.0 : (T10.z > 0.5 ? 0.55 : 1.0));
  float spkTex = T5.z * (1.0 - depth * 0.85);
  float str = (strA - 0.5) * 1.0 + (strB - 0.5) * 0.55;
  col *= 1.0 + str * 0.20 * tex;
  col *= 1.0 + (blot - 0.5) * 0.14 * tex;
  float spk = T5.w * (isStroke ? spkTex * 0.6 : tex);
  // pigment grains: rare and gentle (dense dark specks read as grime at close range);
  // light specks = paper tooth showing through, only where the paint is thin
  col = mix(col, col * 0.88, smoothstep(0.94, 0.995, speck) * spk);
  col = mix(col, min(col * 1.15 + 0.03, vec3(1.0)), smoothstep(0.10, 0.01, speck) * spk * (0.25 + 0.75 * max(thin, m)));
  float pool = exp(-abs(de + 1.1) * 0.9) * T7.y;
  col *= 1.0 - pool * 0.28;

  // ---- 4b. wash: thin wet paint. The paper shows through where the brush was light, the
  // pigment settles in the tooth (granulation), runs to the edge and dries there as a dark line,
  // and a later touch of water pushes it back into a bloom with a crinkled rim (a backrun).
  if (T12.w > 0.0 && !isStroke) {
    float wsh = T12.w;
    float wet = N(lp * (64.0 / 520.0) + 611.0).b, wet2 = N(lp * (64.0 / 150.0) + 87.0).g;
    vec3 paperC = vec3(0.965, 0.945, 0.9);
    col = mix(col, paperC, wsh * clamp(0.18 + 0.75 * (wet - 0.35) + 0.25 * (wet2 - 0.5), 0.0, 0.85));
    col *= 1.0 - smoothstep(0.35, 0.9, 1.0 - toothL) * 0.10 * wsh;
    float br = N(lp * (64.0 / 420.0) + 905.0).r + (wet2 - 0.5) * 0.07;
    // a bloom: paler inside, its pigment pushed out into a soft darker fringe (a thin dark line here reads as a crack)
    col *= 1.0 - exp(-pow((br - 0.66) / 0.07, 2.0)) * 0.10 * wsh * step(br, 0.69);
    col = mix(col, paperC, smoothstep(0.67, 0.71, br) * 0.34 * wsh);
    col *= 1.0 - exp(-abs(de + 2.5) * 0.3) * 0.3 * wsh;
  }

  // ---- 5. line in the shade color, broken, varying width
  if (T3.a > 0.0) {
    float wl = T3.a * (0.45 + 1.0 * N(lp * (32.0 / 28.0) + 300.0).r);
    float onL = 1.0 - smoothstep(wl * 0.5 - aa, wl * 0.5 + aa, abs(vD + T3.a * 0.9 + wob * 0.6));
    onL *= smoothstep(0.28, 0.42, N(lp * (64.0 / 60.0) + 400.0).b);
    col = mix(col, T3.rgb, onL * 0.92);
  }

  float emis = T6.w;
  // dusk: as the day goes the paints lose their colour and take the night's hue (maghrib -> malam on one plate);
  // lamps and what glows are laid over it afterwards, so they stay warm
  if (uDusk.a > 0.0 && emis <= 0.0) {
    float dl = dot(col, vec3(0.3, 0.55, 0.15));
    col = mix(col, mix(col, vec3(dl), 0.6) * uDusk.rgb * 1.7, uDusk.a);
  }
  // sky fill: a cool, soft light from above lifts the side away from the key and the lamp
  // (more on up-facing parts and in the shade), so no side of a form is dead flat
  if (emis <= 0.0 && uFill.a > 0.0) {
    float upF = gnd > 0.5 ? 0.8 : clamp(0.5 - 0.5 * n.y, 0.0, 1.0);
    col += col * uFill.rgb * uFill.a * (0.35 + 0.65 * upF) * (0.55 + 0.45 * m) * (1.0 - depth * 0.6);
  }
  if (emis <= 0.0) {
    lit *= 1.0 - (strB - 0.5) * 0.25 * T5.z;         // light catches the bristle ridges
    // Light on paint is a subtractive glaze: paint x light hue (warm on blue -> yellow-green),
    // brightened, mixed in by a compressed amount. Adding light keeps the hue: wrong.
    float kk = 1.0 - exp(-litL * 1.6);
    vec3 lhue = lit / max(max(lit.r, max(lit.g, lit.b)), 1e-4);
    // most of the brightening is an even lift (lhue * kk), not a gain on the paint: a gain
    // multiplies every brush mark's variation and a textured shape near a lamp mottles
    vec3 glaze = col * lhue * (1.25 + 0.35 * kk) + lhue * (uLightWarm + 0.22 * kk);
    col = mix(col, glaze, kk);
    // hot core: where light is very strong a painter paints the light itself (pale, warm),
    // not ever-more-saturated paint
    // ...but it keeps the paint's own value: a constant hot colour makes a lit blade identical
    // to the lit ground behind it, and the blade vanishes in pieces (kit round K6)
    float lcol = dot(col, vec3(0.3, 0.55, 0.15));
    col = mix(col, mix(lhue, vec3(1.0), 0.2) * 0.97 * clamp(0.45 + 0.7 * lcol, 0.5, 1.0), smoothstep(0.7, 0.98, kk) * 0.5);
    col += rim * (0.3 + col * 0.7) / (1.0 + litL * 0.6);
  }

  col = mix(col, col * vec3(0.55, 0.62, 0.72), ao * 0.55);   // contact shadow: cooler, darker paint
  // ---- 7. atmosphere: far layers drift to the haze, and the haze itself is lit by the lamps
  vec3 scatHue = scat / max(max(scat.r, max(scat.g, scat.b)), 1e-4);
  float scatL = 1.0 - exp(-dot(scat, vec3(0.3, 0.5, 0.2)) * 1.4);
  vec3 hazeLit = mix(uHaze, uHaze * scatHue * 1.9 + scatHue * 0.12, scatL * uScatter);
  col = mix(col, hazeLit, clamp(depth * uHazeAmt, 0.0, 1.0));
  // ...and the haze is not an even film: a broad, cloudy wash (picture-locked, very low frequency)
  float cloud = N(vWorldF * (64.0 / 420.0) + 900.0).b - 0.5 + (N(vWorldF * (64.0 / 140.0) + 950.0).b - 0.5) * 0.5;
  col *= 1.0 + cloud * 0.16 * smoothstep(0.2, 0.9, depth);
  // a thin veil of lit air between the viewer and everything (stronger for far layers)
  col = mix(col, uHaze * scatHue * 2.0 + scatHue * 0.15, scatL * uAirGlow * (0.35 + 0.65 * depth));

  vec3 emit = emis > 0.0 ? col * emis : vec3(0.0);
  col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  oColor = vec4(col * cov, cov);
  oEmit = vec4(emit * cov, cov);
  oDof = vec4(dofOut * cov, 0.0, cov);
}`;

// ---------------------------------------------------------------- caster mask (for 2D shadows)
export const maskFS = common + /* glsl */ `
in float vD; flat in int vShape; flat in vec4 vStroke;
uniform sampler2D uShapes;
out vec4 o;
void main() {
  if (vStroke.x > 0.5 || vD > -0.5) discard;
  if (texelFetch(uShapes, ivec2(12, vShape), 0).x < 0.5) discard;
  int id = vShape + 1;
  o = vec4(float(id & 255) / 255.0, float(id >> 8) / 255.0, 0.0, 1.0);
}`;

// ---------------------------------------------------------------- paint: sparkles
export const sparkVS = common + /* glsl */ `
layout(location=0) in vec4 aA;   // x, y, size, kind (0 star, 1 firefly, 2 bloom core)
layout(location=1) in vec4 aB;   // r, g, b, seed
uniform mat3 uView; uniform float uTime;
out vec2 vQ; flat out vec4 vB; flat out float vKind; flat out float vTw;
float h(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vQ = c; vB = aB; vKind = aA.w;
  float sd = aB.w;
  float f = 0.8 + h(sd) * 2.2, ph = h(sd + 3.1) * 6.2831;
  vTw = aA.w > 1.5 ? 1.0 : 0.55 + 0.45 * sin(uTime * f + ph) * (0.6 + 0.4 * sin(uTime * f * 0.37 + ph * 2.0));
  float drift = aA.w > 0.5 && aA.w < 1.5 ? 1.0 : 0.0;   // fireflies wander a little
  vec2 off = drift * vec2(sin(uTime * 0.6 + ph), cos(uTime * 0.47 + ph * 1.3)) * 6.0;
  vec2 wp = aA.xy + off + c * aA.z;
  gl_Position = vec4((uView * vec3(wp, 1.0)).xy, 0.0, 1.0);
}`;

export const sparkFS = common + /* glsl */ `
in vec2 vQ; flat in vec4 vB; flat in float vKind; flat in float vTw;
layout(location=0) out vec4 oColor; layout(location=1) out vec4 oEmit; layout(location=2) out vec4 oDof;
void main() {
  oDof = vec4(0.0);
  vec2 q = vQ; float r = length(q);
  float v;
  if (vKind < 0.5) {      // four-point star: concave astroid body + faint long arms + halo
    vec2 a = abs(q) * 2.4;
    float ast = sqrt(a.x) + sqrt(a.y);
    float body = 1.0 - smoothstep(0.52, 0.64, ast);
    float arms = exp(-abs(q.x) * 60.0) * exp(-abs(q.y) * 3.0) + exp(-abs(q.y) * 60.0) * exp(-abs(q.x) * 3.0);
    v = body + arms * 0.35 + exp(-r * r * 22.0) * 0.35;
  } else if (vKind < 1.5) {  // firefly: dot + small halo
    v = (1.0 - smoothstep(0.10, 0.2, r)) + exp(-r * r * 14.0) * 0.45;
  } else {                    // bloom core for a point light (emission only)
    v = exp(-r * r * 6.0);
  }
  v *= vTw * smoothstep(1.0, 0.85, r);
  vec3 c = vB.rgb * v;
  oColor = vKind > 1.5 ? vec4(0.0) : vec4(c, 0.0);   // additive (blend ONE,ONE)
  oEmit = vec4(c * (vKind > 1.5 ? 1.0 : 0.7), 0.0);
}`;

// ---------------------------------------------------------------- light pass (bloom)
export const fsQuadVS = common + /* glsl */ `
out vec2 vUV;
void main() { vec2 c = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUV = c; gl_Position = vec4(c * 2.0 - 1.0, 0.0, 1.0); }`;

export const downFS = common + /* glsl */ `
in vec2 vUV; uniform sampler2D uSrc; uniform vec2 uTexel; out vec4 o;
void main() {
  vec4 s = texture(uSrc, vUV + uTexel * vec2(-1, -1)) + texture(uSrc, vUV + uTexel * vec2(1, -1))
         + texture(uSrc, vUV + uTexel * vec2(-1, 1)) + texture(uSrc, vUV + uTexel * vec2(1, 1));
  o = s * 0.25;
}`;

export const blurFS = common + /* glsl */ `
in vec2 vUV; uniform sampler2D uSrc; uniform vec2 uDir; out vec4 o;
void main() {
  const float w[5] = float[](0.2270270, 0.1945946, 0.1216216, 0.0540540, 0.0162162);
  vec4 s = texture(uSrc, vUV) * w[0];
  for (int i = 1; i < 5; i++) { s += texture(uSrc, vUV + uDir * float(i) * 1.4) * w[i] + texture(uSrc, vUV - uDir * float(i) * 1.4) * w[i]; }
  o = s;
}`;

// one texture onto the target as it is (a shutter's sub-frame into the sum, the sum onto the screen)
export const copyFS = common + /* glsl */ `
in vec2 vUV; uniform sampler2D uSrc; out vec4 o;
void main() { o = vec4(texture(uSrc, vUV).rgb, 1.0); }`;

// ---------------------------------------------------------------- composite
export const compVS = common + /* glsl */ `
uniform vec4 uRectUV;    // x0,y0,x1,y1 in paint-target uv
uniform mat3 uScreenToPic;
out vec2 vUV; out vec2 vPic;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vUV = mix(uRectUV.xy, uRectUV.zw, c);
  vPic = (uScreenToPic * vec3(c, 1.0)).xy;
  gl_Position = vec4(c * 2.0 - 1.0, 0.0, 1.0);
}`;

export const compFS = common + /* glsl */ `
in vec2 vUV; in vec2 vPic;
uniform sampler2D uColor, uBloomA, uBloomB, uNoise, uTooth, uDof;
uniform float uDofMax;   // device px of the widest blur in this view (0: all in focus)
uniform vec2 uTexel;
uniform vec4 uRectUVc;
uniform float uZoom, uBloom, uPaper, uVignette;
uniform vec3 uBloomTint;
out vec4 o;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec3 c = texture(uColor, vUV).rgb;
  // ---- focus: a gather over a disc (golden-angle spiral). A sample counts where its own blur reaches
  // this pixel; one farther than this pixel reaches only as far as this pixel's blur, so a sharp
  // thing in front never takes the blurred background over its edge, and a blurred near thing spills.
  if (uDofMax > 0.0) {
    vec2 d0 = texture(uDof, vUV).rg; float r0 = d0.r * 16.0;
    vec3 acc = c; float ws = 1.0;
    for (int i = 0; i < 32; i++) {
      float rr = sqrt((float(i) + 0.5) / 32.0) * uDofMax, an = float(i) * 2.39996;
      vec2 uv = vUV + vec2(cos(an), sin(an)) * rr * uTexel;
      vec2 ds = texture(uDof, uv).rg; float rs = ds.r * 16.0;
      float reach = ds.g > d0.g + 0.004 ? min(rs, r0) : rs;
      float w = clamp(reach - rr + 1.0, 0.0, 1.0);
      acc += texture(uColor, uv).rgb * w; ws += w;
    }
    c = acc / ws;
  }
  // bloom = a little glow in the air around a source. Screen, not add, and kept small:
  // a strong wide bloom washes over the opaque paint in front of the lamp (a pasted halo).
  vec3 b = (texture(uBloomA, vUV).rgb * 0.55 + texture(uBloomB, vUV).rgb * 0.45) * uBloom * uBloomTint;
  c = c + b * (1.0 - clamp(c, 0.0, 1.0)) * 1.2 + b * 0.15;
  // value focus: a painter darkens toward the frame edges, more at the top
  vec2 vq = (vUV - mix(uRectUVc.xy, uRectUVc.zw, 0.5)) / max(uRectUVc.zw - uRectUVc.xy, 1e-4);
  float vg = smoothstep(0.25, 0.85, length(vq * vec2(1.0, 1.25)) + max(vq.y, 0.0) * 0.35);
  c *= 1.0 - vg * uVignette;
  // gentle shoulder so light never clips to flat white
  vec3 k = max(c - 0.82, 0.0); c = min(c, 0.82) + (1.0 - exp(-k * 5.0)) * 0.18;
  // ---- 9. paper: one grain tied to the picture; finer octaves arrive as you zoom in
  // the tooth of laid fibres (ranked): peaks catch light, valleys hold paint; the sheet's
  // cockle is a broad, faint unevenness. A finer copy of the tooth fades in as you zoom in.
  vec4 pA = texture(uTooth, vPic * (1.0 / 512.0) / 1.3);
  vec4 pB = texture(uTooth, vPic * (1.0 / 512.0) / 0.33 + 0.37);
  float fine = smoothstep(1.5, 4.0, uZoom);
  float g0 = texture(uNoise, vPic * (64.0 / 512.0) / 24.0).b;
  float lum = dot(c, vec3(0.3, 0.55, 0.15));
  float grain = (g0 - 0.5) * 0.02 + (pA.b - 0.5) * 0.022
    + ((pA.r - 0.5) * 0.05 - (pA.g - 0.5) * 0.015) * (1.0 - fine * 0.6)
    + (pB.r - 0.5) * 0.04 * fine;
  grain *= 0.6 + 0.6 * smoothstep(0.05, 0.5, lum);    // dark paint hides the tooth a little
  c *= 1.0 + grain * uPaper;
  c += (hash12(gl_FragCoord.xy) + hash12(gl_FragCoord.xy + 17.3) - 1.0) / 255.0;   // TPDF dither
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
