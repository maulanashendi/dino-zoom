// Warga: an ordinary person of the village drawn from a seed, for crowds and passers-by (owner,
// 2026-12-18: many faces, bodies and clothes without writing each one). One seed gives one person, the
// same every time, as both a close-up (kit/upper.js options) and a side-view persona (kit/human.js), so
// the same neighbour can pass far behind and later turn to the camera.
//   const w = K.warga(seed, { peran: 'bapak' | 'ibu' | 'pemuda' | 'pemudi' | 'anak' | 'kakek' | 'nenek' })
//   K.upper(pic, x, y, H, w.close); K.human(pic, x, y, h, { persona: w.persona, flat: true })
// Peran sets what is likely (age, hair, a peci, a veil, the cut of the clothes); the seed picks the rest:
// skin, face width, nose, eyes, build, the shirt's kind, colour and motif.
import { rng } from '../engine/hash.js';

export const SKIN = ['#e0b08a', '#d09a70', '#c08458', '#b07850', '#9a6844', '#86583a'];
const CLOTH = ['#c84a3a', '#d8a040', '#4a6aa0', '#3e7a6a', '#7a4a7a', '#e8e0cc', '#5a6a3a', '#a85a6a', '#2e3e5a', '#c8b48a'];
const SARONG = ['#3e6a6a', '#7a3448', '#34467c', '#5a3a2a', '#2a3a2a', '#6a5a3a'];
const VEIL = ['#c88a90', '#e8e0d0', '#4a6a8a', '#7a5a8a', '#3a5a4a', '#d8b878'];
const HAIR = { dark: '#2a1c26', grey: '#a8a49c', white: '#d4d2c8' };
const shade = (c) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, '0')).join('');

export const PERAN = {
  bapak: { age: [0.2, 0.5], heads: 7.8, build: [0.9, 1.3], hair: ['short', 'lank', 'bald'], peci: 0.35, tops: ['kemeja', 'koko', 'kaos'], bottom: ['sarong', 'trousers'] },
  ibu: { age: [0.15, 0.45], heads: 7.6, build: [0.95, 1.25], veil: 1, soft: 1, tops: ['daster', 'kemeja', 'kaos'], bottom: ['skirt', 'sarong'] },
  pemuda: { age: [0, 0.1], heads: 7.6, build: [0.9, 1.25], hair: ['short', 'lank'], tops: ['kaos', 'hoodie', 'kemeja'], bottom: ['trousers', 'shorts'] },
  pemudi: { age: [0, 0.1], heads: 7.6, build: [0.85, 1.05], veil: 0.6, hair: ['long'], soft: 1, tops: ['kaos', 'kemeja', 'hoodie'], bottom: ['skirt', 'trousers'] },
  anak: { age: [0, 0], heads: 5.6, tall: 0.66, build: [0.95, 1.1], eye: 1.2, hair: ['short'], soft: 1, tops: ['kaos'], bottom: ['shorts'] },
  kakek: { age: [0.7, 1], heads: 8, tall: 0.95, build: [0.85, 1], stoop: [0.3, 0.6], hair: ['bald', 'short'], peci: 0.6, beard: 0.5, grey: 1, tops: ['koko', 'kemeja'], bottom: ['sarong'] },
  nenek: { age: [0.7, 1], heads: 7.6, tall: 0.9, build: [0.85, 1.05], stoop: [0.3, 0.6], veil: 1, soft: 1, tops: ['daster', 'kemeja'], bottom: ['sarong', 'skirt'] },
};

export function warga(seed, o = {}) {
  const R = rng(seed, 'warga'), peran = o.peran ?? R.pick(Object.keys(PERAN)), D = PERAN[peran];
  const pick = (a) => a[Math.floor(R() * a.length) % a.length], range = (a) => (Array.isArray(a) ? R.range(a[0], a[1]) : a ?? 0);
  const skin = pick(SKIN), shirt = pick(CLOTH), sarong = pick(SARONG), age = range(D.age);
  const veil = R() < (D.veil ?? 0), hairKind = veil ? 'veil' : pick(D.hair ?? ['short']);
  const peci = !veil && R() < (D.peci ?? 0), beard = R() < (D.beard ?? 0);
  const hair = D.grey ? (R() < 0.5 ? HAIR.grey : HAIR.white) : HAIR.dark;
  const kind = pick(D.tops), motif = kind === 'hoodie' || kind === 'koko' ? 'polos' : pick(['polos', 'polos', 'garis', 'kotak', 'batik']);
  const v = veil ? pick(VEIL) : null;
  const P = { skin, skinShade: shade(skin), hair, hairShade: shade(hair), shirt, shirtShade: shade(shirt), ...(v ? { veil: v, veilShade: shade(v) } : {}), cap: '#2a2238' };
  const build = range(D.build), limbs = ((D.heads ?? 7.6) - 1) / 6.6;
  const face = { wide: R.range(0.9, 1.1), nose: R.range(0.8, 1.25), eye: (D.eye ?? 1) * R.range(0.9, 1.1), mouth: R.range(0.85, 1.15), age };
  const close = { P, hair: hairKind === 'bald' && peci ? 'bald' : hairKind, cap: peci ? 'peci' : undefined, beard, ...face, locks: 5 + Math.floor(R() * 6),
    sleeve: kind === 'koko' || kind === 'hoodie' || (kind === 'kemeja' && R() < 0.5) ? 1 : kind === 'daster' ? 0.5 : 0.4, top: { kind, motif }, hood: kind === 'hoodie', build: 0.85 + 0.25 * (build - 0.85), arms: limbs, len: 3.3 * limbs };
  // the side-view persona: the same person as kit/human.js reads it
  const bk = pick(D.bottom), persona = { heads: D.heads, tall: (D.tall ?? 1) * R.range(0.94, 1.06), build, stoop: range(D.stoop), soft: D.soft, age,
    nose: face.nose, eye: face.eye, hair: veil ? 'none' : hairKind === 'long' ? 'lank' : hairKind, veil: veil ? 'kerudung' : undefined, cap: peci ? 'peci' : undefined, beard: beard ? 'goatee' : undefined,
    top: { sleeve: close.sleeve * 1.9, hem: kind === 'daster' ? 1.3 : 0.4, loose: 0.05 }, bottom: { kind: bk, hem: bk === 'shorts' ? 0.6 : 0.9 },
    paint: { skin, hair, shirt, shirtShade: P.shirtShade, sarong, sarongShade: shade(sarong), ...(v ? { veil: v, veilShade: P.veilShade } : {}) } };
  return { seed, peran, close, persona, scale: D.tall ?? 1 };
}
