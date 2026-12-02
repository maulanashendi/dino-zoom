import { ellipse } from '../engine/geom.js'

export const order = [
  ['hatch', 's01-hatch.js', 231, 5],
  ['chase', 'chase.js', 228, 7],
  ['monsoon', 'monsoon.js', 215, 5],
  ['fire', 'fire.js', 201, 8],
  ['sea', 'sea.js', 180, 7],
  ['tide', 'tide.js', 166, 6],
  ['giants', 's02-giants.js', 150, 7],
  ['hunt', 'hunt.js', 149, 5],
  ['feather', 'feather.js', 147, 10],
  ['flowers', 'flowers.js', 125, 7],
  ['snow', 'snow.js', 120, 7],
  ['river', 'river.js', 97, 6],
  ['wings', 'wings.js', 86, 6],
  ['nests', 'nests.js', 76, 6],
  ['duel', 'duel.js', 68, 6],
  ['kings', 's03-kings.js', 66, 11],
  ['star', 'star.js', 66, 6],
  ['impact', 'impact.js', 66, 5],
  ['night', 'night.js', 66, 7],
  ['green', 'green.js', 62, 8],
  ['still-here', 's04-still-here.js', 0, 8]
]

function blank(id, ma, ratio) {
  const r = 700 / ratio
  return {
    id,
    ma,
    ratio,
    alt: '',
    portal: { at: [0, 0], hole: ellipse(0, 0, r, r, 40) },
    build(S) {
      S.portal()
      S.layer('rim', { rho: 1 }).ellipse(0, 0, r + 4, r + 4, { ink: 'light', n: 40 })
    }
  }
}

export async function load(only) {
  const list = only ? order.filter(([id]) => only.includes(id)) : order
  return Promise.all(
    list.map(async ([id, file, ma, ratio]) => {
      try {
        const m = await import(`./${file}`)
        if (!m.default || typeof m.default.build !== 'function') throw new Error('no scene exported')
        return m.default
      } catch (err) {
        console.warn(`scene ${id} did not load: ${err.message}`)
        if (typeof window !== 'undefined' && window.__mark) window.__mark(`scene ${id} did not load: ${err.message}`)
        return blank(id, ma, ratio)
      }
    })
  )
}
