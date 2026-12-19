// WebGL2 renderer: paint pass -> light pass (bloom) -> composite (haze is per shape, paper + dither here).

import * as S from './shaders.js';
import { bakeNoise, NOISE_SIZE } from './noise.js';
import { makePaper, PAPER_SIZE } from './paper.js';

function compile(gl, vs, fs) {
  const mk = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      const lines = src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n');
      throw new Error(log + '\n' + lines);
    }
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

export class Renderer {
  constructor(canvas, o = {}) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: !!o.preserve });
    if (!gl) throw new Error('WebGL2 not available');
    this.gl = gl;
    this.floatOK = !!gl.getExtension('EXT_color_buffer_float');
    this.dpr = o.dpr ?? 1;
    this.pageBg = o.pageBg ?? [0.1, 0.1, 0.1];
    this.progPaint = compile(gl, S.paintVS, S.paintFS);
    this.progSpark = compile(gl, S.sparkVS, S.sparkFS);
    this.progDown = compile(gl, S.fsQuadVS, S.downFS);
    this.progBlur = compile(gl, S.fsQuadVS, S.blurFS);
    this.progComp = compile(gl, S.compVS, S.compFS);
    this.progMask = compile(gl, S.paintVS, S.maskFS);
    this.progCopy = compile(gl, S.fsQuadVS, S.copyFS);
    this.emptyVAO = gl.createVertexArray();
    // the one noise texture, baked from a seed
    this.noise = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, bakeNoise(o.seed ?? 1));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    // the paper's tooth (laid fibres, ranked), baked from the same seed
    this.tooth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tooth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PAPER_SIZE, PAPER_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, makePaper(o.seed ?? 1));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    this.stats = { drawCalls: 0, triangles: 0 };
    this.size = [0, 0];
  }

  _tex(w, h, filter = true) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    const f16 = this.floatOK;
    gl.texImage2D(gl.TEXTURE_2D, 0, f16 ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, f16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    const fl = filter ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  _fbo(...texs) {
    const gl = this.gl, f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return f;
  }

  resize(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (this.size[0] === w && this.size[1] === h) return;
    this.size = [w, h]; this.canvas.width = w; this.canvas.height = h;
    const gl = this.gl;
    const q = (k) => [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))];
    this.tColor = this._tex(w, h); this.tEmit = this._tex(w, h); this.tDof = this._tex(w, h);   // tDof: blur and distance (focus)
    { // caster mask: ids in RG8, half resolution, nearest
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Math.ceil(w / 2), Math.ceil(h / 2), 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      this.tOcc = t; this.fOcc = this._fbo(t);
    }
    this.fPaint = this._fbo(this.tColor, this.tEmit, this.tDof);
    this.tPortal = this._tex(w, h); this.tPortalE = this._tex(w, h);   // the picture behind an aperture (colour, emissive)
    this.fPortal = this._fbo(this.tPortal); this.fPortalE = this._fbo(this.tPortalE);
    this.levels = [2, 4, 8, 16].map((k) => { const [lw, lh] = q(k); const t = this._tex(lw, lh); return { w: lw, h: lh, t, f: this._fbo(t) }; });
    this.tFrame = this._tex(w, h); this.fFrame = this._fbo(this.tFrame);   // one sub-frame of a shutter, and their sum
    this.tAcc = this._tex(w, h); this.fAcc = this._fbo(this.tAcc);
    this.blurTmp = [4, 16].map((k) => { const [lw, lh] = q(k); const t = this._tex(lw, lh); return { w: lw, h: lh, t, f: this._fbo(t) }; });
  }

  _upload(pic) {
    const gl = this.gl;
    if (!pic._gpu) pic._gpu = {};
    const g = pic._gpu;
    if (pic.dirty) {
      const pk = pic.pack();
      g.triangles = pk.triangles; g.strokes = pk.strokes; g.count = pk.ib.length; g.nSpark = pk.spark.length / 8;
      g.vao = g.vao || gl.createVertexArray(); gl.bindVertexArray(g.vao);
      g.vbo = g.vbo || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo); gl.bufferData(gl.ARRAY_BUFFER, pk.vb, gl.STATIC_DRAW);
      const st = 68;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, st, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, st, 8);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, st, 12);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, st, 20);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, st, 32);
      gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, st, 36);
      gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, st, 52);
      g.ibo = g.ibo || gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pk.ib, gl.STATIC_DRAW);
      g.svao = g.svao || gl.createVertexArray(); gl.bindVertexArray(g.svao);
      g.sbo = g.sbo || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.sbo); gl.bufferData(gl.ARRAY_BUFFER, pk.spark.length ? pk.spark : new Float32Array(8), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(0, 1);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(1, 1);
      gl.bindVertexArray(null);
      g.shapes = g.shapes || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, g.shapes);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, S.SHAPE_TEXELS, Math.max(1, pic.shapes.length), 0, gl.RGBA, gl.FLOAT, pk.sp.length ? pk.sp : new Float32Array(S.SHAPE_TEXELS * 4));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      pic.dirty = false; pic.bonesDirty = true; pic.sparksDirty = false;
    }
    if (pic.sparksDirty && g.nSpark) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.sbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(pic.sparkles.flat()));
      pic.sparksDirty = false;
    }
    if (pic.bonesDirty) {
      const b = pic.packBones();
      g.bones = g.bones || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, g.bones);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, b.w, b.h, 0, gl.RGBA, gl.FLOAT, b.data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      pic.bonesDirty = false;
    }
    return g;
  }

  _bindTex(unit, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); }
  _quad(prog, fbo, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); this.stats.drawCalls++; }

  // one view's paint pass into fPaint (its rect): caster mask, shapes, sparkles
  _paint(v, time) {
    const gl = this.gl, [W, H] = this.size, dpr = this.dpr;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fPaint); gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND);
    const pic = v.picture, g = this._upload(pic);
    const r = v.rect, x = Math.round(r.x * dpr), w = Math.round(r.w * dpr), h = Math.round(r.h * dpr);
    const y = H - Math.round(r.y * dpr) - h;
    v._px = { x, y, w, h };
    gl.viewport(x, y, w, h); gl.scissor(x, y, w, h);
    gl.clearBufferfv(gl.COLOR, 0, [...pic.bg, 1]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 1]); gl.clearBufferfv(gl.COLOR, 2, [0, 1, 0, 1]);
    // picture -> clip: about the camera, scaled, turned by its roll (> 0: the picture turns clockwise)
    const z = v.cam.zoom * dpr, rc = Math.cos(v.cam.roll ?? 0), rs = Math.sin(v.cam.roll ?? 0);
    const a00 = 2 * z * rc / w, a01 = -2 * z * rs / w, a10 = -2 * z * rs / h, a11 = -2 * z * rc / h;
    const view = [a00, a10, 0, a01, a11, 0, -(a00 * v.cam.x + a01 * v.cam.y), -(a10 * v.cam.x + a11 * v.cam.y), 1];
    const toScr = (px, py) => [x + (a00 * (px - v.cam.x) + a01 * (py - v.cam.y) + 1) * 0.5 * w, y + (a10 * (px - v.cam.x) + a11 * (py - v.cam.y) + 1) * 0.5 * h];
    // caster mask for this view (2D shadows)
    const casts = pic.shadows && pic.lights.length && pic.shapes.some((s) => s.params[12 * 4] > 0);
    if (casts) {
      const M = this.progMask; gl.useProgram(M.p); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fOcc);
      const hx = Math.floor(x / 2), hy = Math.floor(y / 2), hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
      gl.viewport(hx, hy, hw, hh); gl.scissor(hx, hy, hw, hh);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix3fv(M.u.uView, false, view); gl.uniform2fv(M.u.uKey, pic.key);
      if (M.u.uCam) { gl.uniform4fv(M.u.uCam, pic.cam3); gl.uniform4f(M.u.uLens, pic.lens.vp[0], pic.lens.vp[1], pic.lens.d0, pic.lens.eye); }
      this._bindTex(0, g.bones, M.u.uBones); this._bindTex(1, g.shapes, M.u.uShapes);
      gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0); this.stats.drawCalls++;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fPaint); gl.enable(gl.BLEND);
      gl.viewport(x, y, w, h); gl.scissor(x, y, w, h);
    }
    // shapes
    const P = this.progPaint; gl.useProgram(P.p);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix3fv(P.u.uView, false, view);
    gl.uniform2fv(P.u.uKey, pic.key);
    gl.uniform4fv(P.u.uCam, pic.cam3); gl.uniform4f(P.u.uLens, pic.lens.vp[0], pic.lens.vp[1], pic.lens.d0, pic.lens.eye);
    gl.uniform3fv(P.u.uHaze, pic.haze); gl.uniform1f(P.u.uHazeAmt, pic.hazeAmt);
    gl.uniform1f(P.u.uLightWarm, pic.lightWarm); gl.uniform4fv(P.u.uFill, pic.fill); gl.uniform4fv(P.u.uDusk, pic.dusk);
    gl.uniform1f(P.u.uBoil, pic.boil > 0 ? Math.floor(time * pic.boilFps) % 3 : 0);
    gl.uniform1f(P.u.uScatter, pic.scatter); gl.uniform1f(P.u.uAirGlow, pic.airGlow);
    // focus (kit/kamera.js): cam.focus = { at: distance, amount: px per stop, max: px }, px as in a 1600 px wide frame
    const fo = v.cam.focus, fk = w / 1600;
    v._dofMax = fo ? Math.min(16, (fo.max ?? 8) * fk) : 0;
    gl.uniform4f(P.u.uFocus, fo ? Math.log2(Math.max(0.06, fo.at)) : 0, fo ? (fo.amount ?? 3) * fk : 0, v._dofMax, fo ? 1 : 0);
    gl.uniform1i(P.u.uShadows, casts ? 1 : 0); gl.uniform1i(P.u.uShadowSamples, pic.shadowSamples);
    const nl = Math.min(pic.lights.length, S.MAX_LIGHTS);
    gl.uniform1i(P.u.uNumLights, nl);
    if (nl) {
      const lp = new Float32Array(S.MAX_LIGHTS * 4), lc = new Float32Array(S.MAX_LIGHTS * 4);
      pic.lights.slice(0, nl).forEach((L, i) => {
        lp.set([L.x, L.y, L.z, L.range], i * 4);
        lc.set([L.color[0] * L.intensity, L.color[1] * L.intensity, L.color[2] * L.intensity, L.rim], i * 4);
      });
      gl.uniform4fv(P.u.uLightPos, lp); gl.uniform4fv(P.u.uLightCol, lc);
      const ls = new Float32Array(S.MAX_LIGHTS * 4);
      pic.lights.slice(0, nl).forEach((L, i) => { const a = toScr(L.x, L.y), b = L.floor ? toScr(L.x, L.floor) : [0, 0]; ls.set([a[0], a[1], b[0], L.floor ? b[1] : 0], i * 4); });
      if (P.u.uLightScr) gl.uniform4fv(P.u.uLightScr, ls);
      const lf = new Float32Array(S.MAX_LIGHTS); pic.lights.slice(0, nl).forEach((L, i) => { lf[i] = L.floor; });
      if (P.u.uLightFloor) gl.uniform1fv(P.u.uLightFloor, lf);
    }
    this._bindTex(0, g.bones, P.u.uBones); this._bindTex(1, g.shapes, P.u.uShapes); this._bindTex(2, this.noise, P.u.uNoise); this._bindTex(3, this.tOcc, P.u.uOcc); this._bindTex(4, this.tooth, P.u.uTooth);
    this._bindTex(5, this.tPortal, P.u.uPortal); this._bindTex(6, this.tPortalE, P.u.uPortalE); gl.uniform1i(P.u.uHasPortal, v.inner ? 1 : 0);
    gl.bindVertexArray(g.vao);
    gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0);
    this.stats.drawCalls++; this.stats.triangles += g.triangles; this.stats.strokes += g.strokes;
    // sparkles (additive light)
    if (g.nSpark) {
      const Q = this.progSpark; gl.useProgram(Q.p);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniformMatrix3fv(Q.u.uView, false, view); gl.uniform1f(Q.u.uTime, time);
      gl.bindVertexArray(g.svao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.nSpark);
      this.stats.drawCalls++; this.stats.triangles += g.nSpark * 2;
    }
  }

  // views: [{ picture, rect:{x,y,w,h} in CSS px of the canvas, cam:{x,y,zoom}, inner?: { picture, cam } }]
  render(views, time = 0, target = null) {
    const gl = this.gl, [W, H] = this.size, dpr = this.dpr;
    this.stats.drawCalls = 0; this.stats.triangles = 0; this.stats.strokes = 0;
    gl.disable(gl.DEPTH_TEST);
    // ---- paint pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fPaint);
    gl.viewport(0, 0, W, H);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 1]); gl.clearBufferfv(gl.COLOR, 2, [0, 1, 0, 1]);
    gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND);
    for (const v of views) {
      // an aperture: the next picture is painted first into the same rect and kept; the view's
      // portal shapes (shape({ portal })) then show it through their ragged painted edge
      if (v.inner) {
        const iv = { ...v.inner, rect: v.rect };
        this._paint(iv, time);
        const px = iv._px;
        gl.disable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fPaint);
        [[gl.COLOR_ATTACHMENT0, this.fPortal], [gl.COLOR_ATTACHMENT1, this.fPortalE]].forEach(([att, f]) => {
          gl.readBuffer(att); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f);
          gl.blitFramebuffer(px.x, px.y, px.x + px.w, px.y + px.h, px.x, px.y, px.x + px.w, px.y + px.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        });
        gl.readBuffer(gl.COLOR_ATTACHMENT0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fPaint); gl.enable(gl.SCISSOR_TEST);
        this.stats.drawCalls += 2;
      }
      this._paint(v, time);
    }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    gl.bindVertexArray(this.emptyVAO);
    // ---- light pass: bloom from the emissive mask
    const D = this.progDown; gl.useProgram(D.p);
    let src = this.tEmit, sw = W, sh = H;
    for (const L of this.levels) {
      this._bindTex(0, src, D.u.uSrc); gl.uniform2f(D.u.uTexel, 0.5 / sw, 0.5 / sh);
      this._quad(D, L.f, L.w, L.h); src = L.t; sw = L.w; sh = L.h;
    }
    const B = this.progBlur; gl.useProgram(B.p);
    [[this.levels[1], this.blurTmp[0]], [this.levels[3], this.blurTmp[1]]].forEach(([L, T]) => {
      this._bindTex(0, L.t, B.u.uSrc); gl.uniform2f(B.u.uDir, 1 / L.w, 0); this._quad(B, T.f, T.w, T.h);
      this._bindTex(0, T.t, B.u.uSrc); gl.uniform2f(B.u.uDir, 0, 1 / L.h); this._quad(B, L.f, L.w, L.h);
    });
    // ---- composite to screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, W, H); gl.clearColor(...this.pageBg, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const C = this.progComp; gl.useProgram(C.p);
    this._bindTex(0, this.tColor, C.u.uColor); this._bindTex(1, this.levels[1].t, C.u.uBloomA);
    this._bindTex(2, this.levels[3].t, C.u.uBloomB); this._bindTex(3, this.noise, C.u.uNoise); this._bindTex(4, this.tooth, C.u.uTooth);
    this._bindTex(5, this.tDof, C.u.uDof); gl.uniform2f(C.u.uTexel, 1 / W, 1 / H);
    for (const v of views) {
      const { x, y, w, h } = v._px, pic = v.picture, z = v.cam.zoom * dpr;
      gl.viewport(x, y, w, h);
      gl.uniform4f(C.u.uRectUV, x / W, y / H, (x + w) / W, (y + h) / H);
      if (C.u.uRectUVc) gl.uniform4f(C.u.uRectUVc, x / W, y / H, (x + w) / W, (y + h) / H);
      gl.uniform1f(C.u.uVignette, pic.vignette); gl.uniform1f(C.u.uDofMax, v._dofMax ?? 0);
      const rc = Math.cos(v.cam.roll ?? 0), rs = Math.sin(v.cam.roll ?? 0);   // the inverse of the paint pass's view (roll too)
      gl.uniformMatrix3fv(C.u.uScreenToPic, false, [rc * w / z, -rs * w / z, 0, -rs * h / z, -rc * h / z, 0,
        v.cam.x + (-rc * w + rs * h) / z / 2, v.cam.y + (rs * w + rc * h) / z / 2, 1]);
      gl.uniform1f(C.u.uZoom, v.cam.zoom); gl.uniform1f(C.u.uBloom, pic.bloom); gl.uniform1f(C.u.uPaper, pic.paper);
      gl.uniform3fv(C.u.uBloomTint, pic.bloomTint);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.stats.drawCalls++;
    }
  }

  // Motion blur: a shutter open over part of the frame. at(k) sets the scene to time k of the shutter
  // (k 0..1) and returns its views; the frame is the mean of n sub-frames. n follows how far the
  // picture moves on screen between the shutter's ends (one sub-frame per `px` of travel, at most
  // `max`); a still frame costs one render. A move too far for one frame (a cut) is not smeared.
  // o.n forces the count. Returns n.
  shutter(at, time = 0, o = {}) {
    const snap = (vs) => vs.map((v) => this._pose(v));
    let n = o.n;
    if (n == null) {
      const a = snap(at(0)), b = snap(at(1)), [W, H] = this.size;
      const px = Math.max(0, ...a.map((p, i) => (b[i] ? this._travel(p, b[i]) : 0)));
      const cut = a.length !== b.length || a.some((p, i) => p.pic !== b[i].pic || p.innerPic !== b[i].innerPic);   // another picture inside the shutter: a cut
      n = cut || px > 0.3 * Math.max(W, H) ? 1 : Math.max(1, Math.min(o.max ?? 12, Math.ceil(px / (o.px ?? 2.5))));
    }
    if (n <= 1) { this.render(at(0.5), time); this.stats.shutter = 1; return 1; }
    const gl = this.gl, [W, H] = this.size;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fAcc); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    let draws = 0;
    for (let i = 0; i < n; i++) {
      this.render(at((i + 0.5) / n), time, this.fFrame); draws += this.stats.drawCalls;
      const C = this.progCopy; gl.useProgram(C.p); gl.bindVertexArray(this.emptyVAO);
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / n); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE);
      this._bindTex(0, this.tFrame, C.u.uSrc); this._quad(C, this.fAcc, W, H);
      gl.disable(gl.BLEND);
    }
    const C = this.progCopy; gl.useProgram(C.p);
    this._bindTex(0, this.tAcc, C.u.uSrc); this._quad(C, null, W, H);
    this.stats.drawCalls = draws + n + 1; this.stats.shutter = n;
    return n;
  }
  // what a view's camera is at one instant (numbers copied: the scene reuses its objects)
  _pose(v) {
    const c = v.cam, pic = v.picture, r = v.rect, dpr = this.dpr;
    const near = pic.planes.reduce((m, p) => (Number.isFinite(p.d) && p.d - pic.cam3[2] > 0.07 ? Math.min(m, p.d) : m), Infinity);
    return { pic, innerPic: v.inner?.picture, x: c.x, y: c.y, zoom: c.zoom * dpr, roll: c.roll ?? 0, cam3: [...pic.cam3], near, d0: pic.lens.d0, R: Math.hypot(r.w, r.h) * dpr / 2,
      inner: v.inner ? { x: v.inner.cam.x, y: v.inner.cam.y, zoom: v.inner.cam.zoom * dpr } : null };
  }
  // device px the picture travels between two poses (the fastest part: the lens, its turn and zoom, and the nearest plane of a stage)
  _travel(a, b) {
    const z = (a.zoom + b.zoom) / 2, R = a.R;
    let px = Math.hypot(b.x - a.x, b.y - a.y) * z + Math.abs(Math.log(b.zoom / a.zoom)) * R + Math.abs(b.roll - a.roll) * R;
    if (Number.isFinite(a.near)) {
      const d = a.near, k = a.d0 / d, m = (c) => d / Math.max(0.06, d - c[2]), ma = m(a.cam3), mb = m(b.cam3);
      px += Math.abs(Math.log(mb / ma)) * R + Math.hypot(mb * b.cam3[0] - ma * a.cam3[0], mb * b.cam3[1] - ma * a.cam3[1]) * k * z;
    }
    if (a.inner && b.inner) px = Math.max(px, Math.hypot(b.inner.x - a.inner.x, b.inner.y - a.inner.y) * b.inner.zoom + Math.abs(Math.log(b.inner.zoom / a.inner.zoom)) * R);
    return px;
  }

}
