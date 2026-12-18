// The screens of the story (the live stream, the chat, calls, mail, notifications), as HTML over
// the painted picture. Coordinates are picture units (1600 x 900); film.js scales the layer.
// A phone's screen can be a hole: the scene renders a second view of a picture under it.
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const num = (n) => Math.round(n).toLocaleString('id-ID');

// A phone body at (x, y) (top-left), w x h; inner: HTML of the screen, or null for a hole; o.hole:
// the inner HTML is an overlay over a hole (the live stream over the tripod's view).
export function phone(x, y, w, h, inner = null, o = {}) {
  const b = Math.round(w * 0.045);
  return `<div class="phone ${o.dim ? 'dimmed' : ''}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-width:${b}px;border-radius:${b * 3}px;transform:rotate(${o.rot ?? 0}deg)">
    <div class="screen ${inner == null || o.hole ? 'hole' : ''}" style="border-radius:${b * 2}px">${inner ?? ''}</div></div>`;
}
// the screen rect (picture units) of phone(x, y, w, h): where the scene puts the second view
export function screenRect(x, y, w, h) { const b = Math.round(w * 0.045); return [x + b, y + b, w - 2 * b, h - 2 * b]; }

// The live overlay: LIVE badge, viewers, the account, and the chat (newest at the bottom).
export function live(o) {
  const chat = (o.chat ?? []).slice(-(o.max ?? 6)).map((c) => `<div class="msg ${c.hot ? 'hot' : ''}"><b>${esc(c.u)}</b> ${esc(c.m)}</div>`).join('');
  return `<div class="live ${o.small ? 'small' : ''}">
    <div class="top"><span class="badge">LIVE</span><span class="eye">👁 ${num(o.viewers ?? 0)}</span>${o.battery != null ? `<span class="bat ${o.battery < 10 ? 'low' : ''}">${o.battery}%</span>` : ''}</div>
    <div class="acct"><span class="av"></span>bayu.berani</div>
    <div class="chat">${chat}</div></div>`;
}

export function notif(title, body, o = {}) {
  return `<div class="notif" style="left:${o.x ?? 520}px;top:${o.y ?? 40}px;opacity:${o.a ?? 1};transform:translateY(${(1 - (o.a ?? 1)) * -30}px)">
    <div class="app">${esc(o.app ?? 'Email')}</div><div class="t">${esc(title)}</div><div class="b">${esc(body)}</div></div>`;
}

export function calls(n, o = {}) {
  return `<div class="calls"><div class="h">Panggilan</div>
    <div class="row miss" style="transform:translateX(${o.swipe ?? 0}px);opacity:${1 - Math.min(1, Math.abs(o.swipe ?? 0) / 300)}"><span class="ic">✆</span><div><b>Ibu</b><br><span>${n} panggilan tak terjawab</span></div></div>
    <div class="row"><span class="ic">✆</span><div><b>Sponsor (Dimas)</b><br><span>panggilan keluar · 2 menit</span></div></div></div>`;
}

export function mail(o = {}) {
  return `<div class="mail"><div class="h">Kerja sama live: tawaran kontrak</div>
    <p>Halo Bayu, kami siap kontrak <b>Rp15.000.000</b> untuk akun Bayu Berani.</p>
    <p>Syarat: live malam ini tembus <b>10.000 penonton</b>.</p>
    <div class="stat">Live terakhir: <b>${num(o.last ?? 300)}</b> penonton</div></div>`;
}

export function incoming(name, o = {}) {
  return `<div class="incoming"><div class="who">${esc(name)}</div><div class="sub">panggilan masuk…</div>
    <div class="btns"><span class="no">✕</span><span class="yes ${o.pressed ? 'pressed' : ''}">✆</span></div></div>`;
}

export function caption(text, o = {}) {
  return `<div class="cap" style="opacity:${o.a ?? 1}">${esc(text)}</div>`;
}
// the dark of the last scene's end leaving downward, as the camera goes on rising (a 0 = covering, 1 = gone)
export function lift(a, color = '#12182a') { return a < 1 ? `<div style="left:0;top:0;width:1600px;height:960px;background:${color};transform:translateY(${Math.max(0, a) ** 2 * 100}%)"></div>` : ''; }
// ...and that dark coming down over the frame's top as the camera rises into it (a 0 = none, 1 = covering)
export function drop(a, color = '#12182a') { return a > 0 ? `<div style="left:0;top:0;width:1600px;height:960px;background:${color};transform:translateY(${-(1 - Math.min(1, a) ** 2) * 100}%)"></div>` : ''; }
export function fade(a) { return a > 0.001 ? `<div class="fade" style="opacity:${Math.min(1, a)}"></div>` : ''; }

// a laptop playing back the recording: frame and scrub bar round a screen hole
export function laptop(x, y, w, h, o = {}) {
  return `<div class="laptop" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
    <div class="scr"></div><div class="bar"><span style="width:${(o.p ?? 0) * 100}%"></span></div><div class="tc">${esc(o.tc ?? '')}</div></div>`;
}
