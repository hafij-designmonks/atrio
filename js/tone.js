/* Tones for the photographed pieces of the field. Each cut-out keeps its own light and shade (the weave, the grain, the
   reflections in the metal) and takes one quiet tone: its luminance read through a ramp of four stops, dark · mid · light ·
   shine. The light stop sits well below the paper, so a pale bouclé still reads against it; only the shine on metal goes
   near white. Two ramps are two-toned: the dark parts (frame, wood) go to ink, the light ones (the seat) to iris or pink. */
export const NAMES = ['curva', 'zeta', 'arco', 'cono', 'spira', 'cigno', 'volta', 'onda', 'fiore', 'guscio'];
export const STOPS = [0, .5, .82, 1];
export const TONES = {
  ink:     { s: ['#16151A', '#45424D', '#B4B0BC', '#ECEAF0'], k: 1.15 },
  grey:    { s: ['#202024', '#6C6973', '#C2BFC8', '#F3F2F5'], k: 1.1 },
  deep:    { s: ['#1A1524', '#4A3F5E', '#A79DBE', '#EDE9F4'], k: 1.15 },   // deep iris
  iris:    { s: ['#2E2939', '#776D90', '#C4BBD6', '#F4F1F8'], k: 1.05 },   // light iris
  pink:    { s: ['#3F2A31', '#A47D89', '#E2C2CB', '#FBF1F4'], k: 1.0 },    // baby pink
  inkIris: { s: ['#141317', '#3E3A48', '#B8AFCF', '#F2EFF7'], k: 1.2 },    // ink frame, iris seat
  inkPink: { s: ['#151316', '#463D44', '#DDB9C4', '#FBF0F3'], k: 1.2 },    // ink frame, baby-pink seat
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const lin = (c) => (c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4));
const enc = (c) => (c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055);
export const rampLin = (t) => t.s.map(hex).map((v) => v.map(lin));   // the stops in linear light, for the shader
// the same ramp as the shader: luminance (of the sRGB values) stretched about its middle, then the stops, mixed in linear light
export function toneRGB(r, g, b, t, R = rampLin(t)) {
  const L = Math.min(1, Math.max(0, (.2126 * r + .7152 * g + .0722 * b - .5) * t.k + .5));
  let i = 0; while (i < 2 && L > STOPS[i + 1]) i++;
  const f = (L - STOPS[i]) / (STOPS[i + 1] - STOPS[i]), p = R[i], q = R[i + 1];
  return p.map((v, j) => enc(v + (q[j] - v) * f));
}
export function toneCanvas(im, t) {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, R = rampLin(t);
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const o = toneRGB(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255, t, R); p[i] = o[0] * 255; p[i + 1] = o[1] * 255; p[i + 2] = o[2] * 255; }
  x.putImageData(d, 0, 0); return c;
}
