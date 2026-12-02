import { ellipse } from '../engine/geom.js'

const r = 700 / 6

export default {
  id: 'tide',
  ma: 166,
  ratio: 6,
  center: [0, 0],
  alt: '',
  portal: { at: [0, 0], hole: ellipse(0, 0, r, r, 40) },
  build(S) {
    S.portal()
    S.layer('rim', { rho: 1 }).ellipse(0, 0, r + 4, r + 4, { ink: 'light', n: 40 })
  }
}
