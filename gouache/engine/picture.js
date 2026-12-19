// A Picture holds shapes (built once), bones (animated), point lights and sparkles.

import { buildShapeMesh, buildStrokes } from './geom.js';
import { family, hex } from './color.js';
import { hash01, rng } from './hash.js';
import { SHAPE_TEXELS } from './shaders.js';

export class Bone {
  constructor(pic, i, o) { this.pic = pic; this.index = i; this.parent = o.parent || null; this.set(o); }
  set(o = {}) {
    this.x = o.x ?? this.x ?? 0; this.y = o.y ?? this.y ?? 0;
    this.rot = o.rot ?? this.rot ?? 0;
    this.sx = o.sx ?? o.s ?? this.sx ?? 1; this.sy = o.sy ?? o.s ?? this.sy ?? 1;
    this.pic.bonesDirty = true; return this;
  }
  // [a,b,c,d,tx,ty]: world = [a c; b d] * p + t
  matrix() {
    const c = Math.cos(this.rot), s = Math.sin(this.rot);
    let m = [c * this.sx, s * this.sx, -s * this.sy, c * this.sy, this.x, this.y];
    if (this.parent) {
      const p = this.parent.matrix();
      m = [p[0] * m[0] + p[2] * m[1], p[1] * m[0] + p[3] * m[1], p[0] * m[2] + p[2] * m[3], p[1] * m[2] + p[3] * m[3],
        p[0] * m[4] + p[2] * m[5] + p[4], p[1] * m[4] + p[3] * m[5] + p[5]];
    }
    return m;
  }
}

const MODES = { none: 0, cut: 1, soft: 2 };

export class Picture {
  constructor(o = {}) {
    this.seed = o.seed ?? 1;
    this.bg = hex(o.bg ?? '#e9e2cf');
    this.haze = hex(o.haze ?? '#9fb7c0');
    this.hazeAmt = o.hazeAmt ?? 0.75;
    const k = o.key ?? [-0.6, -0.8], kl = Math.hypot(k[0], k[1]);
    this.key = [k[0] / kl, k[1] / kl];           // direction TOWARD the key light
    this.bloom = o.bloom ?? 1.0;
    this.bloomTint = hex(o.bloomTint ?? '#ffffff');
    this.paper = o.paper ?? 1.0;
    this.lightWarm = o.lightWarm ?? 0.08;
    // boil: edges re-drawn on twos (12 fps, 3 variants), as hand-drawn animation trembles. 0 = still, 1 = on
    this.boil = o.boil ?? 0; this.boilFps = o.boilFps ?? 12;
    // sky fill: soft light from above on everything ({ color, amount }), lifts the unlit sides
    this.fill = o.fill ? [...hex(o.fill.color ?? o.fill), o.fill.amount ?? 0.2] : [0, 0, 0, 0];
    // dusk: the night's glaze on every paint ([r, g, b, amount], may change per frame: kit/cahaya.js waktu)
    this.dusk = o.dusk ? [...hex(o.dusk.color ?? '#4a5a8c'), o.dusk.amount ?? 0.5] : [0, 0, 0, 0];
    this.scatter = o.scatter ?? 0.0;      // how much lamp light the haze catches
    this.airGlow = o.airGlow ?? 0.0;      // lit air in front of everything
    this.shadows = o.shadows ?? true;
    this.vignette = o.vignette ?? 0.0;
    this.shadowSamples = o.shadowSamples ?? 12;   // 2D shadow quality vs cost (phones: 8)
    this.shapes = []; this.bones = []; this.lights = []; this.sparkles = [];
    this.planes = []; this._plane = null; this.lens = { vp: [0, 0], d0: 1, eye: 0 }; this.cam3 = [0, 0, 0, 0];
    this.root = this.bone();
    this.dirty = true; this.bonesDirty = true;
  }

  bone(o = {}) { const b = new Bone(this, this.bones.length, !o.parent && this._plane ? { ...o, parent: this._plane.b } : o); this.bones.push(b); return b; }

  // Depth (kit/stage.js sets it up). stage(): the lens the picture is composed for: vp = the vanishing
  // point on the horizon, d0 = the subject's distance, eye = px the ground at distance 1 lies under the
  // horizon. plane(d): everything added after it stands upright at distance d (Infinity = the sky) and
  // takes that much air; at / s place a ready-made set. A shape with `floor: true` lies on the ground
  // instead: the vertex shader reads each point's distance from its y and projects it, so the ground
  // is in true perspective under any camera.
  stage(o) { this.lens = { vp: o.vp, d0: o.d0 ?? 1, eye: o.eye ?? 0 }; }
  airOf(d) { return Number.isFinite(d) ? Math.max(0, Math.min(0.55, 0.22 * Math.log2(d / this.lens.d0))) : 0; }
  plane(d = this.lens.d0, at = [0, 0], s = 1) {
    this._plane = null;
    const p = { b: this.bone({ x: at[0], y: at[1], s }), d, at, s, air: this.airOf(d) };
    this.planes.push(p); this._plane = p; return p;
  }
  // Per frame: where the camera stands, relative to the framing the picture was composed for.
  // x, y = sideways and down (px as measured at the subject), z = forward (in distance units).
  // Every plane is scaled about the vanishing point by d / (d - z) and slid by its own share of x, y;
  // lights stand on the plane they were added in (unless a figure carries them: moveLight).
  camera(c = {}) {
    const { vp, d0 } = this.lens, x = c.x ?? 0, y = c.y ?? 0, z = c.z ?? 0;
    this.cam3 = [x, y, z, 0];
    const tf = (d) => { const far = !Number.isFinite(d), m = far ? 1 : d / Math.max(0.06, d - z), k = far ? 0 : d0 / d; return [m, vp[0] * (1 - m) - m * x * k, vp[1] * (1 - m) - m * y * k]; };
    // a plane the camera has walked past is behind it: gone (clamped, it swelled to cover the frame
    // with its magnified grain, the snow in scene 1's crown)
    for (const p of this.planes) { const [m, ox, oy] = tf(p.d); p.b.set({ x: ox + m * p.at[0], y: oy + m * p.at[1], s: Number.isFinite(p.d) && p.d - z < 0.07 ? 0 : p.s * m }); }
    for (const L of this.lights) {
      if (!L.plane || L.carried) continue;
      L.home ??= [L.x, L.y, L.range, L.floor];
      const [m, ox, oy] = tf(L.plane.d);
      L.x = ox + m * L.home[0]; L.y = oy + m * L.home[1]; L.range = L.home[2] * m; L.floor = L.home[3] ? oy + m * L.home[3] : 0;
      if (L.spark != null) { const sp = this.sparkles[L.spark]; sp.plane = null; sp[0] = L.x; sp[1] = L.y; this.sparksDirty = true; }
    }
    for (const sp of this.sparkles) {
      if (!sp.plane) continue;
      sp.home ??= [sp[0], sp[1], sp[2]];
      const [m, ox, oy] = tf(sp.plane.d);
      sp[0] = ox + m * sp.home[0]; sp[1] = oy + m * sp.home[1]; sp[2] = sp.home[2] * Math.min(m, 3); this.sparksDirty = true;
    }
  }

  // Add a painted shape. Points are in the bone's local space.
  shape(o) {
    const id = this.shapes.length;
    const seed = o.seed ?? Math.floor(hash01(this.seed, id, 77) * 1e6);
    // ramp: 2-6 paints, light to dark; the form is painted in these and nothing between (see shaders 2./3.)
    const ramp = (o.ramp ?? []).slice(0, 6);
    const fam = family(o.color ?? ramp[Math.floor(ramp.length / 2)] ?? '#7aa0b0', o.family);
    const edge = o.edge ?? {};
    const mesh = buildShapeMesh(o.points, {
      step: o.step, wobble: o.wobble ?? edge.wobble, seed, angle: o.frameAngle,
      // the band must hold the ragged wander (2.2 + 0.9) x rough and the dry break's reach 2.6 x rough, or
      // the whole fill reads as edge and breaks into holes on the tooth (scene 1's crown was all snow)
      inner: edge.inner ?? Math.max(10, (edge.rough ?? 1.2) * 6), outer: Math.max(3, (edge.rough ?? 1.2) * 2.2 + 1.5 + (edge.soft ?? 0) * 2),
    });
    const sh = o.shade === undefined ? { mode: 'cut' } : o.shade || { mode: 'none' };
    const li = o.light;
    const tx = o.texture === undefined ? {} : o.texture;
    const f = mesh.frame;
    const p = new Float32Array(SHAPE_TEXELS * 4);
    const set = (t, a) => p.set(a, t * 4);
    set(0, [...(o.base ? hex(o.base) : fam.base), Math.max(o.depth ?? 0, o.floor ? 0 : this._plane?.air ?? 0)]);
    set(1, [...(sh.color ? hex(sh.color) : fam.shade), MODES[sh.mode ?? 'cut']]);
    set(2, [...(li?.color ? hex(li.color) : fam.light), li ? (li.amount ?? 0.85) : 0]);
    const line = o.line;
    set(3, [...(line?.color ? hex(line.color) : fam.line), line ? (line.width ?? 1.6) : 0]);
    set(4, [f.cx, f.cy, f.hx, f.hy]);
    const streakAngle = tx ? (tx.angle ?? f.angle) : 0;
    set(5, [f.angle, streakAngle, tx ? (tx.amount ?? 1) : 0, tx ? (tx.speckle ?? 1) : 0]);
    set(6, [sh.at ?? 0.15, sh.soft ?? 0.55, o.round ?? 0.8, o.emissive ?? 0]);
    set(7, [edge.rough ?? 1.2, edge.pool ?? 0.35, hash01(seed, 1) * 512, hash01(seed, 2) * 512]);
    const spot = o.spot;
    set(8, spot ? [spot.x, spot.y, spot.r, spot.amount ?? 0.6] : [0, 0, 1, 0]);
    set(9, [...(spot?.color ? hex(spot.color) : [1, 0.5, 0.45]), edge.soft ?? 0]);
    set(10, [o.ground ?? o.floor ? 1 : 0, o.receive ?? 1, 0, 0]);
    // colour drift: a second paint the brush picks up in places (blue -> teal -> green)
    const dr = o.drift === undefined ? null : o.drift;
    set(11, dr ? [...hex(dr.color ?? dr), dr.amount ?? 0.35] : [...fam.base, 0]);

    const bones = o.bones ?? [o.bone ?? (o.floor ? this.root : this._plane?.b ?? this.root)];
    const b0 = bones[0].index, b1 = (bones[1] ?? bones[0]).index;
    const nv = mesh.d.length;
    const bw = new Float32Array(nv * 3);
    // o.skin(x, y) -> [boneA, boneB, weight of B]: every vertex picks its own pair (a limb that
    // bends at several joints in one shape); else one pair for the shape, blended by o.weight
    const skin = o.skin ? (x, y) => { const [a, b, w] = o.skin(x, y); return [a.index, b.index, w]; }
      : (x, y) => [b0, b1, o.weight && bones[1] ? o.weight(x, y) : 0];
    for (let i = 0; i < nv; i++) bw.set(skin(mesh.pos[i * 2], mesh.pos[i * 2 + 1]), i * 3);
    // far layers get no strokes: their per-stroke variation is ~0 after haze, so they would
    // only cost fragments (overdraw) for nothing. Pass strokes:{} to force them.
    const far = (o.depth ?? 0) >= 0.6 && !o.strokes;
    const st = o.strokes === false || !tx || far || o.portal ? [] :
      buildStrokes(mesh.poly, f, { angle: tx.angle, ...(o.strokes || {}) }, rng(seed, 4242));

    p[12 * 4] = o.cast ? 1 : 0;                               // casts 2D shadows
    ramp.forEach((c, i) => set(13 + i, [...hex(c), 0]));
    p[12 * 4 + 1] = ramp.length;
    p[12 * 4 + 2] = o.rampVariety ?? 0.8;                     // how far a stroke may step off its place in the ramp
    p[13 * 4 + 3] = (o.strokes && o.strokes.dry) || 0;        // dry brush
    if (o.grade) { set(19, [...hex(o.grade.color), o.grade.amount ?? 1]); p[14 * 4 + 3] = o.grade.from; p[15 * 4 + 3] = o.grade.to; }   // a second paint further down (local y)
    if (o.reflect) set(20, [...hex(o.reflect.color), o.reflect.amount ?? 0.6]);   // the ground's colour in the shade side
    p[16 * 4 + 3] = o.floor ? 1 : 0;
    { const d = o.dist ?? this._plane?.d ?? this.lens.d0; p[21 * 4] = Number.isFinite(d) ? d : 1e4; }   // distance from the lens (focus); a floor's is read per vertex
    if (o.portal) { p[17 * 4 + 3] = 1; p[18 * 4 + 3] = Math.min(o.portal.rim ?? 6, 0.85 * (mesh.band ?? 1e9)); }   // the lip must fit in the edge band (a sharp tip narrows it)   // an aperture: the view's inner picture shows through it (rim: px of own paint)                          // lies on the ground: projected per vertex
    p[12 * 4 + 3] = o.wash ?? 0;                              // thin wet paint: paper through it, granulation, backruns, a dried edge
    p[10 * 4 + 2] = st.length ? 1 : 0;
    p[10 * 4 + 3] = (o.strokes && o.strokes.contrast) ?? 1;   // how much strokes differ from each other
    this.shapes.push({ id, mesh, params: p, bw, skin, strokes: st });
    this.dirty = true;
    return id;
  }

  light(o) {
    this.lights.push({
      x: o.x, y: o.y, z: o.z ?? 60, color: hex(o.color ?? '#ffc46b'), intensity: o.intensity ?? 1,
      range: o.range ?? 400, rim: o.rim ?? 1.0, floor: o.floor ?? 0, plane: this._plane,
    });
    if (o.bloom) this.lights[this.lights.length - 1].spark = this.sparkle({ x: o.x, y: o.y, size: o.bloom, kind: 'core', color: o.color ?? '#ffc46b' });
    return this.lights.length - 1;
  }

  // animate a light (and its bloom core): position, and intensity as a factor of the built one
  moveLight(i, x, y, k = 1) {
    const L = this.lights[i];
    L.base ??= L.intensity; L.carried = true; L.x = x; L.y = y; L.intensity = L.base * k;
    if (L.spark != null) this.moveSparkle(L.spark, x, y, k);
  }

  // sparkles are static unless moved: this re-uploads only their small instance buffer
  moveSparkle(i, x, y, k = 1) {
    const s = this.sparkles[i];
    s.base ??= s.slice(4, 7);
    s[0] = x; s[1] = y; s[4] = s.base[0] * k; s[5] = s.base[1] * k; s[6] = s.base[2] * k;
    this.sparksDirty = true;
  }

  sparkle(o) {
    const kinds = { star: 0, firefly: 1, core: 2 };
    this.sparkles.push([o.x, o.y, o.size ?? 10, kinds[o.kind ?? 'star'], ...hex(o.color ?? '#fff3b0').map((v) => v * (o.intensity ?? 1)),
      hash01(this.seed, this.sparkles.length, 991) * 1000]);
    this.sparkles[this.sparkles.length - 1].plane = this._plane;   // a firefly stands at its plane's distance (camera())
    this.dirty = true;
    return this.sparkles.length - 1;
  }

  // flatten for the GPU. Per vertex (17 floats):
  //   local.xy, d, n.xy, bone0, bone1, w1, shapeId | st: u, v, kind, seed | ct: cx, cy, len, wid
  // kind 0 = shape fill (st.u = local half-thickness), 1 = brush stroke, 2 = accent, 3 = blade. Strokes follow their shape's
  // triangles in the same buffer, so painter order holds inside one draw call.
  pack() {
    const F = 17;
    let nv = 0, ni = 0;
    for (const s of this.shapes) { nv += s.mesh.d.length + s.strokes.length * 4; ni += s.mesh.tris.length + s.strokes.length * 6; }
    const vb = new Float32Array(nv * F), ib = new Uint32Array(ni);
    let v = 0, i = 0;
    for (const s of this.shapes) {
      const m = s.mesh, base = v, n = m.d.length;
      for (let k = 0; k < n; k++) {
        const o = (v + k) * F;
        vb[o] = m.pos[k * 2]; vb[o + 1] = m.pos[k * 2 + 1]; vb[o + 2] = m.d[k];
        vb[o + 3] = m.nrm[k * 2]; vb[o + 4] = m.nrm[k * 2 + 1];
        vb[o + 5] = s.bw[k * 3]; vb[o + 6] = s.bw[k * 3 + 1]; vb[o + 7] = s.bw[k * 3 + 2]; vb[o + 8] = s.id;
        vb[o + 9] = m.thk[k];   // fills: local half-thickness in the (unused) stroke-u slot
      }
      for (const t of m.tris) ib[i++] = base + t;
      v += n;
      for (const st of s.strokes) {
        const dx = Math.cos(st.angle), dy = Math.sin(st.angle), hl = st.len / 2, hw = st.wid / 2;
        const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
        corners.forEach(([a, b], k) => {
          const x = st.x + dx * hl * a - dy * hw * b, y = st.y + dy * hl * a + dx * hw * b;
          const o = (v + k) * F;
          vb[o] = x; vb[o + 1] = y; vb[o + 2] = -100;
          const sk = s.skin(x, y); vb[o + 5] = sk[0]; vb[o + 6] = sk[1]; vb[o + 7] = sk[2]; vb[o + 8] = s.id;
          vb[o + 9] = (a + 1) / 2; vb[o + 10] = b; vb[o + 11] = st.kind; vb[o + 12] = st.seed;
          vb[o + 13] = st.x; vb[o + 14] = st.y; vb[o + 15] = st.len; vb[o + 16] = st.wid;
        });
        ib[i++] = v; ib[i++] = v + 1; ib[i++] = v + 2; ib[i++] = v + 2; ib[i++] = v + 1; ib[i++] = v + 3;
        v += 4;
      }
    }
    const sp = new Float32Array(this.shapes.length * SHAPE_TEXELS * 4);
    this.shapes.forEach((s, k) => sp.set(s.params, k * SHAPE_TEXELS * 4));
    const spark = new Float32Array(this.sparkles.flat());
    let nStrokes = 0; for (const s of this.shapes) nStrokes += s.strokes.length;
    return { vb, ib, sp, spark, triangles: ni / 3, strokes: nStrokes };
  }

  packBones() {
    const n = this.bones.length, w = Math.min(n, 1024) * 2, h = Math.ceil(n / 1024);
    const data = new Float32Array(2048 * h * 4);
    this.bones.forEach((b, i) => {
      const m = b.matrix(), x = (i % 1024) * 2, y = Math.floor(i / 1024), o = (y * 2048 + x) * 4;
      data.set([m[0], m[1], m[2], m[3], m[4], m[5], 0, 0], o);
    });
    return { data, w: 2048, h, used: w };
  }
}
