// The only HTML over the painted film: a fade to and from black (film.html's .fade). Every screen of the story
// (the live feed, the chat, calls, mail, a notification, the laptop) is paint now (kit/screen.js), never HTML
// over the picture (../CLAUDE.md "The look").
export function fade(a) { return a > 0.001 ? `<div class="fade" style="opacity:${Math.min(1, a)}"></div>` : ''; }
