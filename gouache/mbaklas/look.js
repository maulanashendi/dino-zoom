// The look of "Yang Suka Rambut Mbak Las": a Javanese house, warm ochre rooms, cold blue night in the corridor,
// jasmine white as the only pure pale. Shared helpers for the plates (plates.js) and scenes (scenes.js).
import { Picture } from '../engine/index.js';
import { mix } from '../engine/color.js';
import * as K from '../kit/index.js';

export const W = 1600, H = 900;
export const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
export const mx = (a, b, t) => hx(mix(a, b, t));
export const rect = K.rect;

// Times of day (paints of sky, air, key, fill). Never too dark: mean luma stays above ~90 (gouache/CLAUDE.md).
export const TIME = {
  pagi:  { bg: '#9ab4c0', haze: '#b8c8c8', hazeAmt: 0.45, key: [-0.7, -0.6], fill: { color: '#d8e0e0', amount: 0.32 }, vignette: 0.25, bloom: 0.6, lightWarm: 0.14 },
  sore:  { bg: '#a08890', haze: '#c8a898', hazeAmt: 0.55, key: [-0.9, -0.3], fill: { color: '#e8b898', amount: 0.3 }, vignette: 0.32, bloom: 0.8, lightWarm: 0.2 },
  malam: { bg: '#2c3858', haze: '#4a5878', hazeAmt: 0.6, key: [0.3, -1], fill: { color: '#7088c0', amount: 0.26 }, vignette: 0.5, bloom: 1.0, lightWarm: 0.24 },
  dingin: { bg: '#243048', haze: '#3a4a68', hazeAmt: 0.62, key: [0.3, -1], fill: { color: '#6a82b8', amount: 0.22 }, vignette: 0.62, bloom: 1.0, lightWarm: 0.24 },
};
export function picture(time, o = {}) {
  const T = TIME[time];
  const pic = new Picture({ seed: o.seed ?? 31, bg: T.bg, haze: T.haze, hazeAmt: T.hazeAmt, key: T.key, bloom: T.bloom, bloomTint: o.bloomTint ?? '#ffc890', lightWarm: T.lightWarm,
    scatter: o.scatter ?? 0.3, airGlow: o.airGlow ?? 0.05, vignette: o.vignette ?? T.vignette, fill: T.fill, paper: 1, shadows: o.shadows ?? false, shadowSamples: 8, boil: 1 });
  if (time === 'dingin') pic.dusk = [0.16, 0.26, 0.5, 0.74];       // the cold of the small hours: every paint toward blue-grey, the lamps stay warm
  else if (time === 'malam') pic.dusk = [0.2, 0.3, 0.52, 0.5];
  return pic;
}

// People. Mbak Las: pemudi from a fixed seed, her paints set by us so she is the same woman in every plate.
const las = K.warga(4, { peran: 'pemudi' }), ibu0 = K.warga(12, { peran: 'ibu' }), eyang0 = K.warga(9, { peran: 'nenek' }), rebo0 = K.warga(21, { peran: 'kakek' }), rt0 = K.warga(33, { peran: 'bapak' });
const SKIN = '#c89268', SKINSH = '#6a4040';
export const PAINT = {
  las: { skin: SKIN, skinShade: SKINSH, hair: '#1a1220', hairShade: '#0a0610', shirt: '#7aa89a', shirtShade: '#3c5a58', sarong: '#4a5a8a', sarongShade: '#2a3258', veil: undefined },
  ibu: { veil: '#c8a890', veilShade: '#7a5a52', skin: '#d0a07a', skinShade: '#744a46', hair: '#241822', hairShade: '#0c0810', shirt: '#c8845a', shirtShade: '#6e3c32', sarong: '#6a4a4a', sarongShade: '#382428' },
  eyang: { skin: '#b88660', skinShade: '#664240', hair: '#d4d2c8', hairShade: '#8a8a88', shirt: '#4a7a6a', shirtShade: '#264a44', sarong: '#5a3a30', sarongShade: '#301c18', veil: '#e4e0d0', veilShade: '#908a80' },
};
// the close-up and the side-view persona of each person. `tied`: her hair up (a short bun look) vs loose.
export function lasClose(tied = false) { return { ...las.close, top: { kind: 'kemeja', motif: 'polos' }, P: { ...las.close.P, ...PAINT.las, hair: PAINT.las.hair }, hair: tied ? 'short' : 'long', locks: 9 }; }
export function lasPersona(tied = false) { return { ...las.persona, hair: tied ? 'short' : 'lank', veil: undefined, paint: { ...las.persona.paint, ...PAINT.las } }; }
export const ibuClose = () => ({ ...ibu0.close, top: { kind: 'daster', motif: 'polos' }, P: { ...ibu0.close.P, ...PAINT.ibu } });
export const ibuPersona = () => ({ ...ibu0.persona, belly: 0.3, paint: { ...ibu0.persona.paint, ...PAINT.ibu } });
export const eyangClose = () => ({ ...eyang0.close, top: { kind: 'kemeja', motif: 'polos' }, P: { ...eyang0.close.P, ...PAINT.eyang } });
export const eyangPersona = () => ({ ...eyang0.persona, paint: { ...eyang0.persona.paint, ...PAINT.eyang } });
export const rebo = { close: rebo0.close, persona: rebo0.persona };
export const rt = { close: rt0.close, persona: rt0.persona };
// Mbak Las's loose hair: shoulder length, a mass behind and a few locks (kit/cast.js longHair); tied, it is the persona's short hair
export const LAS_HAIR = { len: 1.25, width: 0.55, locks: 3, lock: 0.9, hang: 1, drag: 0.2 };
export const LAS_HAIR_PAINT = { hair: '#1a1220', hairShade: '#0a0610', hairRamp: ['#2c2438', '#201a2c', '#1a1220', '#0c0810'] };
export const WALK = (persona, gait = 'walk', hair) => ({ persona, gait, cls: 'manusia', ...(hair ? { hair } : {}) });
