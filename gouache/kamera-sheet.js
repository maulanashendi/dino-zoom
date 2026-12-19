// The camera sheet (kit/kamera.js, the renderer's shutter): six moves on the porch plate of wewe/ (a stage with
// planes from 0.95 to the sky) over t 0..4, each in its own cell, motion blurred (?blur=0 off): a dolly that lands,
// the vertigo, a held camera on a dutch angle, two kicks, a whip pan from Bayu to the door, a focus pull from
// Bayu to the palms. Reckoned in frame units (1600 x 900 at zoom 1), scaled to the cell at the end.
import * as K from './kit/index.js';
import { cells } from './sheet.js';
import { porchPlate } from './wewe/porch.js';

const FW = 1600, CW = 600, CH = 338;
const io = (u) => K.M.ease.io(Math.max(0, Math.min(1, u)));
const toCell = (v) => ({ picture: v.picture, cam: { ...v.cam, zoom: v.cam.zoom * CW / FW } });

const CELLS = [
  ['dolly, mendarat', (P) => (t) => K.shot(P.st, { z: 0.55 * K.land(t, 0.4, 2.6, 0.06), look: { p: P.head, on: [0.5, 0.42] } }, { t })],
  ['dolly-zoom (vertigo)', (P) => (t) => { const d = K.dollyZoom(0, -1.4, io((t - 0.5) / 3), 1.5); return K.shot(P.st, { ...d, zoom: 1.1 * d.zoom, look: { p: P.head, on: [0.5, 0.42] } }, { t }); }],
  ['kamera tangan, miring', (P) => (t) => K.shot(P.st, { z: 0.3, roll: 0.07, look: { p: [P.head[0] - 60 + 30 * t, P.head[1] + 60], on: [0.5, 0.45] } }, { t, hand: { amp: 10, hz: 0.6, roll: 0.01 } })],
  ['guncangan', (P) => (t) => K.shot(P.st, { z: 0.2, look: { p: P.head, on: [0.5, 0.45] } }, { t, kicks: [[1.2, { amp: 28 }], [2.6, { amp: 16, dur: 0.4 }]] })],
  ['whip pan', (P) => (t) => {
    const a = P.st.aim(P.head, { z: 0.2 }, [0.5, 0.45]), b = P.st.aim([335, 560], { z: 0.2 }, [0.5, 0.5], 2.1), u = K.whip(t, 1.4, 0.7);
    return K.shot(P.st, { z: 0.2, zoom: 1.5, pan: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] }, { t });
  }],
  ['fokus pindah', (P) => (t) => K.shot(P.st, { z: 0.1, focus: { at: K.rack(t, 1.2, 1.4, 1.4, 8), amount: 4, max: 9 }, look: { p: P.head, on: [0.6, 0.45] } }, { t })],
];

export function rows() {
  const els = [...cells('t1', CELLS.slice(0, 3).map(([l]) => [CW, CH, l])), ...cells('t2', CELLS.slice(3).map(([l]) => [CW, CH, l]))];
  const go = CELLS.map(([, make]) => { const P = porchPlate(); return { P, cam: make(P) }; });
  const views = els.map((el) => ({ el, picture: null, cam: { x: 800, y: 450, zoom: 1 } }));
  return [{ views, update(t) {
    go.forEach(({ P, cam }, i) => { P.tick(t, {}); Object.assign(views[i], toCell({ picture: P.pic, cam: cam(t) })); });

  } }];
}
