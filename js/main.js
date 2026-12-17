/* ATRIO · Threshold — the site (DRIBB-1324).
   One fixed 1440 x 900 stage scaled to the window, laid out exactly like the storyboard frames. Lenis smooth scroll plus a
   second damping layer; each section is a scene whose every value is set from the scroll position u (in screens).
   Live 3D: js/gl.js. Still cut-outs in img/cut come from the same 3D set and studio (tools/stills.js). */
import { THREE, R, load, loadPhotos, piece, pose, oraBuild, frameTo, View, drawMain, clearMain, heroWorld, lights, ZD, DOOR, SOFT, metalMat, softMat } from './gl.js?v=42';
import { PIECES, SLOTS } from './pieces.js?v=1';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t, io = (t) => t * t * (3 - 2 * t), out3 = (t) => 1 - Math.pow(1 - t, 3), in3 = (t) => t * t * t;
const ease = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const Q = new URLSearchParams(location.search);
const BODY = '#3F3C45', INK = '#1B1A1D', CREAM = '#F1F0F4', MUT = '#625F69', MUTD = '#A5A2AC', LIL = '#A69DB8', LILD = '#6D6581', VIVID = '#8A6CF2';
const { deep: DEEP, dusk: DUSK, mist: MIST } = SOFT;
const IV = 9, PH = (n) => `img/ph/${n}.jpg?v=${IV}`, CUT = (n) => `img/cut/${n}.webp?v=${IV}`;
/* the button (Editorial), at 70 % of the size first shown: near square, an optional small index and a hairline, the label in
   Marcellus, an arrow. On hover the ground deepens (ink to deep iris), two hairlines draw along the inside edges, the label
   opens its spacing and the arrow steps on */
const BL = (t, id = '', ix = '', cls = '') => `<span class="bp"><span class="tx ${cls}"${id ? ` id="${id}"` : ''}>${t}</span></span><span class="bi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg></span>`;   // H1 · split ink: the label pill and a round plus (Lucide)
const T = (cls, x, y, html, st = '', id = '') => `<div ${id ? `id="${id}"` : ''} class="${cls}" style="left:${x}px;top:${y}px;${st}">${html}</div>`;
/* write a style only when it changed */
const css = (el, o) => { const c = (el._c ||= {}); for (const k in o) if (c[k] !== o[k]) { el.style[k] = o[k]; c[k] = o[k]; } };
/* the door mark, drawn like a Marcellus letter: jambs at the font's stem weight (.095em), a thin crown (.05em) as the pen
   would make it, a short sill and the knob as a dot; 1.32 x the cap height, standing on the baseline. fs: the wordmark's size */
const DOOR_MARK = (fs) => { const H = 92.4, W = 54, s = 9.5, r = 27, ix1 = W - s, rx = (ix1 - s) / 2, ry = r - 5, ov = 6, px = fs / 100;
  return `<svg width="${((W + 2 * ov) * px).toFixed(2)}" height="${(H * px).toFixed(2)}" viewBox="${-ov} 0 ${W + 2 * ov} ${H}" style="display:block;flex:none"><path d="M0 ${H}V${r}A${r} ${r} 0 0 1 ${W} ${r}V${H}H${ix1}V${r}A${rx} ${ry} 0 0 0 ${s} ${r}V${H}Z" fill="currentColor"/><rect x="${-ov}" y="${H - 4.6}" width="${W + 2 * ov}" height="4.6" fill="currentColor"/><circle cx="${(ix1 - rx * .4).toFixed(2)}" cy="${(H * .6).toFixed(1)}" r="4.6" fill="currentColor"/></svg>`; };
$$('.lm').forEach((el) => { el.innerHTML = DOOR_MARK(parseFloat(getComputedStyle(el).fontSize)); });
const SW = { chrome: 'linear-gradient(135deg,#FFFFFF,#9C9C9E 55%,#E8E8EA)', pearl: 'linear-gradient(135deg,#F4F1FA,#ADAAB3 55%,#E1DEE7)', smoke: 'linear-gradient(135deg,#D2CFD8,#6A6870 55%,#B3B0B9)', noir: 'linear-gradient(135deg,#878689,#28272A 55%,#5B5A5D)' };
const SILK = { iris: 'radial-gradient(circle at 35% 30%,#E2DFE9,#A69DB8 55%,#6D6581)', mist: 'radial-gradient(circle at 35% 30%,#FFFFFF,#E2DFE7 55%,#B4B0BA)', dusk: 'radial-gradient(circle at 35% 30%,#9C98A4,#65616E 55%,#3E3B44)', deep: 'radial-gradient(circle at 35% 30%,#7D7590,#474155 55%,#2A2633)' };

/* ---------- the page in screens ---------- */
const TOTAL = 27;
const GO = { '#top': 0, '#rooms': 4.95, '#making': 6.75, '#chairs': 13.4, '#live': 15.95, '#materials': 18.25, '#archive': 22.1, '#visit': 25.4, '#foot': 27 };
/* 03 FORM and 04 FINISH take 1.6 times the scroll of the rest, so the ring has time to turn and every photo comes round.
   u is the story time in screens, which every scene uses; r is the page scroll in screens. u runs slower between 8.3 and
   10.5, eased in and out. */
const SLOW = { a: 8.3, b: 10.5, k: 1.6, e: .2, d: .005 };
// the walk to the door and into the room (u .45 - 3.3) takes a quarter more scroll, so it never hurries (space opening only)
const SLOW2 = { a: .45, b: 3.3, k: (Q.get('hv') ?? 'space') === 'space' ? 1.25 : 1, e: .2 };
// the rooms list (after pda.archi, the default): u 4.3 - 5.8 takes 2.8 times the scroll, so its cards pass the middle at the page's own speed
const ROOMS_E = !['a', 'b', 'c', 'd', 'tabs'].includes(Q.get('rooms'));
const SLOW3 = { a: 4.3, b: 5.8, k: ROOMS_E ? 2.8 : 1, e: .12 };   // 2.8 since the list has six cards (round 3)
if (ROOMS_E) GO['#rooms'] = 4.42;   // ROOMS in the nav lands on the first card at rest
const RMAP = (() => {
  const n = Math.ceil(TOTAL / SLOW.d), t = new Float64Array(n + 1), sm = (a, b, x) => io(clamp((x - a) / (b - a)));
  for (let i = 1; i <= n; i++) { const u = (i - .5) * SLOW.d, w = sm(SLOW.a - SLOW.e, SLOW.a + SLOW.e, u) * (1 - sm(SLOW.b - SLOW.e, SLOW.b + SLOW.e, u)), w2 = sm(SLOW2.a - SLOW2.e, SLOW2.a + SLOW2.e, u) * (1 - sm(SLOW2.b - SLOW2.e, SLOW2.b + SLOW2.e, u)),
      w3 = sm(SLOW3.a - SLOW3.e, SLOW3.a + SLOW3.e, u) * (1 - sm(SLOW3.b - SLOW3.e, SLOW3.b + SLOW3.e, u));
    t[i] = t[i - 1] + SLOW.d * (1 + (SLOW.k - 1) * w + (SLOW2.k - 1) * w2 + (SLOW3.k - 1) * w3); }
  return t;
})();
const rOf0 = (u) => { const f = clamp(u, 0, TOTAL) / SLOW.d, i = Math.min(RMAP.length - 2, Math.floor(f)); return RMAP[i] + (RMAP[i + 1] - RMAP[i]) * (f - i); };
const uOf0 = (r) => { let lo = 0, hi = RMAP.length - 1; r = clamp(r, 0, RMAP[hi]); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (RMAP[m] <= r) lo = m; else hi = m; } return Math.min(TOTAL, (lo + (r - RMAP[lo]) / (RMAP[hi] - RMAP[lo])) * SLOW.d); };
/* the space's own stretch: with the space opening (the default), the first PRE screens of the page are the field alone. Story
   time u stays 0 while it streams on, new pieces still coming out of the distance and the keys at the foot still up; only then
   does it thin out and the door come. Every scene after keeps its own timing, PRE screens later on the page */
const PRE = (Q.get('hv') ?? 'space') === 'space' ? 2.5 : 0;
const rOf = (u) => (u <= 0 ? 0 : PRE + rOf0(u)), uOf = (r) => (r <= PRE ? 0 : uOf0(r - PRE));

/* ---------- stage ---------- */
const stage = $('#stage'), root = document.documentElement, nav = $('#nav'), cur = $('#cur');
let W = innerWidth, H = innerHeight, S = 1, DPR = 1, VX = 0, VY = 0, VW = 1440, VH = 900;
const toPx = (x, y) => [W / 2 + (x - 720) * S, H / 2 + (y - 450) * S];
const toStage = (X, Y) => [(X - W / 2) / S + 720, (Y - H / 2) / S + 450];
const gl = R.domElement; gl.id = 'gl'; gl.className = 'full'; stage.insertBefore(gl, nav);

const SC = {};
function scene(id, from, to, html) { const el = document.createElement('div'); el.className = 'sc'; el.id = 's-' + id; el.innerHTML = html; stage.insertBefore(el, gl); SC[id] = { el, from, to, on: false }; return el; }

/* ======================================================================================================
   01 THRESHOLD: the flight, the door, the room
   ====================================================================================================== */
/* the first screen of the flight, in three organisations (?hv=ring|aisle|grid). Every piece sits fully inside the window,
   clear of the nav, the door and the bottom line, and no piece is drawn small: sizes are even (ring: two tiers; grid: one). */
const PAL = { deep: SOFT.deep, dusk: SOFT.dusk, lilac: SOFT.lilac, pale: SOFT.pale, mist: SOFT.mist };
// the flight's camera: fly in, ease up to the door while it opens, then step through it (the frame has left the screen by t .92)
// In the field flight (?hv=field) you move from the first scroll, at an even pace through the pieces, then slow to the door
// (a gentle in-out, power 1.4, in place of the cubic one), so pieces keep arriving from the very start
const SPACE = (Q.get('hv') ?? 'space') === 'space',        // the space (the drifting field of cut-outs, after gufram.it) is the default opening
      FIELDCAM = SPACE || Q.get('hv') === 'field',   // it keeps the field's camera, door and room; ?hv=field shows the older field, ?hv=sets etc. the ones before it
      soft14 = (x) => (x < .5 ? .5 * Math.pow(2 * x, 1.4) : 1 - .5 * Math.pow(2 - 2 * x, 1.4));
/* the field walks on through the open door into the room (t .655 - .9), to where the room photo, a backdrop standing ROOM.P
   behind the doorway, exactly fills the window: ROOM_Z, set by fit() for the window's shape */
const ROOM = { P: 1300, H: 965, a: 3200 / 1801, bg: 'linear-gradient(180deg,#1d1e1b 0%,#1b1a17 55%,#16130f 100%)' };
const DOOR_A = 800 / .78 - 800;   // how far past ZD the field's door finally stands (FIELD.door: where it is at t .62, 800 from you, over .78)
let ROOM_Z = 6335 + DOOR_A;
/* the space's walk to the door, laid out as in the real world. A metre is about 430 units (the door is 2.1 m). You walk at
   eye height (1.1 m) toward the door: it comes out of the distance growing at an even rate (r0, per screen of scroll); you
   slow as you near it, so it grows ever more gently up to nearly the window's height, and only then do the wall and the floor
   open out round it (door .80 to .92 of the window high). It swings fully open (WALK.open) while you walk on at an easy,
   ever slower pace; you pass through and come to rest in the doorway, sinking to the photo's own eye height (about 0.55 m)
   once the frame has left the window, where the room's photo fills the window. The speed only ever falls, from the first
   step to the last: there is no stop and no pull.
   The room: the photo is a print of the room as large as the room itself (she sits 1.33 m tall from floor to the top of the
   frame, CH, the chair's feet on the floor), WALK.P behind the doorway, so through the door she is the size she would be.
   Its extension (ROOMX, the same photo carried on above, below and to each side) fills whatever the doorway shows.
   walkBuild() (in fit, for the window's shape) turns the speed into a table of distance against scroll, ud .. ue in story time */
const WALK = { ud: .35, ue: 3.25, Da: 14000, r0: 2.2, Dh: 2600, Dl: 1100, vl: 900, Ds: 250, vs: 680, P: 600, CH: 572, open: 112 * Math.PI / 180, ds: .002, tab: null };
// the extended photo: the whole room round the photo (ceiling, side wall, the window wall, the floor), and where the original sits in it (fractions of its width and height)
const ROOMX = { src: 'img/ph/hero-room-d-ext.jpg?v=1', l: .23633, t: .45898, w: .52734, h: .29688 }, RX = { box: [0, 0, 0, 0] };   // made from hero-room-c on a 4096 canvas (tools/outpaint), the photo pasted back in
function roomxFit() {   // the extension laid under the photo so the original in it lies exactly where the photo is drawn (cover)
  if (!ROOMX) return; const ch = Math.max(VH, VW / ROOM.a), cw = ch * ROOM.a, Wx = cw / ROOMX.w, Hx = ch / ROOMX.h, l = (VW - cw) / 2 - ROOMX.l * Wx, t = (VH - ch) / 2 - ROOMX.t * Hx;
  css(E('hroomX'), { left: l.toFixed(1) + 'px', top: t.toFixed(1) + 'px', width: Wx.toFixed(1) + 'px', height: Hx.toFixed(1) + 'px' });
  RX.box = [Wx / 2, Hx / 2, l + Wx / 2 - VW / 2, t + Hx / 2 - VH / 2];
}
function walkBuild() {
  const covH = Math.max(VH, VW / ROOM.a), Lend = WALK.CH * 900 / covH, De = Lend - WALK.P, { Da, r0, Dh, Dl, vl, Ds, vs } = WALK;
  const sm = (x) => io(clamp(x)), sl = (vl - vs) / (Dl - Ds), b = sl * (Ds - De) / vs - 2 / 3, a = 1 - b;
  const v = (D) => D >= Dh ? r0 * D : D >= Dl ? Math.exp(Math.log(vl) + (Math.log(r0 * D) - Math.log(vl)) * sm((Math.log(D) - Math.log(Dl)) / (Math.log(Dh) - Math.log(Dl))))
    : D >= Ds ? vs + (vl - vs) * (D - Ds) / (Dl - Ds) : vs * Math.pow(Math.max((D - De) / (Ds - De), 1e-9), 2 / 3) * (a + b * (D - De) / (Ds - De));
  const Dg = [], sg = []; let sAcc = 0, Dp = Da, vp = v(Da); Dg.push(Da); sg.push(0);
  const N1 = 3000, N2 = 3000;
  for (let i = 1; i <= N1 + N2 - 1; i++) {
    const D = i <= N1 ? Da * Math.pow(Ds / Da, i / N1) : Ds + (De - Ds) * (i - N1) / N2, vv = v(D);
    sAcc += (Dp - D) / ((vv + vp) / 2); Dg.push(D); sg.push(sAcc); Dp = D; vp = vv;
  }
  sAcc += 3 * (Dp - De) / vp; Dg.push(De); sg.push(sAcc);   // the last of the stop: v ~ x^(2/3), so it eases out like a cubic
  const n = Math.ceil(sAcc / WALK.ds) + 1, tab = new Float32Array(n); let k = 0;
  for (let i = 0; i < n; i++) { const sq = i * WALK.ds; while (k < sg.length - 2 && sg[k + 1] < sq) k++; const f = clamp((sq - sg[k]) / ((sg[k + 1] - sg[k]) || 1)); tab[i] = Dg[k] + (Dg[k + 1] - Dg[k]) * f; }
  const sAt = (D) => { let i = 0; while (i < sg.length - 1 && Dg[i + 1] > D) i++; return i >= sg.length - 1 ? sAcc : sg[i] + (sg[i + 1] - sg[i]) * clamp((Dg[i] - D) / ((Dg[i] - Dg[i + 1]) || 1)); };
  const hD = (h) => 810000 / (h * VH);   // the distance at which the door stands h of the window high
  Object.assign(WALK, { tab, sT: sAcc, Lend, De, YC: -470 + (.911 - .5) * WALK.CH, rd: rOf0(WALK.ud), rs: (rOf0(WALK.ue) - rOf0(WALK.ud)) / sAcc,
    sw0: sAt(hD(.8)), sw1: sAt(hD(.92)), so1: sAt(420) });
  WALK.sy0 = Math.max(sAt(780), WALK.sw1 + .05);   // you sink only once the head of the frame and the floor have left the window
}
// how far into the walk (screens of the design) at story time u; the distance to the door then; your eye height then
const walkS = (u) => (rOf0(Math.max(u, 0)) - WALK.rd) / WALK.rs;
const walkD = (sq) => {   // read the table between its steps: the nearest entry alone made the camera move in stairs, and the room shook as you went in
  if (sq <= 0) return WALK.Da * Math.exp(-WALK.r0 * sq);
  const T = WALK.tab, f = Math.min(T.length - 1, sq / WALK.ds), i = Math.floor(f), j = Math.min(T.length - 1, i + 1);
  return T[i] + (T[j] - T[i]) * (f - i);
};
const walkY = (sq) => WALK.YC * io(clamp((sq - WALK.sy0) / (WALK.sT - WALK.sy0)));
function spaceRoom(hr, hin, rv, cam) {
  // the photo where it stands in the room, as seen: the original's box, and the scale that draws it there (1 when you arrive)
  const zc = -ZD - DOOR_A - WALK.P, ch = Math.max(VH, VW / ROOM.a), hw2 = WALK.CH * ROOM.a / 2;
  const [x0, y0] = proj(-hw2, WALK.YC + WALK.CH / 2, zc, cam), [x1, y1] = proj(hw2, WALK.YC - WALK.CH / 2, zc, cam), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let k = (y1 - y0) / ch;
  if (rv < 1) {
    /* what the doorway shows (cut to the window) must lie inside the picture: the extension where there is one (it is made to
       hold all of it), else the photo, which then grows past its true size where it must */
    const D = ZD + DOOR_A + cam.position.z, ob = DOOR.Y - DOOR.H / 2, ot = ob + DOOR.OH, ox = DOOR.OW / 2;
    let [ax0, ay0] = D > 40 ? proj(-ox, ot, -ZD - DOOR_A, cam) : [VX, VY], [ax1, ay1] = D > 40 ? proj(ox, ob, -ZD - DOOR_A, cam) : [VX + VW, VY + VH];
    ax0 = Math.max(VX, ax0 - 2); ay0 = Math.max(VY, ay0 - 2); ax1 = Math.min(VX + VW, ax1 + 2); ay1 = Math.min(VY + VH, ay1 + 2);
    const [bw, bh, bx, by] = ROOMX ? RX.box : [VW / 2, VH / 2, 0, 0];   // half its size and its centre's offset, at scale 1
    k = Math.max(k, (cx - ax0) / (bw - bx), (ax1 - cx) / (bw + bx), (cy - ay0) / (bh - by), (ay1 - cy) / (bh + by));
  }
  css(hr, { visibility: 'visible', zIndex: rv < 1 ? '2' : '6', clipPath: 'none', background: ROOM.bg });
  css(hin, { position: 'absolute', left: '0px', top: '0px', width: '100%', height: '100%', maskImage: 'none', webkitMaskImage: 'none', transformOrigin: '50% 50%',
    transform: `translate(${(cx - VX - VW / 2).toFixed(2)}px,${(cy - VY - VH / 2).toFixed(2)}px) scale(${k.toFixed(5)})` });
}
const camZ = (t) => (t <= .62 ? 5200 * (FIELDCAM ? soft14(t / .62) : ease(t / .62)) : FIELDCAM ? 5200 + (ROOM_Z - 5200) * io(seg(t, .655, .9)) : 5200 + 300 * io(seg(t, .62, .95)));
// the dark wall and the floor open out of the door's frame only once the door is large (its leaf at about 72 % of the
// window's height), and are whole by the time the leaf reaches about 83 %, with the floor and the light under the door still
// in view. While the door still stands small on the paper nothing of the room shows. WALL_E: how far they reach, side and top
const WALL_T = FIELDCAM ? [.55, .585] : [.452, .482], WALL_E = [750, 350];   // the same door sizes on either camera
/* B · scatter: pieces hang round the door at random, laid out with best-candidate sampling, so they spread evenly without a
   pattern; none touches another, none is cut by the window, the nav or the line at the foot, and the door keeps a clear field
   round it. Every piece you will meet is on the first screen: nothing appears later. They stand at different depths, the ones
   furthest out nearest to you, so on the way in each one slides straight out of the window along its own line from the door,
   the outer ones first, and no two ever cross.
   A second, deeper wave stands nearer the door, smaller on the first screen because it is further away: you see it from the
   start, and it comes up to full size as the first wave leaves. Each of its pieces is checked over the whole flight against
   the real outline of every other piece, the door and the wall: none ever touches another, and each has left the window
   before it would fade out at the camera. */
function scatter(seed) {
  let sd = seed % 2147483646 + 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const POOL = [['ora', {}], ['ora', { metal: 'pearl', soft: PAL.mist }], ['ora', { metal: 'noir', soft: PAL.deep }], ['sera', {}], ['sera', { metal: 'pearl', soft: PAL.mist }],
    ['sera', { soft: PAL.lilac }], ['moda', {}], ['moda', { soft: PAL.lilac }], ['vela', {}], ['vela', { soft: PAL.deep, metal: 'noir' }], ['nube', { soft: PAL.pale }],
    ['nube', {}], ['tondo', {}], ['forma', {}], ['forma', { metal: 'noir' }], ['anfora', { metal: 'noir' }], ['anfora', {}]];
  const deck = () => { const a = POOL.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let cards = deck(), last = '';
  const draw = () => { if (!cards.length) cards = deck(); let i = cards.findIndex((c) => c[0] !== last); if (i < 0) i = 0; const c = cards.splice(i, 1)[0]; last = c[0]; return c; };
  const SIZE = 168, out = [];
  [[1300, 8, 40]].forEach(([Z, n, jit]) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      let best = null, bd = -1;
      for (let c = 0; c < 60; c++) {
        const sx = 120 + rnd() * 1200, sy = 170 + rnd() * 520;
        if (((sx - 720) / 255) ** 2 + ((sy - 430) / 200) ** 2 < 1) continue;          // the door's field
        if (sy > 610 && Math.abs(sx - 720) < 250) continue;                            // the caps and the line at the foot
        const dm = pts.reduce((m, q) => Math.min(m, Math.hypot((q[0] - sx) * .82, q[1] - sy)), 1e9);
        if (dm > bd) { bd = dm; best = [sx, sy]; }
      }
      if (best && bd > 176) pts.push(best);
    }
    pts.forEach(([sx, sy]) => {
      const [nm, o] = draw(), z = Z + (rnd() - .5) * jit * 2, f = Z / z;
      // placed as seen from where you meet this depth: the same spread and the same size for every depth
      out.push({ n: nm, o, z, sx: 720 + (sx - 720) * 1300 / Z * f, sy: 450 + (sy - 450) * 1300 / Z * f, size: SIZE * 1300 / Z * f,
        pitch: nm === 'nube' ? .38 : nm === 'tondo' ? .3 : .17, yaw: sx > 720 ? .62 : -.62 });
    });
  });
  // depth by distance from the door's vanishing point: the outermost at 1250, the innermost at 3300 (same look on the first
  // screen, since sx, sy and size are where and how big each one is there)
  const rr = out.map((p) => Math.hypot(p.sx - 720, p.sy - 450)), r0 = Math.min(...rr), r1 = Math.max(...rr);
  out.forEach((p, i) => { p.z = 3300 - (rr[i] - r0) / Math.max(1, r1 - r0) * 2050; });
  // the second wave: eight pieces round the door, 3800 to 4400 deep, 92 across on the first screen
  const W2 = { n: 8, z0: 3800, z1: 4400, size: 92, door: [70, 95], outer: [460, 280], tries: 1500 };
  const pitch = (nm) => (nm === 'nube' ? .38 : nm === 'tondo' ? .3 : .17);
  for (let i = 0; i < W2.n; i++) {
    let best = null, bd = 10;
    for (let c = 0; c < W2.tries; c++) {
      const sx = 60 + rnd() * 1320, sy = 110 + rnd() * 660, z = W2.z0 + rnd() * (W2.z1 - W2.z0);
      const pk = cards.find((q) => q[0] !== last && q[0] !== 'tondo') || ['ora'], q = { n: pk[0], sx, sy, z, size: W2.size }, rw = FW(q), rh = FH(q);
      if (sx - rw < 40 || sx + rw > 1400 || sy - rh < 92 || sy + rh > 772) continue;          // fully in the window, clear of the nav and the foot
      if (sy + rh > 690 && Math.abs(sx - 720) < 300) continue;                              // the caps and their line
      if (Math.abs(sx - 720) < W2.door[0] + rw && Math.abs(sy - 453) < W2.door[1] + rh) continue;   // the door's own clear field
      if (((sx - 720) / W2.outer[0]) ** 2 + ((sy - 453) / W2.outer[1]) ** 2 > 1) continue;  // round the door, not out among the first wave
      if (!flightClear(q, out)) continue;
      const dm = out.reduce((m, o) => Math.min(m, Math.max(Math.abs(o.sx - sx) - FW(o) - rw, Math.abs(o.sy - sy) - FH(o) - rh)), 1e9);
      if (dm > bd) { bd = dm; best = q; }
    }
    if (!best) break;
    const ci = cards.findIndex((q) => q[0] === best.n), [nm, o] = ci >= 0 ? cards.splice(ci, 1)[0] : ['ora', {}]; last = nm;
    best.o = o; best.pitch = pitch(nm); best.yaw = best.sx > 720 ? .62 : -.62;
    if (flightClear(best, out)) out.push(best);
  }
  return out;
}
/* how big a piece of the flight is on screen: half its width and height, as a share of its bounding disc (measured from the
   posed models, plus a margin for the slow sway), and where it is at camera depth cz: it slides straight out from the middle */
const FEXT = { ora: [.62, .9], sera: [.76, .71], moda: [.77, .79], vela: [.87, .45], nube: [.75, .43], tondo: [.64, .45], forma: [.62, .7], anfora: [.33, 1.01], luce: [.6, .9],
  curva: [.617, .787], zeta: [.584, .812], arco: [.75, .662], cono: [.583, .812], spira: [.715, .699], cigno: [.775, .632], volta: [.772, .635], onda: [.812, .584], fiore: [.819, .573], guscio: [.691, .723] };   // the photos: their own frame, which never turns
const FMASS = { vela: 1.55, anfora: .95, luce: .76, nube: .9, tondo: 1.0, forma: .95, sera: 1.06,
  curva: 1.02, zeta: 1.19, arco: 1.01, cono: .98, spira: 1.15, cigno: 1.16, volta: .96, onda: 1.11, fiore: .97, guscio: .94 };   // the same as MASS in gl.js
const FW = (p) => p.size * (FMASS[p.n] || 1) / 2 * FEXT[p.n][0], FH = (p) => p.size * (FMASS[p.n] || 1) / 2 * FEXT[p.n][1];
const fAt = (p, cz) => { const a = p.z / (p.z - cz); return [720 + (p.sx - 720) * a, 450 + (p.sy - 450) * a, FW(p) * a, FH(p) * a]; };
const fOff = (A) => A[0] + A[2] < 0 || A[0] - A[2] > 1440 || A[1] + A[3] < 0 || A[1] - A[3] > 900;
// the words over the flight (stage px) and until when (flight t) they show: nav logo and links, the key caps, the corner lines
const FUI = [[620, 0, 820, 58, 1], [16, 0, 230, 58, 1], [900, 0, 1424, 58, 1], [520, 786, 920, 880, .48], [16, 826, 340, 880, .48], [1100, 826, 1424, 880, .48]];
const tOfZ = (cz) => { let lo = 0, hi = .62; for (let k = 0; k < 32; k++) { const m = (lo + hi) / 2; if (camZ(m) < cz) lo = m; else hi = m; } return lo; };
// true if piece q never meets another piece, the door or the opening wall, and leaves the window before it fades at the camera
function flightClear(q, others, gap = 14) {
  for (let cz = 0; cz < q.z - 110; cz += 25) {
    const A = fAt(q, cz);
    if (fOff(A)) return true;
    if (q.z - cz < 340) return false;
    const t = tOfZ(cz), g = io(seg(t, WALL_T[0], WALL_T[1])), k = 900 / (6000 - cz);
    if (FUI.some(([x0, y0, x1, y1, tu]) => t < tu && A[0] + A[2] > x0 && A[0] - A[2] < x1 && A[1] + A[3] > y0 && A[1] - A[3] < y1)) return false;
    if (Math.abs(A[0] - 720) < (DOOR.W / 2 + WALL_E[0] * g) * k + A[2] + 10 && Math.abs(A[1] - 453) < (DOOR.H / 2 + WALL_E[1] * g) * k + A[3] + 10) return false;
    const m = gap * Math.min(3, q.z / (q.z - cz));
    for (const o of others) {
      if (cz > o.z - 110) continue;
      const B = fAt(o, cz);
      if (!fOff(B) && Math.abs(A[0] - B[0]) < A[2] + B[2] + m && Math.abs(A[1] - B[1]) < A[3] + B[3] + m) return false;
    }
  }
  return true;
}
/* how much of a piece shows in the depth versions. It stays whole while it grows and drifts out, and is simply cut by the
   window's edge like anything passing a camera; only once it is mostly out of the window (under 55 % of it still inside) does
   it fade, gone at 15 %. A: [centre x, centre y, half width, half height] on the stage */
const fadeAt = (A) => { const w = Math.max(0, Math.min(1440, A[0] + A[2]) - Math.max(0, A[0] - A[2])), h = Math.max(0, Math.min(900, A[1] + A[3]) - Math.max(0, A[1] - A[3]));
  return clamp((w * h / (4 * A[2] * A[3]) - .15) / .4); };
// how far a piece stands clear of the window's edges, the nav and the words at the foot (for the first screen)
const clearOf = (A) => Math.min(A[0] - A[2], 1440 - A[0] - A[2], A[1] - A[3] - 58, 786 - A[1] - A[3]);
// as flightClear, for the depth versions: a piece counts as gone once it has faded out past the edge, and while it shows it
// never passes under the nav or the words at the foot
function fadeClear(q, others, gap = 12) {
  for (let cz = 0; cz < q.z - 110; cz += 20) {
    const A = fAt(q, cz);
    if (fadeAt(A) <= 0) return true;
    if (q.z - cz < 340) return false;
    const t = tOfZ(cz), g = io(seg(t, WALL_T[0], WALL_T[1])), k = 900 / (6000 - cz);
    if (FUI.some(([x0, y0, x1, y1, tu]) => t < tu && A[0] + A[2] > x0 && A[0] - A[2] < x1 && A[1] + A[3] > y0 && A[1] - A[3] < y1)) return false;
    if (Math.abs(A[0] - 720) < (DOOR.W / 2 + WALL_E[0] * g) * k + A[2] + 10 && Math.abs(A[1] - 453) < (DOOR.H / 2 + WALL_E[1] * g) * k + A[3] + 10) return false;
    const m = gap * Math.min(3, q.z / (q.z - cz));
    for (const o of others) {
      if (cz > o.z - 110) continue;
      const B = fAt(o, cz);
      if (fadeAt(B) > 0 && Math.abs(A[0] - B[0]) < A[2] + B[2] + m && Math.abs(A[1] - B[1]) < A[3] + B[3] + m) return false;
    }
  }
  return true;
}
/* C · depth versions: the pieces gather round the door like a corridor seen down its length, in loose rings. The outer ring is
   the nearest and the largest; each ring further in is further away, smaller and drawn closer round the door. Each piece's
   depth follows from its size (one real size for all), so on the way in the big outer ones drift out and fade while the small
   far ones come up to full size behind them, and none ever crosses another. Places round each ring are random, spread evenly.
   mode 'single': one piece at a time (A). mode 'sets': sets of two that belong together, a sofa with its pouf, an armchair with
   a stool, two chairs turned toward each other, standing side by side on one floor line at their true sizes (B). */
const REALD = { ora: 1.29, sera: 1.22, moda: 1.64, vela: 2.54, nube: .89, tondo: 1.9, forma: .8, anfora: .76 };   // bounding diameters, metres
function depthFlight(seed, mode) {
  let sd = seed % 2147483646 + 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const out = [], CX = 720, CY = 440;
  const pitch = (nm) => (nm === 'nube' ? .38 : nm === 'tondo' ? .3 : .17);
  const fits = (q) => { const A = [q.sx, q.sy, FW(q), FH(q)];
    if (clearOf(A) < 60) return false;                                                                  // whole on the first screen
    if (Math.abs(q.sx - 720) < 58 + A[2] && Math.abs(q.sy - 453) < 84 + A[3]) return false;             // the door's own field
    return true; };
  const gapTo = (q) => out.reduce((m, o) => Math.min(m, Math.max(Math.abs(o.sx - q.sx) - FW(o) - FW(q), Math.abs(o.sy - q.sy) - FH(o) - FH(q))), 1e9);
  const spot = (r) => { const a = rnd() * Math.PI * 2, j = r.j || [.84, 1.14], f = j[0] + rnd() * (j[1] - j[0]); return [CX + r.rx * f * Math.cos(a), CY + r.ry * f * Math.sin(a)]; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (mode === 'single') {
    const POOL = shuffle([['ora', {}], ['ora', { metal: 'pearl', soft: PAL.mist }], ['ora', { metal: 'noir', soft: PAL.deep }], ['sera', {}], ['sera', { metal: 'pearl', soft: PAL.mist }],
      ['sera', { soft: PAL.lilac }], ['moda', {}], ['moda', { soft: PAL.lilac }], ['vela', {}], ['vela', { soft: PAL.deep, metal: 'noir' }], ['nube', { soft: PAL.pale }],
      ['nube', {}], ['forma', {}], ['forma', { metal: 'noir' }], ['anfora', { metal: 'noir' }], ['anfora', {}], ['ora', {}], ['moda', {}], ['sera', {}],
      ['vela', { soft: PAL.lilac }], ['forma', {}], ['nube', { soft: PAL.mist }]]);
    // four rings, each further in smaller and further away; the last is the far one that comes up to full size late in the walk
    const RINGS = [{ n: 6, rx: 552, ry: 270, size: 188 }, { n: 6, rx: 375, ry: 198, size: 122 }, { n: 6, rx: 246, ry: 136, size: 80 }, { n: 5, rx: 170, ry: 100, size: 54 }];
    for (const ring of RINGS) for (let i = 0; i < ring.n; i++) {
      let best = null, bd = 14, bi = -1;
      for (let c = 0; c < 700; c++) {
        const [sx, sy] = spot(ring), size = ring.size * (.94 + rnd() * .12);
        const ci = POOL.findIndex((q, j) => (ring.size > 150 || q[0] !== 'tondo') && (!out.length || q[0] !== out[out.length - 1].n)); if (ci < 0) break;
        const [nm, o] = POOL[ci], q = { n: nm, o, sx, sy, size, z: 1250 * 188 / size };
        if (!fits(q)) continue;
        const dm = gapTo(q); if (dm <= bd || !fadeClear(q, out)) continue;
        bd = dm; best = q; bi = ci;
      }
      if (best) { POOL.splice(bi, 1); best.pitch = pitch(best.n); best.yaw = best.sx > 720 ? .62 : -.62; out.push(best); }
    }
    return out;
  }
  // sets of two, left to right on one floor line, at their true sizes (pxm: stage px per metre on the first screen)
  const SETS = shuffle([[['vela', {}], ['nube', { soft: PAL.pale }]], [['moda', {}], ['forma', { metal: 'noir' }]], [['ora', {}], ['ora', { metal: 'noir', soft: PAL.deep }]],
    [['sera', {}], ['anfora', {}]], [['nube', {}], ['vela', { soft: PAL.deep, metal: 'noir' }]], [['sera', { metal: 'pearl', soft: PAL.mist }], ['sera', { soft: PAL.lilac }]],
    [['anfora', { metal: 'noir' }], ['moda', { soft: PAL.lilac }]], [['ora', { metal: 'pearl', soft: PAL.mist }], ['forma', {}]], [['moda', {}], ['nube', { soft: PAL.mist }]],
    [['vela', { soft: PAL.lilac }], ['forma', {}]], [['ora', {}], ['anfora', { metal: 'noir' }]]]);
  const RINGS = [{ n: 4, rx: 540, ry: 262, pxm: 108, j: [.93, 1.1] }, { n: 4, rx: 318, ry: 168, pxm: 64, j: [.9, 1.12] }, { n: 3, rx: 196, ry: 112, pxm: 38, j: [.9, 1.15] }];
  let si = 0;
  for (const ring of RINGS) for (let i = 0; i < ring.n && si < SETS.length; i++) {
    let best = null, bd = 22, bs = -1;
    for (let c = 0; c < 900; c++) {
      const [gx, gy] = spot(ring), pxm = ring.pxm * (.94 + rnd() * .12), z = 1250 * 108 / pxm, set = SETS[si + (c % Math.min(3, SETS.length - si))];
      const ps = set.map(([n, o]) => ({ n, o, size: pxm * REALD[n] / (FMASS[n] || 1), z })), gap = pxm * .14, ws = ps.map((q) => 2 * FW(q)), tw = ws.reduce((a, b) => a + b, 0) + gap;
      const foot = gy + Math.max(...ps.map((q) => FH(q)) ) * .6;   // the shared floor line
      let x = gx - tw / 2; ps.forEach((q, j) => { q.sx = x + ws[j] / 2; q.sy = foot - FH(q); x += ws[j] + gap; });
      if (!ps.every(fits)) continue;
      const dm = Math.min(...ps.map(gapTo)); if (dm <= bd) continue;
      if (!ps.every((q) => fadeClear(q, out))) continue;   // the two of a set share one depth, so they grow together and never meet
      bd = dm; best = ps; bs = SETS.indexOf(set);
    }
    if (best) { SETS.splice(bs, 1); const grp = out.length; best.forEach((q, j) => { q.pitch = pitch(q.n); q.yaw = j === 0 ? -.62 : .62; q.grp = grp; }); out.push(...best); } else si++;
  }
  return out;
}
/* D · the field (after Gufram's space): one family of pieces, every one cast at the same real size, hung at random through a
   deep space. About thirteen show at first, whole and clear, near enough to read. More come out of the distance as you move
   in, small and far, and grow as you pass them; the near ones leave through the window's edge and fade only once they are
   mostly out. When the last have passed, the door comes out of the distance at the far end. None ever crosses another, the
   words or the door. pal: which finishes (a deep velvet and chrome, b noir, c liquid metal) */
// laying the field out takes seconds, so the drawn ones are baked into js/field.json (scratchpad bakef.js) and read from there
const FIELD_BAKED = FIELDCAM && !SPACE ? await fetch('js/field.json?v=12').then((r) => r.json()).catch(() => ({})) : {};
/* pieces taken out of a drawn layout by hand (their index in it), for a calmer field. Layout d-34 at u .94, its busiest moment:
   on the left a second Curva and two more Arco stools beside the first, on the right a second Fiore (12 Dec, the user's call) */
const FIELD_OMIT = { 'd-34': [29, 30, 34, 35] };
const FIELD = { SW: 270, fade: 2900, ramp: 380, near: [1400, 2200, 13], far: [.12, 1.15, 58], door: [1.1, 1.22, 2.108, .3, .78] };   // door: it shows from u 1.1, solid by 1.22, while still small (.3 of the size it would have at ZD); by 2.108 (t .62) it stands .78 of that size, the whole door and its head in the window as it opens   // far: arriving over u .12 – 1.15, so the first frame holds only the whole, clear pieces; a short fade-in, so no piece hangs pale for long
function lifeClear(q, others, F, gap = 10) {
  for (let cz = Math.max(0, q.z - F.fade); cz < q.z - 110; cz += 30) {
    const A = fAt(q, cz);
    if (fadeAt(A) <= 0) return true;
    if (q.z - cz < 340) return false;
    const t = tOfZ(cz), dd = 6000 - cz;
    if (FUI.some(([x0, y0, x1, y1, tu]) => t < tu && A[0] + A[2] > x0 && A[0] - A[2] < x1 && A[1] + A[3] > y0 && A[1] - A[3] < y1)) return false;
    if (dd < F.door[0]) { const g = io(seg(t, WALL_T[0], WALL_T[1])), k = 900 / dd;
      if (Math.abs(A[0] - 720) < (DOOR.W / 2 + WALL_E[0] * g) * k + A[2] + 16 && Math.abs(A[1] - 453) < (DOOR.H / 2 + WALL_E[1] * g) * k + A[3] + 16) return false; }
    const m = gap * Math.min(3, q.z / (q.z - cz));
    for (const o of others) {
      if (o.z - cz > F.fade || o.z - cz < 110) continue;
      const B = fAt(o, cz);
      if (fadeAt(B) > 0 && Math.abs(A[0] - B[0]) < A[2] + B[2] + m && Math.abs(A[1] - B[1]) < A[3] + B[3] + m) return false;
    }
  }
  return true;
}
const FPAL = (() => {
  const INK = '#2A2730', DEEP = '#474155', DUSK = '#65616E';
  return {
    // a · deep velvet and mirror chrome
    a: { ora: [{ metal: 'chrome', soft: DEEP }, { metal: 'chrome', soft: INK }], sera: [{ metal: 'chrome', soft: DEEP }, { metal: 'chrome', soft: INK }], moda: [{ metal: 'chrome', soft: INK }],
      vela: [{ metal: 'chrome', soft: DUSK }, { metal: 'chrome', soft: DEEP }], nube: [{ soft: INK }, { soft: DEEP }], forma: [{ metal: 'noir' }], anfora: [{ metal: 'chrome' }, { metal: 'noir' }], luce: [{ metal: 'chrome' }] },
    // b · noir: black steel and ink velvet throughout, the heaviest and the sharpest on the paper; only the vessels in chrome
    b: { ora: [{ metal: 'noir', soft: INK }], sera: [{ metal: 'noir', soft: INK }], moda: [{ metal: 'noir', soft: INK }],
      vela: [{ metal: 'noir', soft: INK }], nube: [{ soft: INK }], forma: [{ metal: 'noir' }], anfora: [{ metal: 'chrome' }, { metal: 'noir' }], luce: [{ metal: 'noir' }] },
    /* c · liquid metal, in colour: every piece cast whole in metal and two-toned, the body in one deep coloured metal (iris,
       plum, cobalt, graphite or noir, now and then rose) and the frame in another (noir, brass or mirror chrome). Mirror chrome only
       on thin legs, and brass only on chair and sofa frames (a thin brass stool or vase goes pale): on a large surface chrome mirrors the bright studio and goes white on the paper */
    c: { ora: [{ metal: 'noir', softMetal: 'iris' }, { metal: 'brass', softMetal: 'onyx' }, { metal: 'noir', softMetal: 'rose' }, { metal: 'chrome', softMetal: 'cobalt' }],
      sera: [{ metal: 'brass', softMetal: 'plum' }, { metal: 'noir', softMetal: 'iris' }, { metal: 'noir', softMetal: 'cobalt' }],
      moda: [{ metal: 'noir', softMetal: 'cobalt' }, { metal: 'iris', softMetal: 'onyx' }, { metal: 'brass', softMetal: 'onyx' }],
      vela: [{ metal: 'brass', softMetal: 'iris' }, { metal: 'noir', softMetal: 'plum' }, { metal: 'chrome', softMetal: 'onyx' }],
      nube: [{ softMetal: 'cobalt' }, { softMetal: 'onyx' }, { softMetal: 'plum' }, { softMetal: 'iris' }, { softMetal: 'rose' }],
      forma: [{ metal: 'noir' }, { metal: 'iris' }, { metal: 'cobalt' }], anfora: [{ metal: 'noir' }, { metal: 'rose' }, { metal: 'cobalt' }, { metal: 'iris' }], luce: [{ metal: 'noir' }] },
    /* d · the photographed pieces: chairs, stools and side tables only, every one the same visual weight (no sofa, no pouf, no
       vessel). Each photo takes one quiet tone (tone.js): ink, grey, deep or light iris, a little baby pink, or two-toned, an ink
       frame under an iris or pink seat. A pale piece never takes a pale tone. The light 3D chairs join them in the same colours */
    d: { deck: ['curva', 'zeta', 'arco', 'cono', 'spira', 'cigno', 'volta', 'fiore', 'guscio', 'ora', 'moda'],   // no Onda: its photo is cropped and too small (12 Dec)
         // no Sera (wide and low, it reads as a small sofa); no Forma (small, it fills every gap and repeats)
      curva: [{ tone: 'inkIris' }, { tone: 'deep' }, { tone: 'inkPink' }, { tone: 'grey' }], zeta: [{ tone: 'ink' }, { tone: 'grey' }, { tone: 'deep' }],
      arco: [{ tone: 'grey' }, { tone: 'deep' }, { tone: 'ink' }], cono: [{ tone: 'inkIris' }, { tone: 'pink' }, { tone: 'deep' }, { tone: 'iris' }],
      spira: [{ tone: 'ink' }, { tone: 'deep' }], cigno: [{ tone: 'deep' }, { tone: 'iris' }, { tone: 'ink' }],
      volta: [{ tone: 'inkIris' }, { tone: 'inkPink' }, { tone: 'deep' }], onda: [{ tone: 'ink' }, { tone: 'deep' }],
      fiore: [{ tone: 'pink' }, { tone: 'deep' }, { tone: 'inkPink' }], guscio: [{ tone: 'inkIris' }, { tone: 'deep' }, { tone: 'inkPink' }],
      ora: [{ metal: 'noir', soft: DEEP }, { metal: 'chrome', soft: INK }, { metal: 'noir', soft: '#C9A7B3' }], sera: [{ metal: 'noir', soft: INK }, { metal: 'chrome', soft: DEEP }, { metal: 'noir', soft: '#8E84A6' }],
      moda: [{ metal: 'noir', soft: DEEP }, { metal: 'noir', soft: INK }], forma: [{ metal: 'noir' }] },
    // c0 · the first liquid metal, mirror chrome or noir steel only (kept to compare)
    c0: { ora: [{ metal: 'noir', softMetal: 'chrome' }, { metal: 'chrome', softMetal: 'noir' }], sera: [{ metal: 'chrome', softMetal: 'noir' }, { metal: 'noir', softMetal: 'chrome' }], moda: [{ metal: 'noir', softMetal: 'chrome' }],
      vela: [{ metal: 'noir', softMetal: 'chrome' }, { metal: 'chrome', softMetal: 'noir' }], nube: [{ softMetal: 'chrome' }, { softMetal: 'noir' }], forma: [{ metal: 'chrome' }, { metal: 'noir' }], anfora: [{ metal: 'chrome' }, { metal: 'noir' }], luce: [{ metal: 'chrome' }] },
  };
})();
function fieldFlight(seed, pal, F = FIELD) {
  let sd = seed % 2147483646 + 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const P = FPAL[pal] || FPAL.a, out = [], use = {};
  if (P.deck) for (let i = 0; i < 7; i++) rnd();   // the first draws of a small seed are all near 0, which always sent the deck's first piece to the back
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // the deck: every model in turn (the Ora twice), shuffled in runs so neighbours differ; no lamp, which reads as a gadget in the air
  const deck = []; while (deck.length < F.near[2] + F.far[2] + 8) deck.push(...shuffle((P.deck || ['ora', 'sera', 'moda', 'vela', 'nube', 'forma', 'anfora', 'ora']).slice()));
  const finish = (n) => { const l = P[n], i = use[n] = (use[n] || 0) + 1; return l[i % l.length]; };
  const pitch = (n) => (n === 'nube' ? .38 : .17);
  const gapAt = (q, cz) => { const A = fAt(q, cz); return out.reduce((m, o) => { if (o.z - cz > F.fade) return m; const B = fAt(o, cz); return Math.min(m, Math.max(Math.abs(A[0] - B[0]) - A[2] - B[2], Math.abs(A[1] - B[1]) - A[3] - B[3])); }, 1e9); };
  const place = (z, n, first) => {
    const size = F.SW * 900 / z, cz = first ? 0 : Math.max(0, z - (F.fade - F.ramp * .5));   // the moment it is seen: now, or as it comes half out of the distance
    let best = null, bd = first ? 26 : 10;
    for (let c = 0; c < 320; c++) {
      let ax, ay;
      if (first) { ax = 70 + rnd() * 1300; ay = 110 + rnd() * 640; }
      else { const a = rnd() * Math.PI * 2, r = Math.sqrt(.06 + .94 * rnd()); ax = 720 + 600 * r * Math.cos(a); ay = 440 + 320 * r * Math.sin(a); }
      const k = (z - cz) / z, q = { n, sx: 720 + (ax - 720) * k, sy: 450 + (ay - 450) * k, size, z };
      if (clearOf(fAt(q, cz)) < (first ? 50 : 24)) continue;
      const dm = gapAt(q, cz); if (dm <= bd) continue;
      if (!lifeClear(q, out, F)) continue;
      bd = dm; best = q;
    }
    if (best) { best.o = finish(n); best.pitch = pitch(n); best.yaw = best.sx > 720 ? .62 : -.62; out.push(best); return true; }
    return false;
  };
  let di = 0;
  /* the near ones spread through their depth; the far ones by when they arrive (scroll u), more and more often as you go in,
     each set as deep as it must be to come out of the distance at that moment */
  const run = ([z0, z1, cnt], first) => { for (let i = 0; i < cnt; i++) {
    const z = first ? z0 + (z1 - z0) * (i + rnd()) / cnt : Math.min(5400, camZ((z0 + (z1 - z0) * Math.pow((i + rnd()) / cnt, .62)) / 3.4) + F.fade - F.ramp * .5 + 40); for (let tries = 0; tries < 3; tries++) if (place(z, deck[di++ % deck.length], first)) break; } };
  run(F.near, true); run(F.far, false);
  return out;
}
const HERO = {
  ring: { fade: 3000, ramp: 900, items: [
    // twelve pieces evenly round one ellipse about the door, one size, all turned toward it; the ring drifts slowly round
    ...[['ora', {}], ['forma', { metal: 'noir' }], ['vela', {}], ['nube', { soft: PAL.pale }], ['moda', {}], ['anfora', {}],
      ['sera', {}], ['tondo', {}], ['ora', { metal: 'noir', soft: PAL.deep }], ['forma', {}], ['vela', { soft: PAL.deep, metal: 'noir' }], ['sera', { metal: 'pearl', soft: PAL.mist }]]
      .map(([n, o], i) => { const a = (15 + i * 30) * Math.PI / 180; return { n, o, z: 1300, size: 164, orb: { a, rx: 575, ry: 262, cx: 720, cy: 418 },
        sx: 720 + 575 * Math.cos(a), sy: 418 - 262 * Math.sin(a), pitch: n === 'nube' ? .38 : n === 'tondo' ? .3 : .17, yaw: Math.cos(a) > 0 ? .62 : -.62 }; }),
    // a second ring, met on the way in
    ...[['moda', { soft: PAL.lilac }], ['ora', { metal: 'pearl', soft: PAL.mist }], ['forma', { metal: 'noir' }], ['sera', { soft: PAL.lilac }], ['anfora', { metal: 'noir' }],
      ['nube', {}], ['ora', { metal: 'noir', soft: PAL.dusk }], ['tondo', {}], ['moda', {}], ['vela', {}]]
      .map(([n, o], i) => { const a = (i * 36) * Math.PI / 180; return { n, o, z: 3300, size: 164, orb: { a, rx: 520, ry: 250, cx: 720, cy: 418 },
        sx: 720 + 520 * Math.cos(a), sy: 418 - 250 * Math.sin(a), pitch: n === 'nube' ? .38 : n === 'tondo' ? .3 : .17, yaw: Math.cos(a) > 0 ? .62 : -.62 }; }),
  ] },
  aisle: { fade: 7400, ramp: 1600, spread: .34, gap: 12, grow: .3, zmax: 5500, hk: .8, rows: [
    // two rows of seats standing on one floor along the aisle to the door, all in one light; each sits as close behind the one
    // before as it can without touching it, and the far ones are drawn a touch larger, so the sizes read as even (layRows, gl.js)
    { side: -1, X: 880, z0: 1650, yaw: -.9, items: [['ora', {}, .95], ['moda', { soft: PAL.lilac }, .95], ['ora', { metal: 'noir', soft: PAL.deep }, .95],
      ['sera', { metal: 'pearl', soft: PAL.mist }, .8], ['vela', {}, .8]] },
    { side: 1, X: 880, z0: 1650, yaw: .9, items: [['sera', {}, .8], ['ora', { metal: 'pearl', soft: PAL.mist }, .95], ['moda', {}, .95],
      ['vela', { soft: PAL.deep, metal: 'noir' }, .8], ['ora', {}, .95]] },
  ] },
  // the draw the user chose (seed 7); ?seed=N shows another, ?seed=random a new one on every visit
  scatter: { fade: 9000, ramp: 520, spread: .3, items: scatter(Q.get('seed') === 'random' ? Date.now() % 100000 : parseInt(Q.get('seed')) || 7) },
  // the two depth versions (?hv=depth, ?hv=sets): big near pieces at the edges, small far ones gathered toward the door
  depth: { fade: 9000, ramp: 520, spread: .3, edgeFade: true, items: depthFlight(parseInt(Q.get('seed')) || 11, 'single') },
  sets: { fade: 9000, ramp: 520, spread: .3, edgeFade: true, items: depthFlight(parseInt(Q.get('seed')) || 9, 'sets') },
  // the field (?hv=field&pal=a|b|c): a few pieces at first, more out of the distance as you move in, then the door
  field: { fade: FIELD.fade, ramp: FIELD.ramp, spread: .3, edgeFade: true, doorIn: FIELD.door,
    get items() { const sd = parseInt(Q.get('seed')) || 34, key = (Q.get('pal') || 'd') + '-' + sd, cut = FIELD_OMIT[key] || [];   // Layout 3 (seed 34) by default
      return this._i || (this._i = (FIELD_BAKED[key] || fieldFlight(sd, Q.get('pal') || 'd')).filter((_, i) => !cut.includes(i))); } },
  grid: { fade: 3100, ramp: 800, items: [
    // one plane, five columns by three rows, the door in the empty middle cell; every piece the same size and the same turn
    ...[['ora', {}], ['anfora', { metal: 'noir' }], ['sera', {}], ['ora', { metal: 'pearl', soft: PAL.mist }], ['vela', {}],
      ['moda', {}], ['tondo', {}], null, ['nube', { soft: PAL.pale }], ['ora', { metal: 'noir', soft: PAL.deep }],
      ['forma', {}], ['vela', { soft: PAL.deep, metal: 'noir' }], ['sera', { metal: 'pearl', soft: PAL.mist }], ['moda', { soft: PAL.lilac }], ['nube', {}]]
      .map((d, i) => d && ({ n: d[0], o: d[1], sx: 150 + (i % 5) * 285, sy: 188 + Math.floor(i / 5) * 244, z: 1300, size: 178,
        pitch: d[0] === 'nube' ? .38 : d[0] === 'tondo' ? .3 : .17, yaw: d[0] === 'luce' ? -1.0 : -.62 })).filter(Boolean),
    ...[['ora', { metal: 'pearl', soft: PAL.mist }], ['forma', { metal: 'noir' }], ['sera', { soft: PAL.lilac }], ['anfora', {}], ['moda', {}], ['ora', { metal: 'noir', soft: PAL.dusk }], ['tondo', {}], ['nube', { soft: PAL.mist }]]
      .map((d, i) => ({ n: d[0], o: d[1], sx: 292 + (i % 4) * 285, sy: 310 + Math.floor(i / 4) * 244, z: 3700, size: 178, pitch: d[0] === 'nube' ? .38 : d[0] === 'tondo' ? .3 : .17 })),
  ] },
};
HERO.space = { fade: FIELD.fade, ramp: FIELD.ramp, spread: .3, doorIn: FIELD.door, items: [] };   // no 3D pieces: the space field (below) stands in front of the door
const SPACE_MAN = SPACE ? await fetch('img/space/manifest.json?v=2').then((r) => r.json()).catch(() => ({})) : {};
const HV = SPACE ? 'space' : FIELDCAM ? 'field' : HERO[Q.get('hv')] ? Q.get('hv') : 'sets';
/* the room behind the door: two versions of its words. A: a refined three-line heading over the soft garden, compact body and the
   button under it. B: a big two-line heading along the sill, the body and the button up top. Body copy is sans, set tight. */
const LM = (x, y, txt, fs, st = '') => `<div class="mk" style="left:${x}px;top:${y}px;width:1300px;height:${Math.round(fs * 1.02)}px"><div class="D ln" style="left:0;top:${Math.round(fs * .05)}px;font-size:${fs}px;${st}">${txt}</div></div>`;
const HDESC = 'Pieces in polished steel and silk, made by hand in small runs for rooms that are lived in every day.';
const HDESC_M = 'Pieces in polished steel and silk, made by hand in small runs in Como. Built for rooms that are lived in every day, and for the slow hours you spend in them.';
/* the room behind the door, set as the first version was: full bleed under a soft shade, the heading in two lines at the foot
   on the left, the copy (sans, compact) and the button at the foot on the right */
const line2 = (top, txt, st = '') => `<div class="mk" style="left:32px;top:${top - 4}px;width:1200px;height:92px"><div class="D ln" style="left:0;top:4px;${st}">${txt}</div></div>`;
const HHEAD = {
  a: `${line2(682, 'MADE FOR THE', `color:${CREAM}`)}${line2(766, 'SLOW HOURS', `color:${CREAM}`)}
    ${T('B l hc', 1080, 708, HDESC, `width:300px;color:${CREAM}`)}
    <a class="btn lil hc" href="#rooms" style="left:1080px;top:814px">${BL('ENTER THE COLLECTION')}</a>`,
  /* m (default): the masthead. SLOW HOURS in one line, edge to edge, set behind her: a cut-out of the woman, the chair and the
     side table (#hcut, cut from the same photo) stands in front of the letters, so nothing covers the chair. The copy (20 px,
     compact, 360 wide, four even lines) and the button sit at the foot left, well clear of the chair's front leg */
  m: `<div class="mk" style="left:0;top:90px;width:1440px;height:182px"><div class="ln" style="left:21px;top:-17px;font-family:Marcellus,serif;font-size:224px;line-height:1;letter-spacing:-.012em;white-space:nowrap;color:${CREAM}">SLOW HOURS</div></div>
    ${T('B l hc', 32, 694, HDESC_M, `width:360px;font-size:20px;line-height:1.2;color:${CREAM}`)}
    <a class="btn lil hc" href="#rooms" style="left:32px;top:814px">${BL('ENTER THE COLLECTION')}</a>`,
};
const HH = Q.get('hh') === 'a' ? 'a' : 'm';
/* the hero room photo: c (default) is the armchair in a lived-in room with a real-photo face pass; b the first armchair,
   a the sofa, and the widened room photo (?hr=wide) */
const HSHADE = 'linear-gradient(180deg,rgba(24,23,26,.32),rgba(24,23,26,0) 20%,rgba(24,23,26,0) 46%,rgba(24,23,26,.62))';
const HR = { a: 'hero-room-a', b: 'hero-room-b', c: 'hero-room-c', d: 'hero-room-d', wide: 'hero-room' }[Q.get('hr')] || 'hero-room-d';   // d = the user's character (2026-12-17), c the cream-sweater original
const HCUT = HH === 'm' && (HR === 'hero-room-c' || HR === 'hero-room-d');   // the cut-outs exist for these photos only
const NAMES = { ORA: 'ORA CHAIR', VEL: 'VELA SOFA', ANF: 'ANFORA VESSEL', SER: 'SERA LOUNGE CHAIR', NUB: 'NUBE POUF', FOR: 'FORMA STOOL', LUC: 'LUCE WALL LIGHT', TON: 'TONDO TABLE', MOD: 'MODA ARMCHAIR',
  CUR: 'CURVA CHAIR', ZET: 'ZETA CHAIR', ARC: 'ARCO STOOL', CON: 'CONO CHAIR', SPI: 'SPIRA SIDE TABLE', CIG: 'CIGNO SIDE TABLE', VOL: 'VOLTA LOUNGE CHAIR', OND: 'ONDA CHAISE', FIO: 'FIORE ARMCHAIR', GUS: 'GUSCIO CHAIR' };
scene('hero', 0, 3.99, `
  <div id="spill" style="z-index:1;left:0;top:0;width:10px;height:10px"></div>
  <div id="hroom" class="full" style="z-index:2;overflow:hidden;visibility:hidden"><div id="hroomIn" style="left:0;top:0;width:100%;height:100%">
    ${SPACE && ROOMX ? `<img id="hroomX" src="${ROOMX.src}" decoding="async" alt="" style="left:0;top:0;width:10px;height:10px">` : ''}
    <img src="img/ph/${HR}.jpg?v=${IV}" decoding="async" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%${SPACE && ROOMX ? `;${['-webkit-mask', 'mask'].map((k) => `${k}-image:linear-gradient(90deg,transparent,#000 1.5%,#000 98.5%,transparent),linear-gradient(180deg,transparent,#000 1.5%,#000 98.5%,transparent);${k}-composite:${k === 'mask' ? 'intersect' : 'source-in'}`).join(';')}` : ''}"></div></div>
  ${SPACE ? `<div id="spaceW" class="full" style="z-index:6;overflow:hidden;opacity:0"><div id="spIn"><div class="flow">${PIECES.map(([id, name, sub, size], i) => { const [w, h] = SPACE_MAN[id] || [1, 1];
    return `<div class="pn"><div class="cd ${SLOTS[i % SLOTS.length]}"><img src="img/space/${id}.webp?v=2" width="${w}" height="${h}" decoding="async" alt="${name}, ${sub.toLowerCase()}" style="width:${((w >= h ? size : size * w / h) * 100).toFixed(2)}%"></div></div>`; }).join('')}</div></div></div>` : ''}
  <div id="hshade" class="full" style="z-index:6;opacity:0;background:${HSHADE}"></div>
  <div id="hui" style="z-index:6;left:0;top:0;width:1440px;height:900px;opacity:0">
    <div class="f" style="position:absolute;left:0;top:800px;width:1440px;display:flex;flex-direction:column;align-items:center;gap:12px"><div class="cap" id="capRow">${[...(SPACE ? PIECES[0][1].toUpperCase() : 'ORA').slice(0, 3)].map((c) => `<i>${c}</i>`).join('')}</div><div class="S" id="capName" style="color:${MUT}">${SPACE ? PIECES[0][1].toUpperCase() : 'ORA CHAIR'} · SCROLL TO ENTER</div></div>
    ${T('S', 32, 834, 'POLISHED STEEL, SILK, VELVET.<br>NOTHING ELSE.', `width:300px;color:${MUT}`)}
    ${T('S', 1108, 834, 'MADE BY HAND<br>IN COMO, ITALY', `width:300px;text-align:right;color:${MUT}`)}
  </div>
  <div id="hhead" style="z-index:6;left:0;top:0;width:1440px;height:900px;visibility:hidden">${HHEAD[HH]}  </div>
  ${HCUT ? `<div id="hcut" class="full" style="z-index:6;overflow:hidden;visibility:hidden;pointer-events:none"><div id="hcutIn" style="left:0;top:0;width:100%;height:100%">
    <img src="img/ph/${HR}-cut.webp?v=${IV}&c=2" decoding="async" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%">
    <div id="hcutSh" style="left:0;top:0;width:100%;height:100%;background:${HSHADE};${['-webkit-mask', 'mask'].map((k) => `${k}-image:url(img/ph/${HR}-cut.webp?v=${IV}&c=2);${k}-size:cover;${k}-position:50% 50%;${k}-repeat:no-repeat`).join(';')}"></div></div></div>` : ''}`);

/* ======================================================================================================
   02 ROOMS (version C): statement on top, room tabs, one wide photo, the room's key piece on a card
   ====================================================================================================== */
const ROOMS = [
  { n: 'LIVING', c: 12, img: HR, pos: '50% 0%', k: 'vela', o: { metal: 'noir', soft: DEEP }, sz: 318, name: 'VELA SOFA', fin: 'NOIR STEEL, DEEP IRIS VELVET', price: '€6,480', cta: 'SHOP THE LIVING ROOM' },
  { n: 'RESTING', c: 8, img: 'rn2-rest-b', pos: '50% 50%', k: 'sera', o: {}, sz: 300, name: 'SERA LOUNGE CHAIR', fin: 'MIRROR STEEL, DEEP IRIS VELVET', price: '€2,190', cta: 'SHOP THE RESTING ROOM' },
  { n: 'READING', c: 6, img: 'rn2-read', pos: '50% 66%', k: 'moda', o: {}, sz: 295, name: 'MODA ARMCHAIR', fin: 'NOIR STEEL, DUSK VELVET', price: '€2,640', cta: 'SHOP THE READING CORNER' },
  { n: 'LOUNGE', c: 9, img: 'rn2-lounge', pos: '50% 60%', k: 'nube', o: {}, sz: 285, pitch: .4, name: 'NUBE POUF', fin: 'DUSK SHOT SILK', price: '€780', cta: 'SHOP THE LOUNGE' },
  { n: 'SALON', c: 7, img: 'rn2-salon', pos: '50% 70%', k: 'ora', o: { metal: 'noir', soft: DEEP }, sz: 300, name: 'TONDO TABLE', fin: 'HONED STONE, NOIR STEEL', price: '€1,980', cta: 'SHOP THE SALON' },
];
// E · List has a sixth room, the studio, before the lounge (the lounge stays second last, the salon closes the list)
if (ROOMS_E) ROOMS.splice(3, 0, { n: 'STUDIO', c: 6, img: 'rn2-studio', pos: '50% 50%', k: 'ora', o: { metal: 'noir', soft: DEEP }, sz: 300, name: 'ORA CHAIR', fin: 'NOIR STEEL, DEEP IRIS SATIN', price: '€1,240', cta: 'SHOP THE STUDIO' });
const SHP = {
  arch: (c) => `<svg width="22.5" height="29" viewBox="0 0 27 35"><path d="M0 35V13.5A13.5 13.5 0 0 1 27 13.5V35Z" fill="${c}"/></svg>`,
  disc: (c) => `<svg width="29" height="29" viewBox="0 0 35 35"><circle cx="17.5" cy="17.5" r="17.5" fill="${c}"/></svg>`,
  long: (c) => `<svg width="55" height="29" viewBox="0 0 66 35"><rect x="0" y="9" width="66" height="26" rx="13" fill="${c}"/><rect x="7" y="0" width="52" height="20" rx="10" fill="${c}" opacity=".55"/></svg>`,
};
const shp = (k, c) => `<span class="shp">${SHP[k](c)}</span>`;
const RL = ['A HOUSE OF OBJECTS THAT BALANCE COMFORT,', 'CRAFT AND TIME, MADE TO INVITE PAUSE', 'AND OUTLAST THE TRENDS AROUND THEM.'];
const layer = (j, op = '') => `<div class="rl" style="left:0;top:0;width:100%;height:100%;overflow:hidden"><img src="${PH(ROOMS[j].img)}" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${op || ROOMS[j].pos}"></div>`;
/* three more layouts for 02 rooms, chosen with ?rooms=a|b|c (none: the tabs version below). In each one the hero's room
   photo still shrinks out of the full window into the section's own frame, and at the end into the grey dot.
   A · Split: the photo becomes a full-height panel on the left; the statement, a large index of the rooms and the piece on the right.
   B · Rail: all five rooms side by side as photos; the open one is wide, a hover opens another; the piece on a strip below.
   C · Arch: the photo lands in a centred arch, the door of the mark; words and rooms to the left, the piece to the right */
const RV = ROOMS_E ? 'e' : Q.get('rooms') === 'tabs' ? '' : Q.get('rooms');   // E · List (after pda.archi) is the default; ?rooms=a|b|c|d the earlier layouts, ?rooms=tabs the first one
const RFOC = {   // where each room's photo is held in each frame
  a: ['56% 50%', '30% 50%', '50% 50%', '36% 50%', '70% 50%'],
  b: ['50% 0%', '50% 30%', '50% 22%', '50% 50%', '55% 62%'],   // reading: her head kept in the wide band
  c: ['55% 50%', '28% 50%', '50% 45%', '35% 50%', '72% 55%'],
  d: ['50% 50%', '50% 35%', '50% 18%', '50% 50%', '55% 62%'],   // the centre frame is 16:9, so the hero's room arrives whole
  e: ['54% 50%', '50% 50%', '50% 66%', '50% 50%', '50% 60%', '50% 70%'],   // the user's own room photos (rn2-*, 2026-12-17)
};
const STF = ['52% 50%', '30% 50%', '48% 40%', '28% 50%', '72% 60%'];   // D: each room held in a narrow strip
const foc = (j) => RFOC[RV][j];
const RVG = {   // kv: the piece's canvas, ks: the piece's size in it, row: an index row's height; b: the rail
  a: { kv: [300, 240], ks: .82, row: 62 },
  b: { kv: [240, 146], ks: .52, x0: 32, y: 306, h: 380, cw: 112, ow: 896, gap: 8 },
  c: { kv: [424, 330], ks: .9, row: 44 },
  d: { kv: [240, 146], ks: .52, y: 306, h: 380, sw: 112, sx: [32, 152, 1176, 1296], fx: 416, fy: 325, fw: 608, fh: 342 },
  e: { kv: [2, 2], ks: .5 },
};
/* E · List (after pda.archi): the cards as they stand once the hero's photo has landed (y with the list at rest), a staggered
   collage that runs down the page: centre, left, right and large, centre-left, right and small. The row fixed across the middle
   names the card on it, its words set in the room the card leaves free: name, the count in a pill, the room's piece */
// one card on the row at a time (as pda.archi): each starts just below the one before, so the row's words are never under a card
const CE = [{ x: 456, y: 160, w: 528, h: 580 }, { x: 32, y: 760, w: 420, h: 540 }, { x: 600, y: 1320, w: 808, h: 540 }, { x: 120, y: 1880, w: 440, h: 580 }, { x: 880, y: 2480, w: 440, h: 580 }, { x: 456, y: 3080, w: 528, h: 600 }];
const CL = CE.length - 1;   // the last card: centred, it shrinks in place into the grey dot
const CE_MAX = CE[CL].y + CE[CL].h / 2 - 450, CE_U0 = 4.34;   // the list runs until the last card's middle is on the line
const ROWL = [{ n: 32, p: 1016, c: 1408 }, { n: 484, p: 1016, c: 1408 }, { n: 32, p: 300, c: 568 }, { n: 600, p: 1016, c: 1408 }, { n: 32, p: 330, c: 848 }, { n: 32, p: 1016, c: 1408 }];
const RNM = ['THE LIVING ROOM', 'THE RESTING ROOM', 'THE READING CORNER', 'THE STUDIO', 'THE LOUNGE', 'THE SALON'];
const rFrame = () => RV === 'a' ? { x: VX, y: VY, w: 616 - VX, h: VH, r: 0 } : RV === 'd' ? { x: RVG.d.fx, y: RVG.d.fy, w: RVG.d.fw, h: RVG.d.fh, r: 0 } : { x: 504, y: 128, w: 432, h: 740, r: 216 };
const RLC = ['A HOUSE OF OBJECTS THAT', 'BALANCE COMFORT, CRAFT', 'AND TIME, MADE TO INVITE', 'PAUSE AND OUTLAST THE', 'TRENDS AROUND THEM.'];   // five even lines, 294-338 px
const stl = (lines, x, y, w, cls, lh) => `<div id="rst" style="z-index:2;left:${x}px;top:${y}px;width:${w}px;height:${lines.length * lh + 12}px">${lines.map((l, i) => `<div class="mk" style="left:0;top:${i * lh - 6}px;width:${w}px;height:${lh + 10}px"><div class="${cls} ln" style="left:0;top:6px;line-height:${lh}px;white-space:nowrap">${l}</div></div>`).join('')}</div>`;
const layerV = (j) => `<div class="rl" style="left:0;top:0;width:100%;height:100%;overflow:hidden"><img src="${PH(ROOMS[j].img)}" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${foc(j)}"></div>`;
const glowV = () => `<img id="rglow" src="${PH(HR)}" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;filter:blur(18px);mix-blend-mode:screen;opacity:.14">`;
const hrV = (w, y, id = '') => `<i ${id ? `id="${id}" ` : ''}class="rhr" style="left:0;top:${y}px;width:${w}px;height:1px;background:#D8D5DD"></i>`;
// the index of rooms (A, C): a hairline over each row, the number, the name, the count; the open room in ink, a lilac line under it
const rowsV = (w, rh, cls, nx, nt, lt) => ROOMS.map((r, j) => `<div class="tab hov" data-j="${j}" style="left:0;top:${j * rh}px;width:${w}px;height:${rh}px;color:${j ? MUTD : INK}">${hrV(w, 0)}
    <div class="S" style="left:0;top:${lt}px;color:${MUT}">0${j + 1}</div><div class="${cls}" style="left:${nx}px;top:${nt}px;white-space:nowrap">${r.n}</div>
    <div class="S" style="right:0;top:${lt}px;color:${MUT}">${r.c} PIECES</div></div>`).join('') + hrV(w, 5 * rh, 'rhlz') + `<i id="rul" style="left:0;top:0;width:${w}px;height:2px;background:${LIL};transform:translateY(${rh - 1}px)"></i>`;
// the piece: its label and count, name and price, finish, the button
const pwV = (lx, rx, [t0, t1, t2, t3]) => `${T('S', lx, t0, 'THE PIECE IN THIS ROOM', `color:${MUT}`)}
    ${T('S rsw', rx - 112, t0, `01 / ${ROOMS[0].c}`, `width:112px;text-align:right;color:${MUT}`, 'rcnt')}
    ${T('T rsw', lx, t1, ROOMS[0].name, '', 'rname')}${T('T rsw', rx - 112, t1, ROOMS[0].price, 'width:112px;text-align:right', 'rprice')}
    ${T('S rsw', lx, t2, ROOMS[0].fin, `color:${MUT}`, 'rfin')}
    <a class="btn dk" id="rcta" href="#live" style="left:${lx}px;top:${t3}px;width:${rx - lx}px">${BL(ROOMS[0].cta, 'rctat', '', 'rsw')}</a>`;
const poolV = (x, y, w, h) => `<i style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:radial-gradient(50% 48% at 50% 54%,#FCFBFE 0%,rgba(252,251,254,.55) 46%,rgba(252,251,254,0) 74%)"></i>`;
const ROOMSV = {
  a: () => `
  <div id="rph" style="z-index:2;left:0;top:0;width:616px;height:900px;overflow:hidden;background:#8A888D">${layerV(0)}${glowV()}</div>
  ${T('S eb', 680, 80, '<i></i>ROOMS', 'z-index:2', 'rlab')}
  <a id="rall" class="S" href="#archive" style="z-index:2;left:1208px;top:87px;width:200px;text-align:right;text-decoration:underline;text-underline-offset:4px">ALL ROOMS</a>
  ${stl(RL, 680, 132, 728, 'M', 30)}
  <div id="rtabs" style="z-index:2;left:680px;top:268px;width:728px;height:312px">${rowsV(728, 62, 'H', 44, 12, 25)}</div>
  <div id="rcard" style="z-index:2;left:680px;top:612px;width:728px;height:256px">${poolV(-30, -14, 360, 276)}
    <canvas id="kv" style="left:0;top:0;width:300px;height:240px"></canvas>
    ${pwV(332, 728, [28, 98, 126, 220])}
  </div>`,
  b: () => { const g = RVG.b; let x = g.x0; return `
  ${T('S eb', 32, 84, '<i></i>ROOMS', 'z-index:2', 'rlab')}
  ${stl(RL, 32, 124, 1000, 'H', 44)}
  <div id="rdesc" class="B" style="z-index:2;left:1088px;top:128px;width:320px;color:${BODY}">Five rooms, each set with the pieces we made for it. Move over a room to open it.</div>
  <a id="rall" class="S" href="#archive" style="z-index:2;left:1088px;top:190px;text-decoration:underline;text-underline-offset:4px">ALL ROOMS</a>
  <div id="rtabs" style="z-index:2;left:0;top:0;width:1440px;height:900px">${ROOMS.map((r, j) => { const w = j ? g.cw : g.ow, s = `
    <div id="rp${j}" class="tab hov" data-j="${j}" style="left:${x}px;top:${g.y}px;width:${w}px;height:${g.h}px;overflow:hidden;background:#8A888D"><div class="rl" style="left:0;top:0;width:100%;height:100%;overflow:hidden"><img src="${PH(r.img)}" style="left:${(w - g.ow) / 2}px;top:0;width:${g.ow}px;height:${g.h}px;object-fit:cover;object-position:${foc(j)}"></div></div>
    <div id="rpl${j}" class="S" style="left:${x}px;top:282px;white-space:nowrap;color:${j ? MUT : INK};transition:color .35s">0${j + 1} ${r.n}</div>`; x += w + g.gap; return s; }).join('')}</div>
  <i id="rhl" style="z-index:2;left:32px;top:712px;width:1376px;height:1px;background:#D8D5DD;transform-origin:0 0"></i>
  <div id="rcard" style="z-index:2;left:32px;top:713px;width:1376px;height:155px">
    <canvas id="kv" style="left:-6px;top:5px;width:240px;height:146px"></canvas>
    ${T('S', 272, 30, 'THE PIECE IN THIS ROOM', `color:${MUT}`)}
    ${T('T rsw', 272, 64, ROOMS[0].name, '', 'rname')}
    ${T('S rsw', 272, 90, ROOMS[0].fin, `color:${MUT}`, 'rfin')}
    ${T('S rsw', 720, 30, `01 / ${ROOMS[0].c}`, `color:${MUT}`, 'rcnt')}
    ${T('T rsw', 720, 64, ROOMS[0].price, '', 'rprice')}
    <a class="btn dk" id="rcta" href="#live" style="left:1016px;top:52px;width:360px">${BL(ROOMS[0].cta, 'rctat', '', 'rsw')}</a>
  </div>`; },
  c: () => `
  <div id="rph" style="z-index:2;left:504px;top:128px;width:432px;height:740px;overflow:hidden;background:#8A888D;border-radius:216px 216px 0 0">${layerV(0)}${glowV()}</div>
  ${T('S eb', 32, 128, '<i></i>ROOMS', 'z-index:2', 'rlab')}
  ${stl(RLC, 32, 182, 440, 'M', 30)}
  <a id="rall" class="S" href="#archive" style="z-index:2;left:32px;top:354px;text-decoration:underline;text-underline-offset:4px">ALL ROOMS</a>
  <div id="rtabs" style="z-index:2;left:32px;top:648px;width:424px;height:220px">${rowsV(424, 44, 'M', 40, 9, 15)}</div>
  <div id="rcard" style="z-index:2;left:984px;top:128px;width:424px;height:740px">${poolV(-24, 128, 472, 372)}
    <canvas id="kv" style="left:0;top:150px;width:424px;height:330px"></canvas>
    ${pwV(0, 424, [7, 572, 600, 704])}
  </div>`,
  d: () => { const g = RVG.d, oth = [1, 2, 3, 4]; return `
  ${T('S eb', 32, 84, '<i></i>ROOMS', 'z-index:2', 'rlab')}
  ${stl(RL, 32, 124, 1000, 'H', 44)}
  <div id="rdesc" class="B" style="z-index:2;left:1088px;top:128px;width:320px;color:${BODY}">Five rooms, each set with the pieces we made for it. Choose a room to bring it to the middle.</div>
  <a id="rall" class="S" href="#archive" style="z-index:2;left:1088px;top:190px;text-decoration:underline;text-underline-offset:4px">ALL ROOMS</a>
  <div id="rph" style="z-index:2;left:${g.fx}px;top:${g.fy}px;width:${g.fw}px;height:${g.fh}px;overflow:hidden;background:#8A888D">${layerV(0)}${glowV()}</div>
  <div id="rcl" class="S" style="z-index:2;left:${g.fx}px;top:282px;color:${INK}"><span style="display:inline-block">01 ${ROOMS[0].n}</span></div>
  ${g.sx.map((x, i) => { const k = oth[i]; return `<div id="rs${i}" class="hov rs" data-j="${k}" style="z-index:2;left:${x}px;top:${g.y}px;width:${g.sw}px;height:${g.h}px;overflow:hidden;background:#8A888D"><div class="rl" style="left:0;top:0;width:100%;height:100%;overflow:hidden"><img src="${PH(ROOMS[k].img)}" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${STF[k]}"></div><i class="rsv"></i></div>
  <div id="rsl${i}" class="S" style="z-index:2;left:${x}px;top:282px;white-space:nowrap;color:${MUT}"><span style="display:inline-block">0${k + 1} ${ROOMS[k].n}</span></div>`; }).join('')}
  <i id="rhl" style="z-index:2;left:32px;top:712px;width:1376px;height:1px;background:#D8D5DD;transform-origin:0 0"></i>
  <div id="rcard" style="z-index:2;left:32px;top:713px;width:1376px;height:155px">
    <canvas id="kv" style="left:-6px;top:5px;width:240px;height:146px"></canvas>
    ${T('S', 272, 30, 'THE PIECE IN THIS ROOM', `color:${MUT}`)}
    ${T('T rsw', 272, 64, ROOMS[0].name, '', 'rname')}
    ${T('S rsw', 272, 90, ROOMS[0].fin, `color:${MUT}`, 'rfin')}
    ${T('S rsw', 720, 30, `01 / ${ROOMS[0].c}`, `color:${MUT}`, 'rcnt')}
    ${T('T rsw', 720, 64, ROOMS[0].price, '', 'rprice')}
    <a class="btn dk" id="rcta" href="#live" style="left:1016px;top:52px;width:360px">${BL(ROOMS[0].cta, 'rctat', '', 'rsw')}</a>
  </div>`; },
  e: () => `
  <div id="rrow" style="z-index:1;left:0;top:0;width:1440px;height:900px">
    <i id="rln" style="left:32px;top:450px;width:1376px;height:1px;background:#D8D5DD;transform-origin:50% 0"></i>
    <div id="rnm" class="rrw" style="left:${ROWL[0].n}px;top:416px"><b class="wp"><span class="T">${RNM[0]}</span></b></div>
    <div id="rtg" class="rrw" style="left:${ROWL[0].p}px;top:417px"><b class="wp"><span class="S rpill">${ROOMS[0].c} PIECES</span></b></div>
    <div id="rkp" class="rrw" style="left:auto;right:${1440 - ROWL[0].c}px;top:416px"><b class="wp"><span class="T">${ROOMS[0].name}</span></b></div>
  </div>
  ${ROOMS.map((r, j) => `<a id="${j ? 'rc' + j : 'rph'}" class="rc hov" data-j="${j}" href="#live" style="z-index:2;left:${CE[j].x}px;top:${CE[j].y}px;width:${CE[j].w}px;height:${CE[j].h}px;overflow:hidden;background:#8A888D"><div class="rl" style="left:0;top:0;width:100%;height:100%;overflow:hidden"><img src="${PH(r.img)}" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${j ? foc(j) : '50% 50%'}"></div>${j ? '' : glowV()}</a>`).join('')}
  <div id="rhd" style="z-index:3;left:0;top:${450 - 66}px;width:1440px;height:132px;color:#F1F0F4;pointer-events:none">${RL.map((l, i) => `<div class="H" style="left:0;top:${i * 44}px;width:1440px;text-align:center;line-height:44px"><b class="wp"><span>${l}</span></b></div>`).join('')}</div>
  <a id="rall" class="S" href="#archive" style="z-index:2;left:32px;top:${CE[CL].y + CE[CL].h - 16}px;text-decoration:underline;text-underline-offset:4px">ALL ROOMS</a>
  <canvas id="kv" style="display:none"></canvas>`,
};
scene('rooms', 3.6, 6.46, RV ? ROOMSV[RV]() : `
  <div id="rph" style="z-index:2;left:32px;top:406px;width:904px;height:406px;overflow:hidden;background:#8A888D">${layer(0, '50% 0%')}<img id="rglow" src="${PH(HR)}" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;filter:blur(18px);mix-blend-mode:screen;opacity:.14"></div>
  ${T('S eb', 32, 92, '<i></i>ROOMS', 'z-index:2', 'rlab')}
  <div id="rst" style="z-index:2;left:32px;top:124px;width:1376px;height:140px">${RL.map((l, i) => `<div class="mk" style="left:0;top:${i * 44 - 6}px;width:1376px;height:52px"><div class="H ln" style="left:0;top:6px;line-height:44px">${l}</div></div>`).join('')}</div>
  <div id="rtabs" class="S f" style="position:absolute;z-index:2;left:32px;top:346px;display:flex;gap:34px">${ROOMS.map((r, j) => `<span class="tab hov" data-j="${j}" style="padding-bottom:9px;display:block;color:${j ? MUT : INK}">0${j + 1} ${r.n}</span>`).join('')}</div>
  <i id="rul" style="z-index:2;left:32px;top:372px;width:60px;height:2px;background:${LIL};transform-origin:0 0"></i>
  <a id="rall" class="S" href="#archive" style="z-index:2;left:1208px;top:346px;width:200px;text-align:right;text-decoration:underline;text-underline-offset:4px">ALL ROOMS →</a>
  <i id="rhl" style="z-index:2;left:32px;top:380px;width:1376px;height:1px;background:#D8D5DD;transform-origin:0 0"></i>
  <div id="rcard" class="studio" style="z-index:2;left:960px;top:406px;width:448px;height:406px">
    <i class="grain-in"></i>
    ${T('S', 28, 24, 'THE PIECE IN THIS ROOM', `color:${MUT}`)}
    ${T('S rsw', 308, 24, '01 / 12', `width:112px;text-align:right;color:${MUT}`, 'rcnt')}
    <canvas id="kv" style="left:14px;top:50px;width:420px;height:206px"></canvas>
    ${T('T rsw', 28, 270, ROOMS[0].name, '', 'rname')}
    ${T('S rsw', 28, 296, ROOMS[0].fin, `color:${MUT}`, 'rfin')}
    ${T('T rsw', 308, 270, ROOMS[0].price, 'width:112px;text-align:right', 'rprice')}
    <a class="btn dk" id="rcta" href="#live" style="left:28px;top:342px;width:392px">${BL(ROOMS[0].cta, 'rctat', '', 'rsw')}</a>
  </div>`);

/* ======================================================================================================
   03 THE MAKING: one mesh goes plan -> line -> clay -> steel and silk, then our own configurator
   ====================================================================================================== */
const MXIMG = ['mk-plan', 'mk-line', 'mk-form', 'mk-fin', 'oraFin'], MXP = 112, MXW = MXP * 4 + 92, MX0 = Math.round(720 - MXW / 2);   // compact since the photo chains came in
const STEPS = ['PLAN', 'LINE', 'FORM', 'FINISH', 'YOURS'], STEPW = ['ONE OVAL', 'FOUR LEGS', 'TWO HANDS', 'ORA CHAIR', ''];
const SIDE = ['PLAN, 1 : 10', 'DRAWN AT FULL SIZE', 'STEEL BENT AND POLISHED BY HAND, 41 HOURS', 'MIRROR STEEL, IRIS SILK SATIN', ''];
const MST = ['THE FIRST CHAIR|BY ATRIO. AN', 'OBJECT MADE TO|BE SAT IN EVERY', 'DAY, FOR FIFTY|YEARS. IT STARTS', 'AS ONE OVAL|AND FOUR POINTS.'];
/* 03 FORM and 04 FINISH: the photos of the making run down both sides of the chair as two chains of square cards (after the
   recorded reference 040). Each chain hangs on a curved track, out at the window's side in the middle and in towards the
   middle at the top and the bottom; the right one is the left one mirrored, half a card lower. Scroll carries them down, head
   first, each card lying a little over the one behind it; scrolled fast they bunch up behind the head and spread out again as
   the scroll settles. The cards are drawn in WebGL under the chair: square, sharp, no rim; while the scroll runs they ripple
   a little like liquid, and a card under the pointer gets the rooms' liquid hover. */
// light, clean photos (2026-12-16, after 6G Studio's hero): white silk and linen, boucle, thread, pencil and paper, pale oak,
// white chairs and two soft lilacs; each chain alternates them so no two alike ever overlap
const CHAINS = [
  ['lt-silk-fold', 'lt-spool', 'lt-oak', 'lt-pencil-paper', 'lt-boucle', 'lt-armchair', 'lt-lilac-rib', 'lt-tape', 'lt-sheet', 'lt-papers', 'lt-grain', 'lt-tufted', 'lt-twist'],
  ['lt-weave', 'lt-pencil', 'lt-linen-drape', 'lt-roll', 'lt-cushion', 'lt-lilac-satin', 'lt-yarn', 'lt-supplies', 'lt-satin-wave', 'lt-planks', 'lt-rulers', 'lt-swirl']];
const RNAMES = CHAINS.flat();
// C: a card's side; gap: from one card to the next along the track, in cards; A: how far in the track comes at the window's top
// and bottom; x0: the left edge of a card at the middle of the left track
const CHN = { C: 176, gap: .82, A: 196, x0: 40, sq: 0, lu: 0, vel: 0, on: false };

const chainHTML = (names, side) => names.map((n, i) => `<div class="mcc" data-s="${side}" data-i="${i}" style="left:0;top:0;width:${CHN.C}px;height:${CHN.C}px;z-index:${names.length - i};visibility:hidden"><img class="fx" src="img/ring/${n}.jpg" alt="" style="left:0;top:0;width:100%;height:100%;object-fit:cover"></div>`).join('');
const chip = (k, bg, label, on) => `<div class="chip hov ${on ? 'on' : ''}" data-k="${k}"><i style="background:${bg}"></i><span class="S">${label}</span></div>`;
/* glass variants of the making (?mk=a|b|c), for review: a, a frosted capsule for the step bar with light under the glass and a
   lens on the step, over a softly lit stage; b, a frosted sheet under the drawing with iris and pink light behind it; c, the same
   capsule at night, on a deep iris room. Depth comes from gradients and static grain only, never a shadow. */
const MKV = ['a', 'b', 'c'].includes(Q.get('mk')) ? Q.get('mk') : Q.get('mk') === 'plain' ? '' : 'c';   // night glass (C) is the default since round 3; ?mk=a|b the other glass ideas, ?mk=plain the old drawing board
if (MKV) document.documentElement.classList.add('mk-' + MKV);
const MKSTAGE = MKV === 'a' ? `<div id="mkStage" class="mkst-a" style="z-index:1;left:-1440px;top:-900px;width:4320px;height:2700px;opacity:0"><div class="grain-in"></div></div>`
  : MKV === 'b' ? `<div id="mkStage" style="z-index:2;left:0;top:0;width:1440px;height:900px;opacity:0"><i class="mkb-blob b1"></i><i class="mkb-blob b2"></i><div class="mkb-sheet"><div class="grain-in"></div></div></div>`
  : MKV === 'c' ? `<div id="mkStage" class="mkst-c" style="z-index:1;left:-1440px;top:-900px;width:4320px;height:2700px;visibility:hidden"><i class="mkc-iris"></i><canvas id="mkRoom" class="mkc-cv"></canvas><canvas id="mkPool" class="mkc-cv"></canvas><div class="grain-in"></div><i class="mkc-edge"></i></div>` : '';
/* the night room, lit like the close (COME AND SIT): computed per pixel once a size, dithered, never animated. mkRoom is the dark
   room with a faint light where the chair stands; mkPool adds one light from above, a pool on the floor round the chair's feet
   (brightest just in front of them, its rim wavering a little) and a column rising behind the chair. The pool is faded in over
   the room for form and finish */
function mkPaint() {
  const lo = [12, 10, 14], hi = [233, 229, 241], wob = (a) => 1 + .055 * Math.sin(a * 3 + .7) + .035 * Math.sin(a * 5 - 1.3) + .02 * Math.sin(a * 9 + 2.1);
  [['mkRoom', 0], ['mkPool', 1]].forEach(([id, pool]) => {
    const cv = E(id); if (!cv) return;
    const w = Math.round(Math.min(1100, VW)), h = Math.round(w * VH / VW); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'), im = x.createImageData(w, h), d = im.data, k = VW / w, TT = new Float32Array(w * h); let seed = 11 + pool; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const sx = VX + i * k, sy = VY + j * k;
      let I = Math.exp(-(Math.pow((sx - 720) / 520, 2) + Math.pow((sy - 470) / 380, 2))) * .12;   // the faint light where the chair stands
      if (pool) {
        const dx = (sx - 720) / 560, dy = (sy - 725) / 190, r = Math.hypot(dx, dy) / wob(Math.atan2(dy, dx));
        const core = Math.exp(-r * r * 2.2), body = Math.exp(-r * r * .95), halo = Math.exp(-r * 1.6) * .2, front = Math.exp(-Math.pow(Math.hypot((sx - 720) / 330, (sy - 765) / 120), 2) * 1.6);
        I += .56 * body * (1 - .3 * Math.max(0, -dy)) + .28 * core + .14 * front + halo;
        const up = Math.max(0, 725 - sy); I += Math.exp(-Math.pow((sx - 720) / (300 + up * .22), 2)) * Math.exp(-up / 330) * .2;
        if (sy > 620) I += Math.exp(-Math.pow((sx - 720) / 900, 2)) * Math.min(1, (sy - 620) / 260) * .045;
      }
      I = Math.min(1, I);
      TT[j * w + i] = Math.min(1, Math.pow(I, 1.2) * (1 - .16 * Math.pow(I, 2)) / .9);   // filmic: a slow toe, a long soft shoulder
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i, t = TT[q], o = q * 4;
      // how fast the tone changes here, per stage px: steep at the pool's rim, the column's sides; flat in the dark and the core
      const g = Math.hypot(TT[i < w - 1 ? q + 1 : q] - TT[i > 0 ? q - 1 : q], TT[j < h - 1 ? q + w : q] - TT[j > 0 ? q - w : q]) / (2 * k);
      const e = clamp((g - .0003) / .0017, 0, 1), n = (rnd() + rnd() - 1) * (.49 + 9.8 * e * e * (3 - 2 * e));   // still grain, only in the blend (30% under the first pass, 2026-12-17)
      d[o] = lo[0] + (hi[0] - lo[0]) * t + n; d[o + 1] = lo[1] + (hi[1] - lo[1]) * t + n; d[o + 2] = lo[2] + (hi[2] - lo[2]) * t + n; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); cv._vw = VW; cv._vh = VH;
  });
}
/* night glass, in and out: the room's last card has shrunk into the grey dot; the night opens out of that dot as a disc
   (scaled, never clipped), the grain comes once it fills the window. At the end the night lifts away like a curtain, a pale
   hairline on its lower edge, and the chairs' page is under it. mkEdge is that edge in stage px (1800: still down) */
const mkEdge = (u) => (u < 11.9 ? 1800 : lerp(1020, -40, io(seg(u, 11.9, 12.28))));
const MKCAP = MKV === 'a' || MKV === 'c' ? `<div id="mkCap" style="left:-24px;top:-4px;width:${MXW + 48}px;height:50px"><div class="mkc-clip"><i id="mkTrail" style="left:24px;width:0"></i><i id="mkHead"></i></div><div class="mkc-glass"><div class="grain-in"></div></div>${MKV === 'a' ? '<i id="mkLens"></i>' : ''}</div>` : '';
let MKLX = null;
scene('making', 6.28, 12.5, `
  <div id="mdots" style="z-index:6;left:0;top:0;width:1440px;height:900px">${'<i class="md" style="left:713px;top:445px;width:14px;height:14px;border-radius:50%;background:#8A888D;opacity:0"></i>'.repeat(5)}</div>
  ${MKSTAGE}
  <div id="mchain" style="z-index:5;left:0;top:0;width:1440px;height:900px;visibility:hidden">${chainHTML(CHAINS[0], 0)}${chainHTML(CHAINS[1], 1)}</div>
  <div id="midx" style="z-index:6;left:${MX0}px;top:88px;width:${MXW}px;height:42px;opacity:0;transform-origin:50% 0">
    ${MKCAP}
    ${STEPS.map((t, i) => `<div class="mxs" style="left:${i * MXP}px;top:0;width:104px;height:40px">
      <span class="mxn">0${i + 1}</span><span class="mxl">${t}</span></div>`).join('')}
    <i class="mxr" style="left:0;top:32px;width:${MXW}px"></i>
    <i id="mxf" style="left:0;top:31.5px;width:${MXW}px;height:2px;background:${LIL};transform-origin:0 0;transform:scaleX(0)"></i>
    <i id="mxc" style="left:-4px;top:28px;width:9px;height:9px;border-radius:50%;background:${LILD}"></i>
  </div>
  ${T('S', 32, 444, '01', `z-index:6;color:${MUT};opacity:0`, 'mL')}
  ${T('S', 1008, 444, SIDE[0], `z-index:6;width:400px;text-align:right;color:${MUT};opacity:0`, 'mR')}
  <div id="mcap" class="D" style="z-index:6;left:0;top:758px;width:1440px;text-align:center;white-space:pre"></div>
  <div id="mst" style="z-index:6;left:0;top:0;width:1440px;height:900px">${MST.map((l, i) => { const [a, b] = l.split('|'); return `<div class="mk" style="left:300px;top:${310 + i * 28}px;width:250px;height:31px"><div class="M ln" style="left:0;top:3px;width:250px;text-align:right">${a}</div></div><div class="mk" style="left:890px;top:${310 + i * 28}px;width:320px;height:31px"><div class="M ln" style="left:0;top:3px;width:320px">${b}</div></div>`; }).join('')}</div>
  <div id="mtiles" style="z-index:6;left:0;top:0;width:420px;height:900px;opacity:0">
    ${T('T', 32, 594, 'HOW IT WAS MADE')}
    ${['plan', 'line', 'form', 'fin'].map((k, i) => `<div class="mkt mkt-${k}" style="left:${32 + i * 82}px;top:629px;width:72px;height:72px;background:${i === 3 ? '#DCD8E3' : '#E6E5E8'}"><img src="${CUT('mk-' + k)}" style="left:4px;top:4px;width:64px;height:64px;object-fit:contain"></div>${T('S', 32 + i * 82, 709, `<span style="color:${MUTD}">0${i + 1}</span>&nbsp; ${['PLAN', 'LINE', 'FORM', 'FINISH'][i]}`, `font-size:11px;color:${i === 3 ? INK : MUT}`)}`).join('')}
  </div>
  <div id="mpanel" style="z-index:6;left:1032px;top:257px;width:376px;height:467px;background:#F8F7F9;opacity:0">${MKV === 'c' ? '<div class="grain-in"></div>' : ''}
    ${T('S', 32, 30, 'THE FIRST CHAIR BY ATRIO', `font-size:11px;letter-spacing:.12em;color:${MUT}`)}${T('H', 31, 50, 'ORA CHAIR')}
    ${T('B', 32, 104, 'Mirror-polished steel, bent from one tube. Iris silk satin over natural latex.', `width:300px;font-weight:400;line-height:1.5;color:${MUT}`)}
    <i class="bxr" style="left:32px;top:176px;width:312px"></i>
    <div class="f mrow" style="position:absolute;left:32px;top:198px;width:312px;height:36px"><span class="ml">FRAME</span><span class="mv" id="mFrameV">CHROME</span>
      <div class="bxo" id="mFrame">${chip('chrome', SW.chrome, 'CHROME', 1)}${chip('pearl', SW.pearl, 'PEARL')}${chip('noir', SW.noir, 'NOIR')}</div></div>
    <div class="f mrow" style="position:absolute;left:32px;top:234px;width:312px;height:36px"><span class="ml">SILK</span><span class="mv" id="mSilkV">IRIS</span>
      <div class="bxo" id="mSilk">${chip('iris', SILK.iris, 'IRIS', 1)}${chip('mist', SILK.mist, 'MIST')}${chip('dusk', SILK.dusk, 'DUSK')}</div></div>
    <i class="bxr" style="left:32px;top:292px;width:312px"></i>
    <div class="f" style="position:absolute;left:32px;top:322px;width:312px;display:flex;align-items:baseline;justify-content:space-between"><span class="M" style="color:var(--ink)">€1,240</span><span class="S" style="font-size:11px;letter-spacing:.08em;color:#8C8993">OR 4 × €310, NO INTEREST</span></div>
    <a class="btn dk add" href="#bag" style="left:32px;top:366px;width:312px">${BL('ADD TO BAG')}</a>
    ${T('S', 32, 426, `SHIPS IN 3 WEEKS · <a href="#visit" style="position:static;color:${MUT};text-decoration:underline;text-underline-offset:3px">TRY IT IN COMO</a>`, `width:312px;text-align:center;font-size:11px;letter-spacing:.08em;color:#8C8993`)}
  </div>`);

/* ======================================================================================================
   04 CHAIRS THAT STAY · 05 LIVE SLOW · 06 lead-in: one strip that scrolls like a normal page
   ====================================================================================================== */
const CH = [
  { k: 'ora', name: 'ORA CHAIR', price: 'FROM €1,240', p: '€1,240', sub: 'Mirror steel, iris silk satin', keys: ['chrome', 'pearl', 'noir'], more: '#making', bg: '#EAE9ED', lc: '#CFC8DD', glow: 'radial-gradient(circle closest-side,rgba(255,255,255,.7) 0%,rgba(254,253,255,.58) 22%,rgba(251,250,253,.4) 42%,rgba(248,247,251,.22) 60%,rgba(246,245,249,.09) 78%,rgba(246,245,249,0) 100%)', spec: 'SIZE 78 × 58 × 56 CM<br>SEAT HEIGHT 46 CM<br>FRAME: ONE TUBE OF STAINLESS STEEL<br>SEAT: IRIS SILK SATIN OVER LATEX<br>WEIGHT 6.4 KG · SHIPS IN 3 WEEKS' },
  { k: 'sera', name: 'SERA LOUNGE CHAIR', price: 'FROM €2,190', p: '€2,190', sub: 'Mirror steel, deep iris velvet', keys: ['chrome', 'pearl', 'smoke'], more: '#live', bg: '#D9D6DF', lc: '#4A4459', glow: 'radial-gradient(circle closest-side,rgba(58,53,72,.24) 0%,rgba(70,64,86,.16) 22%,rgba(96,90,112,.09) 42%,rgba(130,124,146,.04) 62%,rgba(150,144,164,.012) 80%,rgba(150,144,164,0) 100%)', spec: 'SIZE 74 × 70 × 78 CM<br>SEAT HEIGHT 40 CM<br>FRAME: MIRROR-POLISHED STEEL<br>SEAT: DEEP IRIS SILK VELVET<br>WEIGHT 9.8 KG · SHIPS IN 4 WEEKS' },
];
const card = (i) => { const L = !i, d = CH[i];
  return `<div id="card${i}" style="left:${L ? 0 : 720}px;top:0;width:720px;height:900px">
    <div style="left:${L ? 'var(--vx)' : '0px'};top:var(--vy);width:calc(720px - var(--vx));height:calc(900px - var(--vy));background:${d.bg}"></div>
    <div style="left:${L ? 'var(--vx)' : '0px'};top:var(--vy);width:calc(720px - var(--vx));height:calc(900px - var(--vy));overflow:hidden;pointer-events:none">
      <div class="cring" style="left:${L ? 'calc(0px - var(--vx))' : '0px'};top:calc(60px - var(--vy));width:720px;height:720px;opacity:0"></div>
      <div class="cglow" style="left:${L ? 'calc(80px - var(--vx))' : '80px'};top:calc(140px - var(--vy));width:560px;height:560px;border-radius:50%;background:${d.glow};opacity:0"></div>
    </div>
    <canvas class="cv" id="cv${i}" data-i="${i}" style="left:0;top:60px;width:720px;height:720px;opacity:0"></canvas>
    <div class="plus hov" id="plus${i}" style="left:${L ? 650 : 26}px;top:76px"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M7 0V14M0 7H14" stroke="currentColor" stroke-width="1.4"/></svg></div>
    <div class="S" id="spec${i}" style="left:${L ? 382 : 26}px;top:126px;width:312px;padding:18px 20px;background:#F8F7F9;line-height:1.7;opacity:0;visibility:hidden">${d.spec}</div>
    ${T('M', 31, 748, d.name)}
    ${T('B', 32, 784, d.sub, `color:${BODY}`)}
    <div class="swt big f" data-i="${i}" style="position:absolute;left:32px;top:820px">${d.keys.map((k, j) => `<i class="${j ? '' : 'on'}" data-k="${k}" title="${k}" style="background:${SW[k]}"></i>`).join('')}<span class="fin">${d.keys[0]}</span></div>
    <div class="f" style="position:absolute;right:32px;top:809px;display:flex;gap:8px"><a class="btn sec hov" href="${d.more}">${BL('DETAILS')}</a><a class="btn dk add hov" href="#bag">${BL('ADD TO BAG')}</a></div>
  </div>`; };
const PROOF = [
  { l: 'FINISH', f: '6 HRS', t: 'POLISHED BY HAND', b: 'Buffed by hand for six hours, until it holds the room.', s: 'st' },
  { l: 'CLOTH', f: 'COMO', t: 'SILK WOVEN IN ITALY', b: 'Satin and velvet from one mill on Lake Como.', s: 'sk' },
  { l: 'WARRANTY', f: '25 YRS', t: 'ON EVERY FRAME', b: 'Guaranteed for 25 years. The silk can be re-covered.', s: 'wr' },
];
const LS = [
  { k: 'sera', cat: 'CHAIRS', size: 450, name: 'SERA LOUNGE CHAIR', col: 'SALON COLLECTION', by: 'MIRROR STEEL, DEEP IRIS VELVET', price: '€2,190', life: 'ls-sera4', pos: '50% 56%', tag: '', sw: ['deep', 'iris', 'mist'] },
  { k: 'vela', cat: 'SOFAS', size: 500, name: 'VELA SOFA', col: 'SALON COLLECTION', by: 'PEARL STEEL, LILAC VELVET', price: '€6,480', life: 'ls-vela2', pos: '58% 62%', tag: 'NEW', sw: ['iris', 'deep', 'mist'] },
  { k: 'nube', cat: 'POUFS', size: 430, name: 'NUBE POUF', col: 'SOFT COLLECTION', by: 'DUSK SHOT SILK', price: '€780', life: 'ls-nube3', pos: '50% 66%', tag: 'NEW', sw: ['dusk', 'iris', 'mist'] },
  { k: 'ora', cat: 'CHAIRS', size: 440, name: 'ORA CHAIR', col: 'FIRST COLLECTION', by: 'POLISHED STEEL, IRIS SILK SATIN', price: '€1,240', life: 'ls-ora3', pos: '50% 58%', tag: '', sw: ['iris', 'mist', 'dusk'] },
  { k: 'moda', cat: 'CHAIRS', size: 430, name: 'MODA ARMCHAIR', col: 'SALON COLLECTION', by: 'NOIR STEEL, DUSK VELVET', price: '€2,640', life: 'ls-moda3', pos: '50% 64%', tag: '', sw: ['dusk', 'deep', 'mist'] },
  { k: 'luce', cat: 'LIGHT', size: 380, name: 'LUCE WALL LIGHT', col: 'LIGHT COLLECTION', by: 'POLISHED STEEL', price: '€640', life: 'ls-luce3', pos: '45% 50%', tag: 'NEW', sw: ['chrome', 'pearl', 'noir'] },
];
const book = (x, y) => `<svg class="lbk" width="12" height="16" viewBox="0 0 12 16" style="left:${x}px;top:${y}px;color:#B3B1B7;transition:color .4s"><path d="M1 1h10v14l-5-4-5 4z" fill="none" stroke="currentColor" stroke-width="1"/></svg>`;
// sentence case for copy written in capitals: each sentence opens with a capital, and the proper names keep theirs
const sentc = (t) => t.toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(como|atrio|europe|italy|ora|vela|sera|nube|luce|tondo|forma|anfora|moda)\b/g, (w) => w[0].toUpperCase() + w.slice(1));
const lsCard = (c, i) => `<div class="lc hov" data-i="${i}" style="left:${i * 478}px;top:0;width:474px;height:672px">
  <div style="left:0;top:0;width:474px;height:672px;background:#ECEAEE"></div>
  <img class="lcut" src="${CUT(c.k)}" style="left:${237 - c.size / 2}px;top:${250 - c.size / 2}px;width:${c.size}px;height:${c.size}px">
  <div class="lph" style="left:0;top:0;width:474px;height:520px;overflow:hidden;opacity:0"><img src="${PH(c.life)}" style="left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${c.pos}"><i style="left:0;top:0;width:100%;height:90px;background:linear-gradient(180deg,rgba(24,23,26,.38),rgba(24,23,26,0))"></i></div>
  ${c.tag ? T('S ltag', 28, 26, c.tag, `color:${LILD};transition:color .4s`) : ''}${book(434, 24)}
  ${T('T', 28, 546, c.name)}${T('S', 28, 574, c.col, `color:${MUT}`)}${T('S', 28, 592, c.by, `color:${MUT}`)}${T('S', 346, 592, c.price, 'width:100px;text-align:right')}
  <div class="lsw f" style="position:absolute;left:28px;top:630px;display:flex;gap:6px;align-items:center;opacity:0">${c.sw.map((k) => `<i style="display:block;width:14px;height:14px;background:${SILK[k] || SW[k]}"></i>`).join('')}<span class="S" style="color:${MUT};margin-left:4px">+4</span></div>
</div>`;
const LSY = 1460, T1Y = 2360, PANEL0 = 2970;
scene('strip', 11.85, 18.9, `<div id="strip" style="z-index:3;left:0;top:0;width:1440px;height:3400px">
  ${card(0)}${card(1)}
  <div class="mk" style="left:32px;top:962px;width:1400px;height:60px"><div class="D ln" id="n3h" style="left:0;top:3px;font-size:53px">CHAIRS THAT STAY</div></div>
  ${PROOF.map((q, i) => `<div class="n3t" style="left:${32 + i * 464}px;top:1088px;width:448px;height:340px"><div class="grain-in"></div>
    ${T('S', 24, 24, `0${i + 1}`, `color:${MUT}`)}${T('S', 60, 24, q.l, `color:${MUT}`)}<canvas class="n3c" id="n3c${i}" style="left:282px;top:8px;width:156px;height:156px"></canvas>
    <div class="mk" style="left:23px;top:210px;width:400px;height:46px"><div class="H ln n3f" style="left:0;top:2px">${q.f}</div></div>
    ${T('S', 24, 272, q.t, `font-size:14px;font-weight:600;letter-spacing:.06em;color:${INK}`)}${T('B', 24, 296, q.b, `width:380px;font-weight:400;color:${MUT}`)}</div>`).join('')}
  <div id="ls" style="left:0;top:${LSY}px;width:1440px;height:900px">
    <div style="left:var(--vx);top:0;width:var(--vw);height:900px;background:#F6F5F9"></div>
    <div class="H" id="lsH" style="left:28px;top:76px">${[...'LIVED IN.'].map((c) => `<span style="opacity:0">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</div>
    <div id="lsTabs" class="S f" style="position:absolute;left:820px;top:96px;width:588px;display:flex;justify-content:flex-end;gap:30px">${['ALL', 'CHAIRS', 'SOFAS', 'POUFS', 'LIGHT'].map((s, i) => `<span class="hov" data-c="${s}" style="transition:color .35s;color:${i ? MUT : INK}"><em style="font-style:normal">${i ? '' : '— '}</em>${s}</span>`).join('')}</div>
    <div id="lsRow" class="hov" style="left:4px;top:156px;width:1432px;height:672px;overflow:hidden"><div id="lsTrack" style="left:0;top:0;width:${LS.length * 478}px;height:672px">${LS.map(lsCard).join('')}</div></div>
  </div>
  ${T('S eb', 32, T1Y + 128, '<i></i>MATERIALS')}
  ${'' /* the two paragraphs stack in the right column and start where the heading ends: the first just under the baseline of
     NOTHING ELSE. (T1Y + 322), the second one blank line (20px) below the first (six lines, 117px) */}
  ${[0, 1].map((i) => `<div class="mk" style="left:32px;top:${T1Y + 162 + i * 84}px;width:1000px;height:92px"><div class="D ln t1h" style="left:0;top:4px">${['THREE MATERIALS.', 'NOTHING ELSE.'][i]}</div></div>`).join('')}
  ${T('B l', 1138, T1Y + 330, 'We work with steel, silk and velvet only, and one colour, iris. Each is chosen for how it ages and how it holds the light, not how it looks on day one. The steel is bent cold and polished by hand until it carries the room in it.', `width:270px;color:${BODY}`, 't1c')}${T('B l', 1138, T1Y + 467, 'The silk and the velvet come from one mill on Lake Como, dyed in small lots, so every piece in a room matches the next. Three materials, used well, last a lifetime.', `width:270px;color:${BODY}`, 't1c2')}
</div>`);

/* ======================================================================================================
   06 MATERIALS (Mara): full-bleed close-up of the material, and in the centre a studio photograph of the pieces made in it,
   whole and uncropped (Blender, Cycles: tools/matshot.py), standing in the lower half so the copy runs over the wall above them;
   panel over panel cut on one line
   ====================================================================================================== */
const MAT = [
  ['STEEL', 'mt-steel', 'brightness(.46) contrast(1.15)', 'ONE TUBE OF STEEL,|BENT ONCE,|POLISHED SIX HOURS.',
    'Every frame begins as a single length of stainless steel. It is bent cold, in one pass, so the line never breaks and no joint ever shows.',
    'Then it is polished by hand through nine grades of compound, until it holds a reflection like still water. The light in your room becomes part of the chair.',
    'Mirror, pearl or noir. Stainless, so it lives indoors or out. A soft, dry cloth is all it asks for.'],
  ['SILK', 'mt-silk-lilac', 'brightness(.56) saturate(.8)', 'SILK SATIN,|WOVEN SLOWLY|ON LAKE COMO.',
    'Our satin comes from a family mill on the shore of Lake Como, woven on looms that run at half the usual speed so the thread is never strained.',
    'It is dyed in small lots the colour of iris. Every lot is a little different, and every chair carries the number of its own.',
    'Laid over natural latex, never foam. It softens and takes on a quiet sheen with every year it is sat in.'],
  ['VELVET', 'mt-velvet-lilac', 'brightness(.52) saturate(.55)', 'SILK VELVET|WITH A DEEP,|QUIET PILE.',
    'A cut pile of pure silk, dense enough to hold its shape and soft enough to change tone as you walk past it.',
    'Dyed in two depths of iris: lilac for the light rooms, deep iris for the evening ones. It wears in, never out.',
    'Brush it with the pile now and then. It never needs more than that.'],
];
/* each material as an editorial spread over its own close-up: a deck in the display face at the top left, three short
   paragraphs in the body face at the top right and along the foot, and in the middle the pieces living in it, photographed
   in a real place (Blender, Cycles: tools/envshot.py), not on a card */
const PCOL = '#E9E7EE';
scene('mat', 16.3, 21.7, MAT.map(([k, bg, f, deck, p1, p2, p3], i) => `<div class="mp" style="z-index:${7 + i};left:var(--vx);top:900px;width:var(--vw);height:0;overflow:hidden">
  <div class="mpi" style="left:calc(-1 * var(--vx));top:-900px;width:1440px;height:900px">
    <img class="mpb" src="${PH(bg)}" style="left:var(--vx);top:calc(var(--vy) - 100px);width:var(--vw);height:calc(var(--vh) + 200px);object-fit:cover;filter:${f}">
    <div style="left:var(--vx);top:var(--vy);width:var(--vw);height:var(--vh);background:linear-gradient(90deg,rgba(22,21,25,.5),rgba(22,21,25,.12) 30%,rgba(22,21,25,0) 40%,rgba(22,21,25,0) 60%,rgba(22,21,25,.12) 70%,rgba(22,21,25,.5))"></div>
    <div class="mpd" style="left:495px;top:150px;width:450px;height:675px;background:#413F44"></div>
    ${i === 2 ? `<div class="mpin" style="left:495px;top:150px;width:450px;height:675px;overflow:hidden"><img src="img/env/env-velvet.webp?v=${IV}" style="left:0;top:0;width:1200px;height:1800px;transform-origin:0 0;transform:scale(.375)"></div>
    <img class="mpv" src="${CUT('a-velaIn')}&r=3" style="left:0;top:0;width:360px;height:300px;transform-origin:0 0;opacity:0">`
    : `<img class="mpin" src="img/env/env-${k.toLowerCase()}.webp?v=${IV}" style="left:495px;top:150px;width:450px;height:675px;object-fit:cover">`}
    ${T('S mpl', 32, 150, `0${i + 1} — ${k}`, `color:${CREAM}`)}
    ${T('M mpl', 30, 176, deck.split('|').join('<br>'), `color:${CREAM};width:440px`)}
    ${T('B mpl', 985, 152, p1, `color:${PCOL};width:360px`)}
    ${T('B mpl', 32, 735, p2, `color:${PCOL};width:400px`)}
    ${T('B mpl', 985, 735, p3, `color:${PCOL};width:360px`)}
  </div></div>`).join(''));

/* ======================================================================================================
   07 ARCHIVE (Gufram grid + Soft Space drift) and the product view
   ====================================================================================================== */
const INFO = {
  ora: { name: 'ORA CHAIR', sub: 'STEEL · SILK', price: '€1,240', size: '78 × 58 × 56', mat: 'STEEL, SILK', views: ['ora', 'oraCh', 'oraNoir', 'oraSide'], story: 'AN OVAL BACK ON FOUR SLIM LEGS. THE FRAME IS ONE TUBE OF STAINLESS STEEL, BENT AND MIRROR-POLISHED BY HAND, JOINED WITHOUT A SCREW IN SIGHT. THE SEAT AND BACK ARE SILK SATIN OVER NATURAL LATEX, SO IT STAYS COMFORTABLE THROUGH A LONG DINNER.' },
  sera: { name: 'SERA LOUNGE CHAIR', sub: 'STEEL · VELVET', price: '€2,190', size: '74 × 70 × 78', mat: 'STEEL, VELVET', views: ['sera', 'seraCh'], story: 'A LOW, DEEP SEAT FOR LONG EVENINGS. A MIRROR-STEEL FRAME CARRIES A BUTTONED BACK AND A WIDE SEAT IN DEEP IRIS SILK VELVET THAT DARKENS AS YOU WALK ROUND IT.' },
  vela: { name: 'VELA SOFA', sub: 'STEEL · VELVET', price: '€6,480', size: '82 × 236 × 96', mat: 'STEEL, VELVET', views: ['vela'], story: 'ONE LONG CURVE THAT HOLDS A ROOM TOGETHER. LILAC SILK VELVET ON A PEARL-STEEL BASE, WITH A SEAT DEEP ENOUGH TO TUCK YOUR FEET UNDER YOU.' },
  nube: { name: 'NUBE POUF', sub: 'SHOT SILK', price: '€780', size: '42 × 64 × 64', mat: 'SILK', views: ['nube'], story: 'A SOFT, PLEATED CLOUD IN DUSK SHOT SILK. THE WEAVE TURNS FROM GREY TO IRIS AS THE LIGHT MOVES ACROSS IT.' },
  luce: { name: 'LUCE WALL LIGHT', sub: 'STEEL', price: '€640', size: '34 × 22 × 28', mat: 'STEEL', views: ['luce'], story: 'A SMALL POLISHED SHADE ON A STEEL ARM. IT THROWS A SOFT POOL DOWN THE WALL AND KEEPS THE BULB OUT OF SIGHT.' },
  tondo: { name: 'TONDO TABLE', sub: 'STEEL · MARBLE', price: '€2,850', size: '40 × 90 × 90', mat: 'STEEL, MARBLE', views: ['tondo'], story: 'A ROUND TOP OF PALE MARBLE ON A STEEL RIBBON. LOW ENOUGH FOR A BOOK AND A CUP, WIDE ENOUGH FOR FOUR.' },
  forma: { name: 'FORMA STOOL', sub: 'STEEL', price: '€560', size: '46 × 34 × 34', mat: 'STEEL', views: ['forma'], story: 'BENT RODS AND A ROUND SEAT, ALL IN MIRROR STEEL. A STOOL, A SIDE TABLE OR A PLACE FOR A LAMP.' },
  anfora: { name: 'ANFORA VESSEL', sub: 'STEEL', price: '€420', size: '38 × 20 × 20', mat: 'STEEL', views: ['anfora'], story: 'A TALL VESSEL SPUN FROM ONE SHEET OF PEARL STEEL. IT HOLDS A FEW STEMS, OR NOTHING AT ALL.' },
  moda: { name: 'MODA ARMCHAIR', sub: 'STEEL · VELVET', price: '€2,640', size: '80 × 76 × 82', mat: 'STEEL, VELVET', views: ['moda'], story: 'A SQUARE, QUIET ARMCHAIR ON NOIR STEEL LEGS, IN DUSK SILK VELVET. MADE FOR READING.' },
};
const ORDER = ['ora', 'sera', 'vela', 'nube', 'moda', 'tondo', 'forma', 'anfora', 'luce'];
const KEYOF = (s) => s.replace(/(Noir|Side|Ch|Fin)$/, '');
const GRID = [['sera', 'luce', 'ora', 'forma', 'moda', 'tondo', 'oraCh', 'nube', 'vela'], ['oraNoir', 'anfora', 'vela', 'moda', 'seraCh', 'ora', 'luce', 'tondo', 'nube'], ['nube', 'oraSide', 'tondo', 'seraCh', 'forma', 'vela', 'anfora', 'oraNoir', 'ora'], ['anfora', 'oraCh', 'forma', 'luce', 'sera', 'nube', 'oraSide', 'vela', 'moda']];
// the columns move as one, so every row's line runs straight across the grid
// the cells use their own stills (img/cut/a-*), rendered with a softer, lighter shadow (_stills.html SOFT; ?only=a- re-renders them)
const VIN = [135, 718, 1290, 1075];   // the window of env-velvet (1200 x 1800 px) the hand-off cell's still a-velaIn shows (360 x 300: the sofa ~189 px, like the other pieces)
const OFF = [-70, 40, -150, -20], DRIFT = [110, 240, 50, 180], AR0 = 21.4;
scene('arch', 20.9, 24.6, `
  <div id="agrid" style="z-index:3;left:0;top:0;width:1440px;height:900px">${GRID.map((col, c) => `<div class="acol" style="left:${c * 360}px;top:0;width:360px;height:900px">${col.map((k, r) => `<div class="ac hov" data-k="${k}" style="left:0;top:${(r - 1) * 300}px;width:360px;height:300px"><i class="hr" style="right:0;top:0;width:1px;height:300px;background:#D8D6DC;transform-origin:0 0"></i><i class="hb" style="left:0;bottom:0;width:360px;height:1px;background:#D8D6DC;transform-origin:0 0"></i><img src="${c === 1 && r === 2 ? CUT('a-velaIn') + '&r=3' : CUT('a-' + k) + '&s=2'}" data-ins="${c === 1 && r === 2 ? '86,102' : '70,40'}" style="left:0;top:0;width:360px;height:300px;object-fit:contain"></div>`).join('')}</div>`).join('')}</div>
  <div id="atop" style="z-index:3;left:var(--vx);top:var(--vy);width:var(--vw);height:calc(64px - var(--vy));background:#F9F8FB;border-bottom:1px solid #D8D6DC;opacity:0"></div>
  <div id="ahead" style="display:none"></div>
  <div id="atag" class="S" style="z-index:3;left:0;top:0;padding:8px 12px;border-radius:16px;background:#F9F8FB;white-space:nowrap;opacity:0"></div>
  <div id="asw" class="S f" style="position:absolute;z-index:3;left:616px;top:842px;display:flex;padding:3px;border-radius:20px;background:#F9F8FB;opacity:0"><a class="hov" href="#top" style="display:block;padding:8px 16px;border-radius:17px">◎ SPACE</a><span class="hov" style="display:block;padding:8px 16px;border-radius:17px;background:${INK};color:${CREAM}">▦ GRID</span></div>
  <div id="pv" style="z-index:8;left:0;top:0;width:1440px;height:900px;visibility:hidden">
    <div id="pvL" style="left:var(--vx);top:64px;width:calc(930px - var(--vx));height:calc(var(--vy) + var(--vh) - 64px);background:#EAE9ED"></div>
    <div id="pvThumbs" style="left:24px;top:200px;width:110px;height:520px"></div>
    <a class="S hov" id="pvUp" style="left:465px;top:84px;width:110px;text-align:center;font-size:16px">↑</a><a class="S hov" id="pvDn" style="left:465px;top:850px;width:110px;text-align:center;font-size:16px">↓</a>
    <img id="pvBig" src="" style="left:200px;top:120px;width:660px;height:660px;object-fit:contain">
    <div id="pvR" style="left:930px;top:64px;width:calc(510px - var(--vx));height:calc(var(--vy) + var(--vh) - 64px);background:${INK}"></div>
    <div id="pvC" style="left:0;top:0;width:1440px;height:900px">
      ${T('M', 964, 90, '', `color:${CREAM}`, 'pvName')}${T('S', 966, 140, '', `color:${MUTD}`, 'pvSub')}
      <div class="swt f" id="pvSw" style="position:absolute;left:966px;top:318px">${['chrome', 'pearl', 'noir', 'smoke'].map((k, i) => `<i style="background:${SW[k]};width:22px;height:22px;border-radius:50%;${i ? '' : 'outline:1px solid #F1F0F4;outline-offset:3px'}"></i>`).join('')}</div>
      ${T('B', 966, 372, '', 'color:#DAD8DF;width:420px', 'pvStory')}
      ${T('S', 966, 772, '', `color:${MUT}`, 'pvF1')}${T('S', 1110, 772, '', `color:${MUT}`, 'pvF2')}${T('S', 1240, 772, '', `color:${MUT}`, 'pvF3')}
      <a class="btn cr add" href="#bag" style="left:966px;top:826px;width:442px">${BL('ADD TO BAG')}</a>
      <a class="S hov" id="pvX" style="left:1288px;top:130px;width:120px;text-align:right;color:${CREAM}">CLOSE ×</a>
    </div>
  </div>`);

/* ======================================================================================================
   08 COME AND SIT (OTTO's close) and the footer
   ====================================================================================================== */
/* the close: one light from above. A pool on the floor around the chair's feet, brightest just in front of them, its rim
   wavering a little like real light on a real floor; a faint column of light rising behind the chair; everything else
   falls away, unevenly, into a dark that is darkest at the top. Computed per pixel once (never animated), dithered. */
const FLOOR = `<canvas id="cfloor" style="z-index:4;left:var(--vx);top:var(--vy);width:var(--vw);height:var(--vh);opacity:0"></canvas><div id="cwash" style="display:none"></div>`;
function drawPool() {
  const cv = E('cfloor'), w = Math.round(Math.min(1200, VW)), h = Math.round(w * VH / VW); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), id = x.createImageData(w, h), d = id.data, k = VW / w;
  const lo = [12, 11, 14], hi = [236, 234, 241];   // the brightest is a soft pearl, never paper white
  // a little low-frequency wobble for the rim, from a few sines: fixed, so the light never moves
  const wob = (a) => 1 + .055 * Math.sin(a * 3 + .7) + .035 * Math.sin(a * 5 - 1.3) + .02 * Math.sin(a * 9 + 2.1);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const sx = VX + i * k, sy = VY + j * k;
    // the pool: an ellipse on the floor centred just behind the feet, its hot core pushed toward the front
    const dx = (sx - 720) / 560, dy = (sy - 772) / 172, r = Math.hypot(dx, dy) / wob(Math.atan2(dy, dx));
    // a gaussian body with a long, faint tail, so the pool melts into the dark instead of stopping at a rim
    const core = Math.exp(-r * r * 2.2), body = Math.exp(-r * r * .95), halo = Math.exp(-r * 1.6) * .2, front = Math.exp(-Math.pow(Math.hypot((sx - 720) / 330, (sy - 805) / 110), 2) * 1.6);
    let I = .56 * body * (1 - .3 * Math.max(0, -dy)) + .28 * core + .14 * front + halo;
    // the column of light behind the chair, rising and thinning into the dark top
    const up = Math.max(0, 772 - sy), col = Math.exp(-Math.pow((sx - 720) / (300 + up * .22), 2)) * Math.exp(-up / 330) * .2;
    // a whisper of light thrown across the floor toward the edges, so the floor is felt, never seen
    const fl = sy > 640 ? Math.exp(-Math.pow((sx - 720) / 900, 2)) * Math.min(1, (sy - 640) / 260) * .045 : 0;
    I = Math.min(1, I + col + fl);
    const t = Math.min(1, Math.pow(I, 1.2) * (1 - .16 * Math.pow(I, 2)) / .9);   // filmic: a slow toe, a long soft shoulder
    // still grain, strongest in the light and its edge, where the pool meets the dark (drawn once: it never moves)
    const n = (rnd() + rnd() - 1) * (3 + 13 * t * (1.2 - t)), o = (j * w + i) * 4;
    d[o] = lo[0] + (hi[0] - lo[0]) * t + n; d[o + 1] = lo[1] + (hi[1] - lo[1]) * t + n; d[o + 2] = lo[2] + (hi[2] - lo[2]) * t + n; d[o + 3] = 255;
  }
  x.putImageData(id, 0, 0); cv._vw = VW; cv._vh = VH;
}
scene('close', 23.3, TOTAL + 1, `
  <canvas id="rev" class="full" style="z-index:4"></canvas>
  <div id="cwall" class="full" style="z-index:4;background:#0E0D10;opacity:0"></div>
  ${FLOOR}
  <div class="mk" style="z-index:6;left:0;top:112px;width:1440px;height:92px"><div class="D ln" id="cD" style="left:0;top:4px;width:1440px;text-align:center;color:${CREAM}">COME AND SIT.</div></div>
  ${[['HAND MADE IN COMO', 32, 'left'], ['STEEL, SILK, VELVET', 300, 'left'], ['FREE DELIVERY IN EUROPE', 900, 'right'], ['BOOK A VISIT →', 1168, 'right']].map(([l, x, a], i) => `<${i === 3 ? 'a href="#foot"' : 'div'} class="S cf" style="z-index:6;left:${x}px;top:500px;width:240px;text-align:${a};color:${CREAM};opacity:0">${l}</${i === 3 ? 'a' : 'div'}>`).join('')}
  ${T('S', 0, 852, 'THE HOUSE IN COMO IS OPEN THURSDAY TO SUNDAY', `z-index:6;width:1440px;text-align:center;color:${INK};opacity:0`, 'cB')}
  <div id="foot" style="z-index:9;left:0;top:0;width:1440px;height:900px">
    <div style="left:var(--vx);top:var(--vy);width:var(--vw);height:calc(var(--vh) + 40px);background:${INK}"></div>
    ${T('S', 32, 112, 'NEW PIECES, TWICE A YEAR', `color:${MUT}`)}
    <input class="M" id="mail" placeholder="YOUR EMAIL*" style="left:32px;top:132px;width:1300px;height:44px;background:none;border:0;outline:0;color:${CREAM};font-family:inherit;text-transform:uppercase">
    <i style="left:32px;top:186px;width:1376px;height:1px;background:#454348"></i><a class="S" href="#foot" style="left:1380px;top:146px;color:${CREAM}">→</a>
    ${[['VISIT', 'COMO HOUSE<br>VIA BORGOVICO 12<br>THU–SUN, 10–18'], ['SHOP', 'CHAIRS<br>SOFAS<br>POUFS<br>LIGHT'], ['HOUSE', 'THE MAKING<br>MATERIALS<br>JOURNAL<br>TRADE'], ['FOLLOW', 'INSTAGRAM<br>PINTEREST<br>NEWSLETTER']].map(([h, b], i) => T('S', 32 + i * 260, 236, h, `color:${MUT}`) + T('S', 32 + i * 260, 258, b, `color:${CREAM};line-height:1.55`)).join('')}
    <div class="f" style="position:absolute;left:28px;top:556px;display:flex;align-items:flex-end;gap:34px;color:${CREAM}"><span style="display:flex;align-items:flex-end;height:228px;margin-bottom:6px">${DOOR_MARK(318).replace('<path ', `<path id="fdl" d="M9.5 92.4V27A17.5 22 0 0 1 44.5 27V92.4Z" fill="${LIL}" style="transform-box:fill-box;transform-origin:0 50%;transform:scaleX(0)"/><path `)}</span><div class="X" id="fwm" style="overflow:hidden;height:270px;display:flex;align-items:flex-end">${[...'ATRIO'].map((c) => `<span class="fw" style="display:inline-block">${c}</span>`).join('')}</div></div>
    ${T('S', 32, 868, '© 2026 ATRIO · PRIVACY · TERMS', `color:${MUT}`)}${T('S', 1108, 868, 'MADE BY HAND IN COMO, ITALY', `color:${MUT};width:300px;text-align:right`)}
  </div>`);

/* ======================================================================================================
   behaviour
   ====================================================================================================== */
const E = (id) => document.getElementById(id);
let time = 0, su = 0, U = 0, introT = 0, ready = false, pvOpen = false;
const PT = { x: innerWidth / 2, y: innerHeight / 2, sx: 0, sy: 0, nx: 0, ny: 0, cx: innerWidth / 2, cy: innerHeight / 2, on: false };
addEventListener('pointermove', (e) => { PT.x = e.clientX; PT.y = e.clientY; PT.nx = e.clientX / W * 2 - 1; PT.ny = e.clientY / H * 2 - 1; if (!PT.on) { PT.on = true; cur.classList.add('on'); } });
document.addEventListener('pointerover', (e) => cur.classList.toggle('big', !!e.target.closest('a,.hov,.chip,.swt i,.plus')));

const lenis = new Lenis({ lerp: .09, wheelMultiplier: .9 });
lenis.stop();
const goTo = (h) => { if (GO[h] == null) return; if (pvOpen) closePV(); lenis.scrollTo(rOf(GO[h]) * H, { duration: Math.min(3.2, 1.2 + Math.abs(GO[h] - U) * .12), force: true }); };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault();
  const h = a.getAttribute('href');
  if (h === '#bag') { if (a.classList.contains('add')) bagAdd(); return; }
  goTo(h);
});
let bag = 0; const bagN = E('bagN');
function bagAdd() { bag++; bagN.textContent = bag; gsap.fromTo(bagN, { scale: 1.6 }, { scale: 1, duration: .7, ease: 'elastic.out(1,.45)' }); }

/* ---------- fit ---------- */
let rv = null;
function fit() {
  W = root.clientWidth || innerWidth; H = innerHeight; S = Math.min(W / 1440, H / 900); DPR = Math.min(devicePixelRatio || 1, 2);
  VW = W / S; VH = H / S; VX = (1440 - VW) / 2; VY = (900 - VH) / 2;
  { const cw = Math.max(VW, VH * ROOM.a); ROOM_Z = ZD + DOOR_A + ROOM.P - ROOM.H * 900 / (cw / ROOM.a); }   // where the room photo covers the window
  if (SPACE) { walkBuild(); roomxFit(); }
  const st = root.style; st.setProperty('--s', S); st.setProperty('--vx', VX + 'px'); st.setProperty('--vy', VY + 'px'); st.setProperty('--vw', VW + 'px'); st.setProperty('--vh', VH + 'px');
  R.setSize(Math.round(W * DPR), Math.round(H * DPR), false);
  if (SPACE) { const sp = E('spIn'); sp.style.width = W + 'px'; sp.style.height = H + 'px'; sp.style.transform = `scale(${1 / S})`; sp.style.setProperty('--pw', W + 'px'); }
  E('spacer').style.height = (rOf(TOTAL) + 1) * H + 'px';
  if (hw) { hw.cam.fov = 2 * Math.atan(VH / 2 / 900) * 180 / Math.PI; hw.cam.aspect = W / H; hw.cam.updateProjectionMatrix(); }
  if (keyV) { const [kw, kh] = RV ? RVG[RV].kv : [420, 206]; keyV.size(kw * S * DPR, kh * S * DPR); }
  chV.forEach((v) => v.size(720 * S * DPR, 720 * S * DPR));
  n3V.forEach((v) => v.size(156 * S * DPR, 156 * S * DPR));
  if (rv) rv.size();
  tabsMeasured = false; NAVI = null;
}
addEventListener('resize', () => { fit(); lenis.resize(); });

/* ======================================================================================================
   hero
   ====================================================================================================== */
let hw = null, capCode = SPACE ? PIECES[0][1].toUpperCase() : 'ORA';
const HN = { logo: false, left: false, right: false, room: false };   // what the door is doing behind the nav
const OPEN = 30 * Math.PI / 180, OPEN_F = 94 * Math.PI / 180;   // the door opens only a little: the home opens out of the gap. In the field it opens right back, and you walk through
const v3 = new THREE.Vector3();
const proj = (x, y, z, cam) => { v3.set(x, y, z).project(cam); return toStage((v3.x * .5 + .5) * W, (-v3.y * .5 + .5) * H); };
function setCaps(code, label) {   // label: the name to show, for a piece of the space (code is then that name)
  if (code === capCode) return; capCode = code;
  $$('#capRow i').forEach((c, i) => { gsap.killTweensOf(c); gsap.timeline({ delay: i * .05 }).to(c, { rotateX: 90, duration: .11, ease: 'power2.in' }).add(() => { c.textContent = code[i] || ''; }).to(c, { rotateX: 0, duration: .24, ease: 'power3.out' }); });
  E('capName').textContent = (label || NAMES[code]) + ' · SCROLL TO ENTER';
}
/* ---------- the space: the opening field (the default, ?hv=space) ----------
   gufram.it's rhythm on the door's paper: one box with perspective 1000 px in window pixels; every layer is a window-wide 4 x 3
   grid holding ONE piece in one cell; layers stand 220 px apart and only ever move along z, so a piece grows straight out of
   its cell, most of the field stays near the middle and nothing scatters. At the top it drifts toward you on its own (120 px a
   second) and loops, endlessly. The scroll carries you in (SP.K px a screen): through PRE screens of it the field streams on as at
   the top, then only the pieces already in view go on: none comes new out of the distance, so the field has passed you by the time the door is large. No shadows:
   the pieces are cut-out renders. Hover a piece and its name tag draws out of a hairline beside the pointer. */
const SP = { GAP: -220, MAX: 1000, K: 1450, DK: 900, UR: .5, DRIFT: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 120, D: 0, items: [], mx: -1, my: -1, cur: null };
const spWrap = gsap.utils.wrap((PIECES.length - 2) * SP.GAP, SP.MAX);
function spaceBuild() {
  SP.items = $$('#spaceW .pn').map((pn, i) => {
    const im = pn.querySelector('img'), it = { name: PIECES[i][1], sub: PIECES[i][2], pn, im, z: -1e9, zs: null, os: null, on: true, mask: null };
    // a 48 x 48 alpha map, so the tag answers to the piece itself and not to the empty corners of its box
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data, m = new Uint8Array(48 * 48); for (let k = 0; k < m.length; k++) m[k] = d[k * 4 + 3]; it.mask = m; };
    if (im.complete && im.naturalWidth) mk(); else im.addEventListener('load', mk, { once: true });
    return it;
  });
  const tag = E('tag');
  addEventListener('pointermove', (e) => { SP.mx = e.clientX; SP.my = e.clientY; tag.style.transform = `translate(${SP.mx}px,${SP.my}px)`; tag.classList.toggle('r', SP.mx > innerWidth * .62); }, { passive: true });
  document.addEventListener('pointerleave', () => { SP.mx = -1; });
}
function spaceUpdate(u, dt) {
  const w = E('spaceW'), live = u < 2.3;
  css(w, { visibility: live ? 'visible' : 'hidden', opacity: out3(seg(introT, .08, .7)).toFixed(3) });
  if (!live) { spaceTag(null); return null; }
  SP.D += SP.DRIFT * (1 - seg(u, 0, .25)) * dt;   // the drift: whole at the top, gone once you have scrolled in a little
  const sp = SP.K * Math.min(su, PRE), s = SP.K * u + SP.DK * (u < SP.UR ? u * u / (2 * SP.UR) : u - SP.UR / 2), cands = [];   // sp: the stretch, where the field streams on as at the top; s: from there to the door
  for (let i = 0; i < SP.items.length; i++) {
    // z0: where the layer would be at the end of the stretch; it fades in over its first 300 px past -2000 there and is never dimmed again.
    // A layer still hidden in the distance then stays hidden as you go on; one that has passed your eye is gone
    const it = SP.items[i], z0 = spWrap(i * SP.GAP + SP.D + sp + 150), z = z0 + s, o0 = clamp((z0 + 2000) / 300), vis = o0 > 0 && z < SP.MAX;
    const o = o0 > 0 ? lerp(o0, 1, seg(u, 0, .25)) : 0;   // one still fading in when the stretch ends finishes arriving, never rides on pale
    if (vis !== it.on) { it.on = vis; it.pn.style.visibility = vis ? '' : 'hidden'; }
    it.z = z; if (!vis) continue;
    const zs = z.toFixed(2); if (zs !== it.zs) { it.zs = zs; it.pn.style.transform = `translate3d(-50%,-50%,${zs}px)`; }   // fractional: whole pixels made the drift step 0, 2, 1 px a frame at 120 Hz and the pieces shook
    const os = o.toFixed(3); if (os !== it.os) { it.os = os; it.pn.style.opacity = os; }
    if (z > -900 && z < 520 && o > .9) cands.push(it);
  }
  // the keys at the foot name the nearest piece that stands whole in the window
  let near = null; cands.sort((a, b) => b.z - a.z);
  for (const it of cands) { const r = it.im.getBoundingClientRect(); if (r.left > 0 && r.right < W && r.top > 56 && r.bottom < H - 110) { near = it; break; } }
  spaceTag(u < 1.2 ? spaceHit() : null);
  return near;
}
// the piece under the pointer: the nearest one whose own pixels (not its box) are there
function spaceHit() {
  if (SP.mx < 0) return null; let best = null;
  for (const it of SP.items) {
    if (!it.on || !it.mask || it.z < -1700 || it.z > 860 || (best && it.z <= best.z)) continue;
    const r = it.im.getBoundingClientRect();
    if (SP.mx < r.left || SP.mx > r.right || SP.my < r.top || SP.my > r.bottom) continue;
    const a = Math.min(47, ((SP.mx - r.left) / r.width * 48) | 0), b = Math.min(47, ((SP.my - r.top) / r.height * 48) | 0);
    if (it.mask[b * 48 + a] > 90) best = it;
  }
  return best;
}
function spaceTag(it) {
  if (it === SP.cur) return; SP.cur = it; const tag = E('tag');
  tag.classList.remove('on'); if (!it) return;
  E('tagT').textContent = it.name; E('tagS').textContent = it.sub;
  $('.ul', tag).style.width = E('tagT').parentElement.offsetWidth + 'px';
  void tag.offsetWidth; tag.classList.add('on');
}
function heroUpdate(u, dt) {
  const t = seg(u, 0, 3.4), sg = SPACE ? walkS(u) : 0, cz = SPACE ? ZD + DOOR_A - walkD(sg) : camZ(t), spD = ZD + DOOR_A - cz, cam = hw.cam, spNear = SPACE ? spaceUpdate(u, dt) : null;
  const tilt = SPACE ? 1 - seg(sg, WALK.sw0 - .3, WALK.sw0) : 1 - seg(t, .5, .66);   // the pointer's lean goes before the door opens, so the room stays square to you
  cam.position.set(0, SPACE ? walkY(sg) : 0, -cz); cam.rotation.set(-PT.sy * .035 * tilt, -PT.sx * .05 * tilt, 0); cam.updateMatrixWorld();
  let near = null;
  hw.items.forEach((it, i) => {
    const st = Math.min(.022, .5 / hw.items.length), k = out3(seg(introT, i * st, .5 + i * st)), z = it.z + (1 - k) * 1900, d = z - cz;   // the fly-in on load, staggered so the last piece too has arrived when it ends
    let o = clamp((hw.fade - d) / hw.ramp) * clamp((d - 110) / 220) * k; const p = it.p;
    if (hw.edgeFade && d > 0) { const a = it.z0 / d; o *= fadeAt([720 + it.x * 900 / d, 450 + it.y * 900 / d, it.fw0 * a, it.fh0 * a]); }   // fades only once mostly out of the window
    p.visible = o > .004; if (it.sh) { it.sh.visible = p.visible; it.sh.material.opacity = o; it.sh.position.z = -z; }
    if (!p.visible) return;
    if (it.orb) { const q = it.orb, an = q.a + time * .022; it.x = q.rx * Math.cos(an) * it.k; it.y = (q.cy - 450 - q.ry * Math.sin(an)) * it.k; }
    p.position.set(it.x, -it.y + (it.still ? 0 : Math.sin(time * .5 + it.ph) * 9), -z);
    if (!it.flat) p.rotation.y = it.ry + (it.still ? 0 : Math.sin(time * .21 + it.ph) * .09 + cz * .00003);   // a photo never turns: it would show as a card
    p.setOpacity(o);
    if (d > 300 && o > .35) { const [sx, sy] = proj(it.x, -it.y, -z, cam); if (sx > 0 && sx < 1440 && sy > 0 && sy < 900 && (!near || d < near.d)) near = { d, code: it.code }; }
  });
  // the wall and floor open out from the frame to the window's edges once the door is large (t .452 - .482)
  let WE, WV;
  if (SPACE) {
    // the wall opens out of the frame with its edge travelling evenly across the screen to just past the window's edges (not
    // grown in the world, where the door's own growth would make it burst open); once whole it simply stays round the door
    const g = io(seg(sg, WALK.sw0, WALK.sw1)), k = 900 / Math.max(spD, 1), top = DOOR.Y + DOOR.H / 2;
    if (g <= 0) { WE = WV = 0; } else if (g >= 1 || spD < 60) { WE = Math.max(WALL_E[0], (VW / 2 + 90) / k - DOOR.W / 2); WV = Math.max(WALL_E[1], (VH / 2 + 90) / k - top); }
    else { WE = Math.max(0, lerp(DOOR.W / 2 * k, VW / 2 + 90, g) / k - DOOR.W / 2); WV = Math.max(0, lerp(top * k, VH / 2 + 90, g) / k - top); }
  } else { const wg = io(seg(t, WALL_T[0], WALL_T[1])); WE = wg * WALL_E[0]; WV = wg * WALL_E[1]; }
  hw.setWall(WE, WV);
  // the door opens a little (t .62 - .74); then the home opens out of the gap to fill the window (t .74 - .9)
  const open = SPACE ? io(seg(sg, WALK.sw1, WALK.so1)) : io(seg(t, .62, FIELDCAM ? .78 : .74)), rv = SPACE ? (u >= WALK.ue ? 1 : 0) : FIELDCAM ? (t >= .9 ? 1 : 0) : io(seg(t, .74, .9)), a = open * (SPACE ? WALK.open : FIELDCAM ? OPEN_F : OPEN);   // space: the door swings open while you walk on   // it swings in, away from us
  /* the field: the door comes out of the distance last, small (a third of the size it would have in its place), turns solid
     while still small, and grows at a steady rate until it stands in its place: it travels in toward you from far beyond it,
     a little faster than you move at first, then with you. Its size against where it stands: a factor eased from .3 to 1 */
  let away = 0;
  if (SPACE) { away = DOOR_A; hw.setDoorAway(away); hw.dk = io(clamp(sg / .15)); hw.setDoorFade(hw.dk); }   // it comes out of the distance, small, as the pieces thin out
  else if (hw.doorIn) { const [d0, d1, d2, f0, f1] = hw.doorIn, d = ZD - cz, g = io(seg(u, d0, d2)), f = Math.pow(f0, 1 - g) * Math.pow(f1, g); away = u < d2 ? d / f - d : DOOR_A;
    hw.setDoorAway(away); hw.dk = io(seg(u, d0, d1)); hw.setDoorFade(hw.dk); } else hw.dk = 1;
  // the door behind the nav: the logo turns vivid iris as the dark door and its wall come up behind it, the links go light once
  // they cover them
  { const [l, tp] = proj(-DOOR.W / 2 - WE, DOOR.Y + DOOR.H / 2 + WV, -ZD - away, cam), [r] = proj(DOOR.W / 2 + WE, DOOR.Y - DOOR.H / 2, -ZD - away, cam);
    const out = SPACE ? spD > 0 : t < .82;
    HN.logo = out && l < 700 && r > 740 && tp < VY + 46; HN.left = out && l < VX + 300; HN.right = out && r > VX + VW - 300; HN.room = !out; }
  hw.hinge.rotation.y = a; if (FIELDCAM) hw.setLeafDim(1 - .45 * open, 1 - .9 * open);
  hw.setGlow(SPACE ? 1 - seg(open, 0, .12) : 1 - seg(t, .62, .65));   // the light under the door goes as the door opens and the room itself shows
  hw.door.visible = rv < 1;
  // the home: under the canvas, seen through the opening, while the door opens; then over it, from exactly what the open door
  // shows of it (the opening, less the leaf) out to the whole window, the leaf's side last
  const hr = E('hroom');
  if (FIELDCAM) {
    /* the field: the room is a real space behind the door. Its photo stands ROOM.P back, as large as the room it shows (the
       chair the size it would be beside the door), on a dark interior; you see it through the doorway as the door swings back,
       move through the opening, and arrive where it fills the window. Under the canvas until then, so the frame, the wall and
       the leaf cover it as solid things; the photo's edges melt into the dark room until it fills the window */
    const hin = E('hroomIn');
    if (open > 0 && u < 3.64) {
      if (SPACE) spaceRoom(hr, hin, rv, cam);
      else if (rv < 1) {
        const w = ROOM.H * ROOM.a / 2, h = ROOM.H / 2, [x0, y0] = proj(-w, h, -ZD - away - ROOM.P, cam), [x1, y1] = proj(w, -h, -ZD - away - ROOM.P, cam);
        const f = (18 * (1 - seg(t, .8, .9))).toFixed(2);
        const m = (d) => `linear-gradient(${d},transparent 0%,#000 ${f}%,#000 ${100 - f}%,transparent 100%)`, mk = f === '0' ? 'none' : `${m('90deg')},${m('180deg')}`;
        css(hr, { visibility: 'visible', zIndex: '2', clipPath: 'none', background: ROOM.bg });
        css(hin, { position: 'absolute', left: (x0 - VX).toFixed(1) + 'px', top: (y0 - VY).toFixed(1) + 'px', width: (x1 - x0).toFixed(1) + 'px', height: (y1 - y0).toFixed(1) + 'px', transform: 'none',
          maskImage: mk, webkitMaskImage: mk, maskComposite: 'intersect', webkitMaskComposite: 'source-in' });
      } else {
        css(hr, { visibility: 'visible', zIndex: '6', clipPath: 'none', background: ROOM.bg });
        css(hin, { position: 'absolute', left: '0px', top: '0px', width: '100%', height: '100%', transform: 'none', maskImage: 'none', webkitMaskImage: 'none' });
      }
    } else css(hr, { visibility: 'hidden' });
  } else if (open > 0 && u < 3.64) {
    const yb = DOOR.Y - DOOR.H / 2, yt = yb + DOOR.OH, xs = DOOR.OW / 2;
    let c = [[-xs, yt], [xs, yt], [xs, yb], [-xs, yb]].map(([x, y]) => proj(x, y, -ZD, cam));
    if (rv > 0) {
      // the opening at the back of the frame, and the leaf's free edge (front or back face, whichever lies further right)
      const o = [[-xs, yt], [xs, yt], [xs, yb], [-xs, yb]].map(([x, y]) => proj(x, y, -ZD - 30, cam));
      const ca = Math.cos(a), sa = Math.sin(a), edge = (y) => [11, -11].map((zl) => proj(-xs + DOOR.OW * ca + zl * sa, y, -ZD - DOOR.OW * sa + zl * ca, cam)).reduce((m, p) => (p[0] > m[0] ? p : m));
      const seen = [...o, edge(yb), edge(yt)], full = [[VX, VY], [VX + VW, VY], [VX + VW, VY + VH], [VX, VY + VH], [VX, VY + VH], [VX, VY]];
      c = seen.map((p, i) => [lerp(p[0], full[i][0], rv), lerp(p[1], full[i][1], rv)]);
    }
    css(hr, { visibility: 'visible', zIndex: rv > 0 ? '6' : '2', clipPath: rv >= 1 ? 'none' : `polygon(${c.map(([x, y]) => `${(x - VX).toFixed(1)}px ${(y - VY).toFixed(1)}px`).join(',')})` });
    css(E('hroomIn'), { transform: `scale(${(1.16 - .16 * seg(t, .62, 1)).toFixed(4)})` });
  } else css(hr, { visibility: 'hidden' });
  // light spilling onto the space around the frame
  const dd = Math.max(30, ZD + away - cz), k = 900 / dd, [dx, dy] = proj(0, DOOR.Y, -ZD - away, cam), FW = 470 * k, FH = 900 * k;
  css(E('spill'), { left: dx - FW * 1.5 + 'px', top: dy - FH * 1.1 + 'px', width: FW * 3 + 'px', height: FH * 2.2 + 'px', opacity: String((introT > 0 ? 1 : 0) * hw.dk * (FIELDCAM ? 1 - open : 1)), background: `radial-gradient(ellipse at 50% 50%,rgba(255,255,255,${(.8 * open + .3).toFixed(3)}),rgba(255,255,255,0) 60%)` });
  // UI, key caps
  const ui = clamp(1 - (t - .36) / .12) * seg(introT, .55, .95);
  css(E('hui'), { opacity: ui.toFixed(3), visibility: ui > 0 ? 'visible' : 'hidden' });
  if (ui > 0) { if (SPACE) { if (spNear) setCaps(spNear.name.toUpperCase(), spNear.name.toUpperCase()); } else setCaps(near ? near.code : capCode); }
  // inside: the headline rises; it leaves as section 02 arrives
  const head = seg(t, .9, 1), hx = seg(u, 3.56, 3.8);
  css(E('hshade'), { opacity: (head * (1 - seg(u, 3.75, 4.2))).toFixed(3) });
  const hh = E('hhead');
  css(hh, { visibility: head > 0 && hx < 1 ? 'visible' : 'hidden', opacity: (1 - hx).toFixed(3), filter: hx > 0 ? `blur(${(hx * 10).toFixed(2)}px)` : 'none', transform: `translateY(${(-60 * hx).toFixed(1)}px)` });
  $$('.ln', hh).forEach((l, i) => css(l, { transform: `translateY(${((1 - out3(seg(t, .92 + i * .025, .985 + i * .01))) * 105).toFixed(2)}%)`, opacity: HH === 'm' ? String(1 - seg(u, 3.52, 3.63)) : '' }));
  if (HCUT) {
    // the cut-out shows only while the hero photo itself is up, and copies its frame (transform, clip) and the shade's strength
    const on = E('hroom').style.visibility === 'visible' && head > 0 && u < 3.64;
    css(E('hcut'), { visibility: on ? 'visible' : 'hidden', clipPath: E('hroom').style.clipPath || 'none' });
    if (on) { css(E('hcutIn'), { transform: E('hroomIn').style.transform || 'none', transformOrigin: E('hroomIn').style.transformOrigin || '' }); css(E('hcutSh'), { opacity: E('hshade').style.opacity || '0' }); }
  }
  $$('.hc', hh).forEach((l) => css(l, { opacity: seg(t, .96, 1).toFixed(3) }));
}

/* ======================================================================================================
   rooms
   ====================================================================================================== */
let room = 0, tabsMeasured = false, keyV = null; const TAB = [], UL = { x: 0, w: 60 }, keyP = [];
function measureTabs() { $$('#rtabs .tab').forEach((el, j) => { TAB[j] = { x: 32 + el.offsetLeft, w: el.offsetWidth }; }); UL.x = TAB[room].x; UL.w = TAB[room].w; tabsMeasured = true; }
function keyPiece(j) {
  if (!keyP[j]) { const r = ROOMS[j], p = piece(r.k, r.o); pose(p, -0.62, r.pitch ?? .17); p.userData.ry = p.rotation.y; p.visible = false; keyV.scene.add(p); keyP[j] = p; }
  return keyP[j];
}
let hoverT = 0;
function setRoom(j) {
  if (j === room || !tabsMeasured || RV === 'e') return; room = j; const r = ROOMS[j];
  if (RV) setRoomV(j); else {
  $$('#rtabs .tab').forEach((el, i) => { el.style.color = i === j ? INK : MUT; });
  gsap.to(UL, { x: TAB[j].x, w: TAB[j].w, duration: .4, ease: 'expo.out' });
  // the next room rises in from the bottom, its top first (slight parallax), a thin pale line on the edge
  const rph = E('rph'), el = document.createElement('div');
  el.className = 'rl'; el.style.cssText = 'left:0;top:406px;width:904px;height:0;overflow:hidden';
  el.innerHTML = `<img src="${PH(r.img)}" style="left:0;top:0;width:904px;height:406px;object-fit:cover;object-position:${r.pos}"><i style="left:0;top:0;width:904px;height:1px;background:${CREAM}"></i>`;
  rph.insertBefore(el, E('rglow'));
  const img = el.firstChild, st = { w: 0 };
  gsap.to(st, { w: 1, duration: .62, ease: 'power3.inOut', onUpdate() { const y = 406 * (1 - st.w); el.style.top = y + 'px'; el.style.height = 406 * st.w + 'px'; img.style.top = (-y * .22) + 'px'; },
    onComplete() { el.style.cssText = 'left:0;top:0;width:100%;height:100%;overflow:hidden'; img.style.cssText = `left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${r.pos}`; el.lastChild.remove(); $$('.rl', rph).forEach((o) => { if (o !== el && o.parentNode) o.remove(); }); } });
  }
  // the key piece sinks out, the next one rises in; the words change with it
  const kv = E('kv'), sw = $$('#rcard .rsw');
  gsap.killTweensOf([kv, ...sw]);
  gsap.timeline({ delay: .15 })
    .to(kv, { y: 26, opacity: 0, duration: .22, ease: 'power2.in' })
    .to(sw, { y: -8, opacity: 0, duration: .18, ease: 'power2.in' }, '<')
    .add(() => { keyP.forEach((p) => p && (p.visible = false)); keyPiece(j).visible = true; E('rname').textContent = r.name; E('rfin').textContent = r.fin; E('rprice').textContent = r.price; E('rcnt').textContent = `01 / ${String(r.c).padStart(2, '0')}`; E('rctat').textContent = r.cta; })
    .fromTo(kv, { y: -26, opacity: 0 }, { y: 0, opacity: 1, duration: .55, ease: 'expo.out' })
    .fromTo(sw, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'expo.out', stagger: .03 }, '<');
}
$$('#rtabs .tab').forEach((el) => {
  const j = +el.dataset.j;
  el.addEventListener('click', () => setRoom(j));
  el.addEventListener('mouseenter', () => { clearTimeout(hoverT); hoverT = setTimeout(() => setRoom(j), 130); });
  el.addEventListener('mouseleave', () => clearTimeout(hoverT));
});
$$('.rs').forEach((el) => el.addEventListener('click', () => setRoom(+el.dataset.j)));
function roomsUpdate(u) {
  if (RV) return roomsUpdateV(u);
  if (!tabsMeasured) measureTabs();
  const rph = E('rph'), a = io(seg(u, 3.72, 4.3)), pe = io(seg(u, 5.86, 6.34));
  // the room from the door shrinks into the wide frame (FLIP), and at the end into one grey dot
  let x = lerp(VX, 32, a), y = lerp(VY, 406, a), w = lerp(VW, 904, a), h = lerp(VH, 406, a);
  if (pe > 0) { x = lerp(32, 713, pe); y = lerp(406, 445, pe); w = lerp(904, 14, pe); h = lerp(406, 14, pe); }
  css(rph, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: pe > .6 ? `${(seg(pe, .6, 1) * 7).toFixed(2)}px` : '0px' });
  const base = $('.rl img', rph); if (base && room === 0) css(base, { objectPosition: `50% ${lerp(50, 0, a).toFixed(2)}%`,   // settles with the top kept, so her head is never cut; the crop falls at the floor
    opacity: String(1 - seg(u, 6.1, 6.3)) });
  else $$('.rl', rph).forEach((l) => css(l, { opacity: String(1 - seg(u, 6.1, 6.3)) }));
  css(E('rglow'), { opacity: (.14 * (1 - a)).toFixed(3) });
  const e = seg(u, 5.8, 6.1), ex = (o) => ({ opacity: (o * (1 - e)).toFixed(3), transform: `translateY(${(-30 * e).toFixed(1)}px)` });
  css(E('rlab'), ex(seg(u, 4.05, 4.35)));
  $$('#rst .ln').forEach((l, i) => css(l, { transform: `translateY(${((1 - out3(seg(u, 4.1 + i * .1, 4.5 + i * .1))) * 110 + e * -140).toFixed(2)}%)` }));
  $$('#rst .shp').forEach((s, i) => { const k = out3(seg(u, 4.3 + i * .12, 4.7 + i * .12)); css(s, { transform: `scale(${k.toFixed(4)})`, opacity: k.toFixed(3) }); });
  $$('#rtabs .tab').forEach((el, j) => { const k = out3(seg(u, 4.38 + j * .05, 4.7 + j * .05)); css(el, { opacity: (k * (1 - e)).toFixed(3), transform: `translateY(${(14 * (1 - k) - 30 * e).toFixed(1)}px)` }); });
  css(E('rhl'), { transform: `scaleX(${out3(seg(u, 4.32, 4.8)).toFixed(4)})`, opacity: String(1 - e) });
  css(E('rul'), { left: UL.x + 'px', width: UL.w + 'px', transform: `translateY(${(-30 * e).toFixed(1)}px) scaleX(${out3(seg(u, 4.6, 4.9)).toFixed(4)})`, opacity: String(1 - e) });
  css(E('rall'), ex(seg(u, 4.5, 4.8)));
  const cin = out3(seg(u, 4.2, 4.8)), cout = io(seg(u, 5.8, 6.15));
  css(E('rcard'), { transform: `translateX(${((1 - cin) * 560 + cout * 560).toFixed(1)}px)` });
  const live = u > 4.6 && u < 5.85; css(E('rtabs'), { pointerEvents: live ? 'auto' : 'none' });
  $$('#rtabs .tab').forEach((t) => css(t, { pointerEvents: live ? 'auto' : 'none' }));
  css(E('rcta'), { pointerEvents: live ? 'auto' : 'none' }); css(E('rall'), { pointerEvents: live ? 'auto' : 'none' });
}

/* E · List: the hero's photo lands as the first card; then the list runs up at the page's own speed past the row in the middle */
/* The row's words never move. Each sits in a window (.wp) that slides across it while the words slide back the same distance,
   so only the edge travels: a word is wiped on from the left and wiped off to the right (a half-shown word draws back to the
   left). A new room's words are set in their own place while hidden, so nothing slides between places. Timed, not scrubbed */
const ROW = { j: -1, last: 0 };
function wipe(box, show, before, delay) {
  const wp = $('.wp', box), sp = $('.wp > span', box); gsap.killTweensOf([wp, sp]);
  const x = gsap.getProperty(wp, 'xPercent'), tl = gsap.timeline({ delay });
  if (Math.abs(x) < 100) { const to = x < -1 ? -101 : 101; tl.to(wp, { xPercent: to, duration: .34, ease: 'power2.in' }, 0).to(sp, { xPercent: -to, duration: .34, ease: 'power2.in' }, 0); }
  if (!show) return;
  tl.add(() => { before(); gsap.set(wp, { xPercent: -101 }); gsap.set(sp, { xPercent: 101 }); })
    .to(wp, { xPercent: 0, duration: .85, ease: 'expo.out' }).to(sp, { xPercent: 0, duration: .85, ease: 'expo.out' }, '<');
}
function rowTo(j) {
  if (j === ROW.j) return; ROW.j = j; if (j >= 0) ROW.last = j;
  const L = ROWL[Math.max(0, j)], r = ROOMS[Math.max(0, j)];
  [['rnm', RNM[Math.max(0, j)], (b) => { b.style.left = L.n + 'px'; }], ['rtg', `${r.c} PIECES`, (b) => { b.style.left = L.p + 'px'; }], ['rkp', r.name, (b) => { b.style.right = (1440 - L.c) + 'px'; }]]
    .forEach(([id, t, put], i) => { const box = E(id); wipe(box, j >= 0, () => { put(box); $('.wp > span', box).textContent = t; }, i * .07); });
}
if (RV === 'e') { gsap.set($$('#rrow .wp'), { xPercent: -101 }); gsap.set($$('#rrow .wp > span'), { xPercent: 101 }); }
function roomsUpdateE(u) {
  const a = io(seg(u, 3.72, 4.3)), e = seg(u, 5.8, 6.1), pe = io(seg(u, 5.86, 6.34)), fade = String(1 - seg(u, 6.1, 6.3)), live = u > 4.32 && u < 5.82, px = (v) => v.toFixed(2) + 'px';
  const Y = clamp((rOf0(u) - rOf0(CE_U0)) * 900, 0, CE_MAX), rects = [];
  let act = ROW.last, best = 1e9;
  CE.forEach((c, j) => {
    const el = E(j ? 'rc' + j : 'rph');
    let x = c.x, y = c.y - Y, w = c.w, h = c.h, op = j ? seg(u, 4.08, 4.3) : 1, rad = 0;
    if (j === 0 && a < 1) { x = lerp(VX, c.x, a); y = lerp(VY, c.y, a); w = lerp(VW, c.w, a); h = lerp(VH, c.h, a); }
    if (j === CL && pe > 0) { x = lerp(c.x, 713, pe); y = lerp(c.y - CE_MAX, 445, pe); w = lerp(c.w, 14, pe); h = lerp(c.h, 14, pe); rad = seg(pe, .6, 1) * 7; }
    else if (j < CL) op *= 1 - e;
    css(el, { left: px(x), top: px(y), width: px(w), height: px(h), opacity: op.toFixed(3), borderRadius: px(rad), pointerEvents: live ? 'auto' : 'none' });
    if (op > .01 && y < VY + VH && y + h > VY) rects.push({ x, y, w, h, el });
    const d = Math.abs(y + h / 2 - 450); if (y < 450 && y + h > 450 && d < best) { best = d; act = j; }
  });
  const base = $('.rl img', E('rph')); if (base) { const [fx, fy] = foc(0).split(' ').map(parseFloat); css(base, { objectPosition: `${lerp(50, fx, a).toFixed(2)}% ${lerp(50, fy, a).toFixed(2)}%` }); }
  $$('.rc .rl').forEach((l) => css(l, { opacity: fade }));
  css(E('rglow'), { opacity: (.14 * (1 - a)).toFixed(3) });
  RPR.on = rects.length > 0; RPR.list = rects; if (rects[0]) Object.assign(RPR, rects[0]);
  rowTo(u > 4.28 && u < 5.8 ? act : -1);
  // the statement, in white over the photo while it shrinks (as pda.archi does over its first picture)
  // its lines are wiped on from the left one after another (scrubbed), and fade as the photo leaves them; they never move
  css(E('rhd'), { opacity: (1 - seg(u, 3.94, 4.06)).toFixed(3) });
  $$('#rhd .wp').forEach((w, i) => { const k = 101 * (1 - out3(seg(u, 3.73 + i * .03, 3.86 + i * .03))); css(w, { transform: `translateX(${(-k).toFixed(2)}%)` }); css(w.firstChild, { transform: `translateX(${k.toFixed(2)}%)` }); });
  // the row: the line draws out from the middle as the card lands, the words come up after it
  const lk = out3(seg(u, 4.16, 4.6));
  css(E('rln'), { transform: `scaleX(${lk.toFixed(4)})`, opacity: String(1 - e) });
  const ay = CE[CL].y + CE[CL].h - 16 - Y; css(E('rall'), { top: px(ay), opacity: (seg(u, 4.3, 4.5) * (1 - e)).toFixed(3), pointerEvents: live ? 'auto' : 'none' });
}
/* the liquid hover, after the chairs' liquid arrival: a wave runs down the photo and a ring runs out from the pointer, the way
   the chair's legs wriggle and its rings run out, then it settles. One small WebGL canvas, laid over the card under the pointer;
   moving the pointer stirs it again. Plain photo the rest of the time */
/* a card is only 'under' a nav link where its photo is dark there: a bright window in a photo keeps the link dark */
const LUM = new WeakMap();
function lumGrid(img) {
  let g = LUM.get(img); if (g) return g; if (!img.naturalWidth) return null;
  const n = 24, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data, a = new Float32Array(n * n); for (let i = 0; i < n * n; i++) a[i] = (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255;
  LUM.set(img, (g = { n, a })); return g;
}
function darkUnder(r, x0, x1, sy) {
  const img = $('.rl img', r.el), g = img && lumGrid(img); if (!g) return true;
  const ia = img.naturalWidth / img.naturalHeight, [ox, oy] = (img.style.objectPosition || '50% 50%').split(' ').map((v) => parseFloat(v) / 100);
  const a = Math.max(x0, r.x), b = Math.min(x1, r.x + r.w); let sum = 0;
  for (let k = 0; k < 3; k++) {
    const sx = a + (b - a) * (k + .5) / 3; let uu, vv;
    if (r.w / r.h > ia) { const dh = r.w / ia; uu = (sx - r.x) / r.w; vv = (sy - r.y + (dh - r.h) * oy) / dh; } else { const dw = r.h * ia; uu = (sx - r.x + (dw - r.w) * ox) / dw; vv = (sy - r.y) / r.h; }
    sum += g.a[Math.min(g.n - 1, Math.max(0, Math.floor(vv * g.n))) * g.n + Math.min(g.n - 1, Math.max(0, Math.floor(uu * g.n)))];
  }
  return sum / 3 < .56;
}
const FLU = { el: null, k: 0, en: 0, hov: false, mx: .5, my: .5, lx: 0, ly: 0, tex: new Map() };
function fluSetup() {
  const cv = document.createElement('canvas'); cv.className = 'flu';
  const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, premultipliedAlpha: false, antialias: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const U = { uT: { value: null }, uK: { value: 0 }, uTime: { value: 0 }, uM: { value: new THREE.Vector2(.5, .5) }, uA: { value: 1 }, uC: { value: new THREE.Vector4(1, 1, 0, 0) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: U, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }',
    fragmentShader: `uniform sampler2D uT; uniform float uK, uTime, uA; uniform vec2 uM; uniform vec4 uC; varying vec2 vUv;
      void main() {
        vec2 p = vUv, d = (p - uM) * vec2(uA, 1.); float r = length(d);
        vec2 o = vec2(sin(p.y * 8. + uTime * 3.2) * .016 + sin(p.y * 21. - uTime * 2.4) * .005, cos(p.x * 6.5 + uTime * 2.8) * .012 + sin(p.x * 17. + uTime * 2.1) * .004) * uK;
        float ring = sin(r * 34. - uTime * 6.5) * exp(-r * 2.6);
        o += (r > 1e-4 ? d / r : vec2(0.)) * ring * .028 * uK / vec2(uA, 1.);
        p = clamp(uM + (p - uM) * (1. - .035 * uK) + o, 0., 1.);
        gl_FragColor = texture2D(uT, vec2(p.x * uC.x + uC.z, p.y * uC.y + uC.w));
      }` }));
  const sc = new THREE.Scene(); sc.add(m);
  Object.assign(FLU, { cv, r, U, sc, cam: new THREE.OrthographicCamera(-.5, .5, .5, -.5, -1, 1) });
}
function fluOn(el, e) {
  if (!FLU.r) fluSetup();
  const img = $('.rl img', el) || $('img.fx', el); if (!img || !img.naturalWidth) return;
  let t = FLU.tex.get(img.src);
  if (!t) {   // the photo redrawn at most 2048 on its long side: the GPU gets a texture of a known size, sharp at the largest card on a 2x screen
    const k = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; FLU.tex.set(img.src, t);
  }
  const w = el.offsetWidth, h = el.offsetHeight, ca = w / h, ia = img.naturalWidth / img.naturalHeight, [ox, oy] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  const fh = ca > ia ? 1 : ca / ia, fv = ca > ia ? ia / ca : 1;
  FLU.U.uT.value = t; FLU.U.uA.value = ca; FLU.U.uC.value.set(fh, fv, (1 - fh) * ox, (1 - fv) * (1 - oy));
  FLU.r.setPixelRatio(1); FLU.r.setSize(Math.round(w * S * DPR), Math.round(h * S * DPR), false);
  if (FLU.cv.parentNode !== el) el.insertBefore(FLU.cv, el.querySelector('#rglow'));
  FLU.el = el; FLU.hov = true; FLU.en = Math.max(FLU.en, 1); fluMove(e);
}
function fluMove(e) { if (!FLU.el) return; const b = FLU.el.getBoundingClientRect(); const mx = (e.clientX - b.left) / b.width, my = 1 - (e.clientY - b.top) / b.height;
  const sp = Math.hypot(e.clientX - FLU.lx, e.clientY - FLU.ly); FLU.lx = e.clientX; FLU.ly = e.clientY; if (FLU.hov && sp < 200) FLU.en = Math.min(1.15, FLU.en + sp * .0035); FLU.mx = mx; FLU.my = my; }
function fluTick(dt) {
  if (!FLU.el) return;
  FLU.en *= Math.exp(-dt * 1.15);   // stirred, it settles in about two seconds, like the chair
  const tgt = FLU.hov ? Math.min(1, .3 + FLU.en) : 0;   // a slow flow while the pointer rests, stirred harder as it moves
  FLU.k += (tgt - FLU.k) * (1 - Math.exp(-dt * (tgt > FLU.k ? 7 : 3.2)));
  const m = FLU.U.uM.value; m.x += (FLU.mx - m.x) * .12; m.y += (FLU.my - m.y) * .12;
  if (!FLU.hov && FLU.k < .004) { FLU.cv.style.opacity = '0'; FLU.cv.remove(); FLU.el = null; return; }
  FLU.cv.style.opacity = '1'; FLU.U.uK.value = FLU.k; FLU.U.uTime.value = time; FLU.r.render(FLU.sc, FLU.cam);
}
window.__flu = FLU;
$$('.rc').forEach((el) => {
  el.addEventListener('pointerenter', (e) => { fluOn(el, e); cur.classList.add('big'); });
  el.addEventListener('pointermove', fluMove);
  el.addEventListener('pointerleave', () => { if (FLU.el === el) FLU.hov = false; cur.classList.remove('big'); });
});

/* the variants (?rooms=a|b|c) */
const RPR = { on: false, x: 0, y: 0, w: 0, h: 0 };   // where the room photo lies, for the nav and the pointer over it
const RAIL = { o0: 1, o1: 0, o2: 0, o3: 0, o4: 0 }, RUL = { y: 0 };
function setRoomV(j) {
  if (RV === 'b') {   // the rail: the open room closes as the next one opens, one ease for all, so the five always fill the row
    const t = {}; ROOMS.forEach((_, k) => { t['o' + k] = k === j ? 1 : 0; });
    gsap.to(RAIL, { ...t, duration: .8, ease: 'power3.inOut', overwrite: true });
    $$('#rtabs [id^=rpl]').forEach((el, k) => { el.style.color = k === j ? INK : MUT; });
    return;
  }
  if (RV === 'd') {   // the chosen room comes to the middle; each strip that changes takes the room that left, in order
    const oth = ROOMS.map((_, k) => k).filter((k) => k !== j);
    $$('.rs').forEach((el, i) => { const k = oth[i]; if (+el.dataset.j === k) return; el.dataset.j = k; riseIn(el, ROOMS[k].img, STF[k], RVG.d.sw, RVG.d.h, $('.rsv', el), .06 + i * .05); swapTx(E('rsl' + i), `0${k + 1} ${ROOMS[k].n}`); });
    swapTx(E('rcl'), `0${j + 1} ${ROOMS[j].n}`);
  } else {
    $$('#rtabs .tab').forEach((el, i) => { el.style.color = i === j ? INK : MUTD; });
    gsap.to(RUL, { y: RVG[RV].row * (j + 1) - 1, duration: .5, ease: 'expo.out', overwrite: true });
  }
  const rph = E('rph'); riseIn(rph, ROOMS[j].img, foc(j), parseFloat(rph.style.width), parseFloat(rph.style.height), E('rglow'));
}
// the next room rises in from the bottom of its frame, its top first, a thin pale line on the edge; older layers go once it is in
function riseIn(box, src, pos, fw, fh, before, delay = 0) {
  const el = document.createElement('div'); el.className = 'rl'; el.style.cssText = `left:0;top:${fh}px;width:${fw}px;height:0;overflow:hidden`;
  el.innerHTML = `<img src="${PH(src)}" style="left:0;top:0;width:${fw}px;height:${fh}px;object-fit:cover;object-position:${pos}"><i style="left:0;top:0;width:${fw}px;height:1px;background:${CREAM}"></i>`;
  box.insertBefore(el, before);
  const img = el.firstChild, st = { w: 0 };
  gsap.to(st, { w: 1, duration: .62, delay, ease: 'power3.inOut', onUpdate() { const y = fh * (1 - st.w); el.style.top = y + 'px'; el.style.height = fh * st.w + 'px'; img.style.top = (-y * .22) + 'px'; },
    onComplete() { el.style.cssText = 'left:0;top:0;width:100%;height:100%;overflow:hidden'; img.style.cssText = `left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:${pos}`; el.lastChild.remove();
      let o = el.previousElementSibling; while (o) { const q = o.previousElementSibling; if (o.classList.contains('rl')) o.remove(); o = q; } } });
}
const swapTx = (box, t) => { const sp = $('span', box); gsap.killTweensOf(sp); gsap.timeline().to(sp, { y: -8, opacity: 0, duration: .18, ease: 'power2.in' }).add(() => { sp.textContent = t; }).fromTo(sp, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'expo.out' }); };
function roomsUpdateV(u) {
  tabsMeasured = true;
  if (RV === 'e') return roomsUpdateE(u);
  const a = io(seg(u, 3.72, 4.3)), pe = io(seg(u, 5.86, 6.34)), e = seg(u, 5.8, 6.1), fade = String(1 - seg(u, 6.1, 6.3)), live = u > 4.6 && u < 5.85;
  const ex = (o) => ({ opacity: (o * (1 - e)).toFixed(3), transform: `translateY(${(-30 * e).toFixed(1)}px)` }), px = (v) => v.toFixed(2) + 'px';
  if (RV === 'b') {
    const g = RVG.b; let xs = g.x0; RPR.on = false;
    ROOMS.forEach((r, j) => {
      const wj = g.cw + (g.ow - g.cw) * RAIL['o' + j], el = E('rp' + j), img = $('img', el);
      let x = xs, y = g.y, w = wj, h = g.h, iw = g.ow, op = 1, tx = 0, rad = 0, oy = parseFloat(foc(j).split(' ')[1]);
      // the first room is the hero's photo: it comes out of the full window into its place on the rail
      if (j === 0 && a < 1) { x = lerp(VX, xs, a); y = lerp(VY, g.y, a); w = lerp(VW, wj, a); h = lerp(VH, g.h, a); iw = lerp(VW, g.ow, a); oy = lerp(50, oy, a); Object.assign(RPR, { on: true, x, y, w, h }); }
      const k = j ? out3(seg(u, 4.22 + j * .05, 4.62 + j * .05)) : 1;   // the others come in from the right once it has landed
      op = k; tx = (1 - k) * 160;
      if (j === room && pe > 0) { x = lerp(xs, 713, pe); y = lerp(g.y, 445, pe); w = lerp(wj, 14, pe); h = lerp(g.h, 14, pe); rad = seg(pe, .6, 1) * 7; }
      else op *= 1 - e;
      css(el, { left: px(x), top: px(y), width: px(w), height: px(h), opacity: op.toFixed(3), transform: tx > .05 ? `translateX(${tx.toFixed(1)}px)` : 'none', borderRadius: px(rad), pointerEvents: live ? 'auto' : 'none' });
      css(img, { left: px((w - iw) / 2), width: px(iw), height: px(j === 0 && a < 1 ? h : g.h), objectPosition: `50% ${oy.toFixed(2)}%`, opacity: fade });
      const kl = out3(seg(u, 4.3 + j * .05, 4.66 + j * .05));
      css(E('rpl' + j), { left: px(xs), opacity: (kl * (1 - e)).toFixed(3), transform: `translate(${tx.toFixed(1)}px,${(10 * (1 - kl) - 30 * e).toFixed(1)}px)` });
      xs += wj + g.gap;
    });
    css(E('rhl'), { transform: `scaleX(${out3(seg(u, 4.32, 4.8)).toFixed(4)})`, opacity: String(1 - e) });
  } else {
    const f = rFrame(), rph = E('rph');
    let x = lerp(VX, f.x, a), y = lerp(VY, f.y, a), w = lerp(VW, f.w, a), h = lerp(VH, f.h, a), rt = f.r * a, rb = 0;
    if (pe > 0) { x = lerp(f.x, 713, pe); y = lerp(f.y, 445, pe); w = lerp(f.w, 14, pe); h = lerp(f.h, 14, pe); const d = seg(pe, .6, 1) * 7; rt = Math.max(lerp(f.r, 7, pe), d); rb = d; }
    css(rph, { left: px(x), top: px(y), width: px(w), height: px(h), borderRadius: `${px(rt)} ${px(rt)} ${px(rb)} ${px(rb)}` });
    Object.assign(RPR, { on: true, x, y, w, h });
    const base = $('.rl img', rph);
    if (base && room === 0) { const [fx, fy] = foc(0).split(' ').map(parseFloat); css(base, { objectPosition: `${lerp(50, fx, a).toFixed(2)}% ${lerp(50, fy, a).toFixed(2)}%`, opacity: fade }); }
    else $$('.rl', rph).forEach((l) => css(l, { opacity: fade }));
    css(E('rglow'), { opacity: (.14 * (1 - a)).toFixed(3) });
    if (RV === 'd') {
      const g = RVG.d;
      g.sx.forEach((sx, i) => { const k = out3(seg(u, 4.24 + (i % 2 ? 0 : .06) + (i > 1 ? .02 : 0), 4.66 + (i % 2 ? 0 : .06))), dx = (i < 2 ? -1 : 1) * (1 - k) * 70;
        css(E('rs' + i), { opacity: (k * (1 - e)).toFixed(3), transform: Math.abs(dx) > .05 ? `translateX(${dx.toFixed(1)}px)` : 'none', pointerEvents: live ? 'auto' : 'none' });
        const kl = out3(seg(u, 4.36 + i * .04, 4.7 + i * .04)); css(E('rsl' + i), { opacity: (kl * (1 - e)).toFixed(3), transform: `translate(${dx.toFixed(1)}px,${(10 * (1 - kl) - 30 * e).toFixed(1)}px)` }); });
      const kc = out3(seg(u, 4.3, 4.62)); css(E('rcl'), { opacity: (kc * (1 - e)).toFixed(3), transform: `translateY(${(10 * (1 - kc) - 30 * e).toFixed(1)}px)` });
      css(E('rhl'), { transform: `scaleX(${out3(seg(u, 4.32, 4.8)).toFixed(4)})`, opacity: String(1 - e) });
    } else {
    // the index: row by row, up from below
    $$('#rtabs .tab').forEach((el, j) => { const k = out3(seg(u, 4.32 + j * .06, 4.68 + j * .06)); css(el, { opacity: (k * (1 - e)).toFixed(3), transform: `translateY(${(18 * (1 - k) - 30 * e).toFixed(1)}px)`, pointerEvents: live ? 'auto' : 'none' }); });
    const kz = out3(seg(u, 4.56, 4.92)); css(E('rhlz'), { opacity: (kz * (1 - e)).toFixed(3), transform: `translateY(${(18 * (1 - kz) - 30 * e).toFixed(1)}px)` });
    css(E('rul'), { transform: `translateY(${(RUL.y || RVG[RV].row - 1) - 30 * e}px) scaleX(${out3(seg(u, 4.6, 4.9)).toFixed(4)})`, opacity: String(1 - e) });
    }
  }
  css(E('rlab'), ex(seg(u, 4.05, 4.35)));
  $$('#rst .ln').forEach((l, i) => css(l, { transform: `translateY(${((1 - out3(seg(u, 4.1 + i * .08, 4.5 + i * .08))) * 110 + e * -140).toFixed(2)}%)` }));
  css(E('rall'), ex(seg(u, 4.5, 4.8))); if (E('rdesc')) css(E('rdesc'), ex(seg(u, 4.3, 4.62)));
  const cin = out3(seg(u, 4.25, 4.8));
  css(E('rcard'), { opacity: (cin * (1 - e)).toFixed(3), transform: `translateY(${((1 - cin) * 36 - 30 * e).toFixed(1)}px)` });
  css(E('rcta'), { pointerEvents: live ? 'auto' : 'none' }); css(E('rall'), { pointerEvents: live ? 'auto' : 'none' });
}

/* ======================================================================================================
   making
   ====================================================================================================== */
let mkW = null, mkSpin = 0, mkStep = -1, mkOnPool = false;
// yours: the chair and the card share one middle line; cy is the chair's frame, a little above its visible middle
const MKY = { mid: 490, cy: 477 };
const CAP = { el: null, from: '', to: '', cur: '', t0: 0 }, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function capSet(w) { if (w === CAP.to) return; CAP.from = CAP.cur; CAP.to = w; CAP.t0 = time; }
function capTick() {
  const L = Math.max(CAP.from.length, CAP.to.length); let s = '';
  for (let i = 0; i < L; i++) {
    const k = (time - CAP.t0 - i * .045) / .24, a = CAP.from[i] || ' ', b = CAP.to[i] || ' ';
    s += k >= 1 ? b : k <= 0 ? a : (b === ' ' && k > .5 ? ' ' : ABC[(Math.random() * 26) | 0]);
  }
  s = s.replace(/\s+$/, '');
  if (s !== CAP.cur) { CAP.cur = s; CAP.el.textContent = s; }
}
function makingUpdate(u, dt) {
  const o = mkW.ora, cam = mkW.cam;
  const tip = io(seg(u, 7.3, 7.95)), pitch = lerp(Math.PI / 2 - .002, .17, tip);
  let cx = 720, cy = lerp(452, 420, tip), size = lerp(560, 610, tip);
  const mv = io(seg(u, 10.55, 11.05)); cx = lerp(cx, 612, mv); cy = lerp(cy, MKY.cy, mv); size = lerp(size, 620, mv);
  const ex = io(seg(u, 11.78, 12.3)); cx = lerp(cx, 360, ex); cy = lerp(cy, 420, ex); size = lerp(size, 70, ex);
  const sway = Math.sin(time * .32) * .1 * tip * (1 - mv * .6);
  o.rotation.set(0, o.yaw0 + .62 * tip + Math.max(0, u - 7.95) * .07 + sway, 0);
  const [px, py] = toPx(cx, cy);
  frameTo(cam, W * DPR, H * DPR, o.userData.rad, px * DPR, py * DPR, size * S * DPR, pitch, 1);
  o.setBuild(io(seg(u, 8.35, 9.3)), io(seg(u, 9.45, 10.35)), seg(u, 6.6, 6.9) * (1 - seg(u, 9.18, 9.42)));
  mkW.exposure = 1 + ex * 1.4;
  css(gl, { filter: ex > 0 ? `blur(${(ex * 16).toFixed(2)}px)` : 'none', opacity: String(1 - seg(u, 12.22, 12.42)) });
  // the grey dot from 02 splits into the four leg points of the plan
  o.updateMatrixWorld(true);
  const sp = io(seg(u, 6.42, 6.68)), dv = seg(u, 6.3, 6.34) * (1 - seg(u, 6.82, 7.02));
  $$('#mdots .md').forEach((el, i) => {
    let x = 720, y = 452, r = 7;
    if (i < 4) { const w = o.localToWorld(v3.copy(o.tips[i])).project(cam), [sx, sy] = toStage((w.x * .5 + .5) * W, (-w.y * .5 + .5) * H); x = lerp(720, sx, sp); y = lerp(452, sy, sp); r = lerp(7, 3.5, sp); }
    css(el, { left: (x - r).toFixed(1) + 'px', top: (y - r).toFixed(1) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', opacity: (i === 4 ? dv * (1 - seg(sp, 0, .08)) : dv * seg(sp, 0, .08)).toFixed(3) });
  });
  // step bar, side labels, the big caption (changes letter by letter, never with a fade)
  const step = u < 7.3 ? 0 : u < 8.3 ? 1 : u < 9.4 ? 2 : u < 10.5 ? 3 : 4, ui = seg(u, 6.55, 6.85) * (1 - seg(u, 11.75, 12.0));
  if (step !== mkStep) {
    mkStep = step;
    $$('#midx .mxs').forEach((s, i) => { s.classList.toggle('on', i === step); s.classList.toggle('done', i < step); });
    E('mL').textContent = '0' + (step + 1); E('mR').textContent = SIDE[step];
    gsap.fromTo(['#mL', '#mR'], { y: 8 }, { y: 0, duration: .5, ease: 'expo.out' });
    if (E('mkLens')) {
      if (!MKLX) MKLX = $$('#midx .mxs').map((s, i) => i * MXP + (28 + s.querySelector('.mxl').offsetWidth) / 2 - 56);
      gsap.to('#mkLens', { x: MKLX[step], duration: .8, ease: 'expo.out' });
    }
  }
  css(E('midx'), { opacity: ui.toFixed(3), transform: `translateY(${((1 - ui) * -10).toFixed(1)}px) scale(.88)` });
  if (MKV === 'c') {
    const k = io(seg(u, 6.3, 6.68)), ey = mkEdge(u), on = u > 6.29 && ey > -30;
    css(E('mkStage'), { visibility: on ? 'visible' : 'hidden', transform: `translateY(${(ey - 1800).toFixed(1)}px)` });
    css($('#mkStage .mkc-iris'), { transform: `scale(${lerp(14 / 5200, 1, k).toFixed(5)})` });
    // the room comes once the disc fills the window; the pool of light for form and finish, the caption dark on it
    const rm = E('mkRoom'); if (on && u > 6.4 && (rm._vw !== VW || rm._vh !== VH)) mkPaint();
    css(rm, { opacity: seg(u, 6.56, 6.72).toFixed(3) });
    const pool = io(seg(u, 8.05, 8.6)) * (1 - io(seg(u, 10.45, 10.8))); css(E('mkPool'), { opacity: pool.toFixed(3) });
    const op = pool > .5; if (op !== mkOnPool) { mkOnPool = op; E('mcap').classList.toggle('onpool', op); E('mR').classList.toggle('onpool', op); }
  } else if (MKV) { const st = MKV === 'b' ? seg(u, 6.45, 6.85) * (1 - seg(u, 8.2, 8.45)) : seg(u, 6.3, 6.62) * (1 - seg(u, 11.85, 12.25)); css(E('mkStage'), { opacity: st.toFixed(3), visibility: st > 0 ? 'visible' : 'hidden' }); }
  { // the fill runs on with the scroll: each step's stretch of ruler is filled across that step's span of u
    const B = [6.62, 7.3, 8.3, 9.4, 10.5, 11.2], k = B.findIndex((b) => u < b), j = k < 0 ? 5 : Math.max(0, k - 1);
    const f = j >= 5 ? 1 : Math.min(1, (j + seg(u, B[j], B[j + 1])) / 4.0), x = Math.min(MXW, f * MXP * 4);
    css(E('mxf'), { transform: `scaleX(${(x / MXW).toFixed(4)})` }); css(E('mxc'), { transform: `translateX(${x.toFixed(1)}px)` });
    if (E('mkTrail')) { css(E('mkTrail'), { width: (x + 16).toFixed(1) + 'px' }); css(E('mkHead'), { transform: `translateX(${x.toFixed(1)}px)` }); } }
  const so = ui * (1 - seg(u, 10.45, 10.65)); css(E('mL'), { opacity: so.toFixed(3) }); css(E('mR'), { opacity: so.toFixed(3) });
  capSet(u < 6.62 || u > 11.75 ? '' : STEPW[step]); capTick();
  // the statement runs around the plan, each line split by the gap the chair leaves
  const se = seg(u, 7.22, 7.42);
  $$('#mst .ln').forEach((l, i) => { const k = out3(seg(u, 6.62 + (i >> 1) * .05, 6.92 + (i >> 1) * .05)); css(l, { transform: `translateY(${((1 - k) * 130 - se * 140).toFixed(2)}%)` }); });
  css(E('mst'), { visibility: u > 6.6 && se < 1 ? 'visible' : 'hidden' });
  chainUpdate(u, dt);
  // yours: our own configurator
  const pin = out3(seg(u, 10.6, 11.05)), pout = seg(u, 11.75, 12.0), tin = out3(seg(u, 10.8, 11.2));
  css(E('mpanel'), { opacity: (pin * (1 - pout)).toFixed(3), transform: `translate(${(pout * 80).toFixed(1)}px,${((1 - pin) * 40).toFixed(1)}px)`, visibility: pin > 0 && pout < 1 ? 'visible' : 'hidden', pointerEvents: u > 10.9 && u < 11.75 ? 'auto' : 'none' });
  css(E('mtiles'), { opacity: (tin * (1 - pout)).toFixed(3), transform: `translateY(${((1 - tin) * 20).toFixed(1)}px)` });
}
/* the chains' track (the left one; the right is its mirror): a card's middle at height y sits at x(y), out at the window's side in
   the middle and in towards the middle at the top and the bottom, steeper towards the ends as in the reference. Cards are spaced
   along the curve itself, so they lie closer in height where it runs sideways */
const chX = (y) => { const t = clamp((y - 450) / 450, -1.3, 1.3); return CHN.x0 + CHN.C / 2 + CHN.A * Math.pow(t * t, .75); };
const CHT = (() => { const ys = [], xs = [], ss = []; let sum = 0, px = 0, py = 0;
  for (let y = -900, i = 0; y <= 1800; y += 3, i++) { const x = chX(y); if (i) sum += Math.hypot(x - px, y - py); ys.push(y); xs.push(x); ss.push(sum); px = x; py = y; }
  return { ys, xs, ss }; })();
const chS = (y) => { const k = clamp(Math.round((y + 900) / 3), 0, CHT.ss.length - 1); return CHT.ss[k]; };   // arc length at a height
function chAt(sv) {   // the point at an arc length (binary search, then a lerp)
  const ss = CHT.ss; let lo = 0, hi = ss.length - 1;
  if (sv <= ss[0]) return [CHT.xs[0], CHT.ys[0]]; if (sv >= ss[hi]) return [CHT.xs[hi], CHT.ys[hi]];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m] < sv) lo = m; else hi = m; }
  const f = (sv - ss[lo]) / (ss[hi] - ss[lo]); return [lerp(CHT.xs[lo], CHT.xs[hi], f), lerp(CHT.ys[lo], CHT.ys[hi], f)];
}
// the cards in WebGL: each samples its photo as a square (cover), ripples like the rooms' liquid hover (a wave down the photo, and
// a ring out from the pointer when hovered); the fold lens below takes them into the window's top and foot
const CH_VS = `varying vec2 vUv; varying float vY;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vY = -w.y; gl_Position = projectionMatrix * viewMatrix * w; }`;
const CH_FS = `uniform sampler2D uTex; uniform vec4 uCrop; uniform vec2 uM; uniform float uK, uR, uTime, uSeed, uVY, uVH; varying vec2 vUv; varying float vY;
void main() {
  vec2 p = vUv, d = p - uM; float r = length(d), t = uTime + uSeed;
  vec2 o = vec2(sin(p.y * 8. + t * 3.2) * .016 + sin(p.y * 21. - t * 2.4) * .005, cos(p.x * 6.5 + t * 2.8) * .012 + sin(p.x * 17. + t * 2.1) * .004) * uK;
  o += (r > 1e-4 ? d / r : vec2(0.)) * sin(r * 34. - uTime * 6.5) * exp(-r * 2.6) * .028 * uR;
  p = clamp(uM + (p - uM) * (1. - .035 * uK) + o, 0., 1.);
  vec3 c = texture2D(uTex, uCrop.xy + p * uCrop.zw).rgb;
  gl_FragColor = vec4(c, 1.);
}`;
/* the fold, after 6G Studio's hero (read off its own shader): in a band along the window's top and foot (12% of its height) each
   card is pulled into the edge, as if by a magnet. Toward the edge the band shows what lies a little further in, stretched along
   to it, and widened about the window's middle, so a card flares outward as it goes, its red and blue a little apart; what is
   within half the band of the edge is taken in and never shown. At the top it stays faint under the nav, which sits on it */
const FOLD_FS = `uniform sampler2D tMap; uniform float uBand, uTop; varying vec2 vUv;
vec2 lens(vec2 uv, float spread) {
  float d = min(uv.y, 1. - uv.y), t = clamp(1. - d / uBand, 0., 1.), k = t * t * (3. - 2. * t) * spread;
  float x = .5 + (uv.x - .5) / (1. + .3 * k);
  float ds = d < uBand ? uBand - (uBand - d) / (1. + .9 * k) : d;
  return vec2(x, uv.y < .5 ? ds : 1. - ds);
}
void main() {
  vec4 c = texture2D(tMap, vUv);
  float dt = 1. - vUv.y;
  if (min(vUv.y, dt) < uBand) {
    c = texture2D(tMap, lens(vUv, 1.)); vec4 r = texture2D(tMap, lens(vUv, 1.1)), b = texture2D(tMap, lens(vUv, .9));
    c = vec4(r.r, c.g, b.b, max(c.a, max(r.a, b.a)));
    c *= mix(uTop, 1., smoothstep(0., uBand * .55, dt));
  }
  gl_FragColor = c;
}`;
let chEls = null, chW = null;
function chainBuild() {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1440, 0, -900, -10, 10), geo = new THREE.PlaneGeometry(1, 1), an = Math.min(8, R.capabilities.getMaxAnisotropy());
  chEls = $$('#mchain .mcc').map((el) => {
    const img = $('img', el), t = new THREE.Texture(img); t.anisotropy = an; t.needsUpdate = true; R.initTexture(t);
    const ia = img.naturalWidth / img.naturalHeight, crop = ia > 1 ? new THREE.Vector4((1 - 1 / ia) / 2, 0, 1 / ia, 1) : new THREE.Vector4(0, (1 - ia) / 2, 1, ia);
    const s = +el.dataset.s, i = +el.dataset.i, U = { uTex: { value: t }, uCrop: { value: crop }, uM: { value: new THREE.Vector2(.5, .5) }, uK: { value: 0 }, uR: { value: 0 }, uTime: { value: 0 }, uSeed: { value: i * 1.7 + s * .9 }, uVY: { value: 0 }, uVH: { value: 900 } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: CH_VS, fragmentShader: CH_FS, transparent: true, depthTest: false, depthWrite: false }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 100 - i; m.scale.set(CHN.C, CHN.C, 1); scene.add(m);
    const c = { el, s, i, vis: false, m, U, hov: false, en: 0, k: 0, mx: .5, my: .5, lx: 0, ly: 0 };
    // the hover, after the rooms': stirred as the pointer moves, a slow flow while it rests, settling in about two seconds after
    const at = (e) => { const b = el.getBoundingClientRect(); c.mx = (e.clientX - b.left) / b.width; c.my = 1 - (e.clientY - b.top) / b.height; };
    el.addEventListener('pointerenter', (e) => { c.hov = true; c.en = Math.max(c.en, 1); c.lx = e.clientX; c.ly = e.clientY; at(e); c.U.uM.value.set(c.mx, c.my); cur.classList.add('big'); });
    el.addEventListener('pointermove', (e) => { const sp = Math.hypot(e.clientX - c.lx, e.clientY - c.ly); c.lx = e.clientX; c.ly = e.clientY; if (sp < 200) c.en = Math.min(1.15, c.en + sp * .0035); at(e); });
    el.addEventListener('pointerleave', () => { c.hov = false; cur.classList.remove('big'); });
    return c;
  });
  // the frame the cards are drawn into, and the lens that lays it on the window (premultiplied: the cards' own blend leaves it so)
  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), fs = new THREE.Scene(), fc = new THREE.Camera();
  const fold = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tMap: { value: rt.texture }, uBand: { value: .12 }, uTop: { value: .38 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FOLD_FS,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
  fold.frustumCulled = false; fs.add(fold);
  const draw = () => {
    const c = R.domElement; if (rt.width !== c.width || rt.height !== c.height) rt.setSize(c.width, c.height);
    R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.render(fs, fc);
  };
  return { scene, cam, draw, rt, fs, fc };
}
function chainUpdate(u, dt) {
  const on = u > 8.28 && u < 10.6;
  if (on !== CHN.on) { CHN.on = on; css(E('mchain'), { visibility: on ? 'visible' : 'hidden' }); if (!on && chEls) chEls.forEach((c) => { c.vis = false; c.m.visible = false; css(c.el, { visibility: 'hidden' }); }); }
  // how fast the scroll runs (u a second, smoothed): fast, the cards bunch up behind the head and ripple; both settle as it stops
  const vu = (u - CHN.lu) / Math.max(dt, 1e-3); CHN.lu = u; CHN.vel += (clamp(vu, -4, 4) - CHN.vel) * (1 - Math.exp(-dt * 6));
  const av = Math.abs(CHN.vel);
  CHN.sq += (clamp(av * .2, 0, .34) - CHN.sq) * (1 - Math.exp(-dt * (av * .2 > CHN.sq ? 5 : 2.4)));
  CHN.fl = (CHN.fl || 0) + (clamp(av * .55, 0, .6) - (CHN.fl || 0)) * (1 - Math.exp(-dt * (av * .55 > (CHN.fl || 0) ? 6 : 1.8)));
  if (!on || !chW) return;
  css(E('mchain'), { top: VY.toFixed(1) + 'px', height: VH.toFixed(1) + 'px' });
  const cam = chW.cam; if (cam.left !== VX || cam.right !== VX + VW || cam.top !== -VY || cam.bottom !== -(VY + VH)) { Object.assign(cam, { left: VX, right: VX + VW, top: -VY, bottom: -(VY + VH) }); cam.updateProjectionMatrix(); }
  const C = CHN.C, g = CHN.gap * C, ge = g * (1 - CHN.sq), N = Math.max(CHAINS[0].length, CHAINS[1].length);
  // the head comes in above the window's top as form begins; the last card leaves below its foot as finish ends
  const s0 = chS(VY - C / 2 - 30), s1 = chS(VY + VH + C / 2 + 30) + (N - 1) * g + g / 2, head = lerp(s0, s1, seg(u, 8.3, 10.55));
  chEls.forEach((c) => {
    const [x0, y] = chAt(head - c.s * g / 2 - c.i * ge), x = c.s ? 1440 - x0 : x0, vis = y > VY - C && y < VY + VH + C;
    if (vis !== c.vis) { c.vis = vis; c.m.visible = vis; css(c.el, { visibility: vis ? 'visible' : 'hidden' }); }
    // the hover settles even off screen
    c.en *= Math.exp(-dt * 1.15); const tgt = c.hov ? Math.min(1, .3 + c.en) : 0; c.k += (tgt - c.k) * (1 - Math.exp(-dt * (tgt > c.k ? 7 : 3.2)));
    if (!vis) return;
    css(c.el, { transform: `translate3d(${(x - C / 2).toFixed(1)}px,${(y - VY - C / 2).toFixed(1)}px,0)` });   // the pointer's target, unseen
    c.m.position.set(x, -y, 0);
    const U = c.U; U.uK.value = c.k + CHN.fl; U.uR.value = c.k; U.uTime.value = time; U.uVY.value = VY; U.uVH.value = VH;
    U.uM.value.x += (c.mx - U.uM.value.x) * .12; U.uM.value.y += (c.my - U.uM.value.y) * .12;
  });
}
function chipGroup(id, fn) { $$(`#${id} .chip`).forEach((c) => c.addEventListener('click', () => { $$(`#${id} .chip`).forEach((x) => x.classList.toggle('on', x === c)); fn(c.dataset.k); })); }
chipGroup('mFrame', (k) => { E('mFrameV').textContent = k.toUpperCase(); mkW.ora.setFinish({ metal: k }); clW && clW.ora.setFinish({ metal: k }); });
chipGroup('mSilk', (k) => { E('mSilkV').textContent = k.toUpperCase(); mkW.ora.setFinish({ soft: SOFT[k] }); clW && clW.ora.setFinish({ soft: SOFT[k] }); });

/* ======================================================================================================
   chairs (drag to turn), live slow, lead-in
   ====================================================================================================== */
let chV = [], drag = null;
function stripOff(u) {
  if (u < 14.1) return 0;
  if (u < 14.1 + LSY / 900) return (u - 14.1) * 900;
  if (u < 16.2) return LSY;
  if (u < 17.2) return LSY + (u - 16.2) * (T1Y - LSY);
  return T1Y;
}
/* the chair arrives as a liquid, after Noho's cards (read off the recording frame by frame): a small glowing bubble opens low
   in the panel with the piece tiny inside it, seen from straight below, so its legs fan out like a star. The camera swings up
   to the front while the piece grows; its legs hang and wriggle like long tentacles and everything past its middle fades into
   the bubble's fog. Rings run out across the panel, the fog clears from the middle out, the legs still and the shadow comes in,
   in about 1.8 s. Each card starts while its panel is still coming up. Timed, not scrubbed: it plays again after the cards
   have gone back down below the window */
const LQT = [null, null], LQ0 = [12.25, 12.42];
function liquid(i, u) {
  const v = chV[i]; if (!v) return;
  if (u < 12.05) LQT[i] = null;
  else if (LQT[i] === null && u > LQ0[i] && u < 14.3) LQT[i] = time;
  const t = LQT[i] === null ? -1 : time - LQT[i], L = v.p.lq, g = $(`#card${i} .cglow`), rg = $(`#card${i} .cring`), sh = v.p.shadow;
  if (t < 0) { v.pitch = 0; css(v.el, { opacity: '0' }); css(g, { opacity: '0' }); css(rg, { opacity: '0' }); return; }
  const s = .1 + .9 * io(seg(t, -.05, .95)), cr = 266 * s;   // the piece's scale, and its radius on the panel in px
  v.p.scale.setScalar(s);
  v.pitch = -1.35 * Math.pow(1 - seg(t, .3, 1.1), 2.2);   // the camera: from straight below up to the front
  L.uLq.value = 1 - io(seg(t, .7, 1.85)); L.uLt.value = time; L.uLr.value = v.p.userData.rad * s; L.uLp.value = .7 * (1 - io(seg(t, .6, 1.35)));
  if (sh) sh.material.opacity = io(seg(t, 1, 1.6));
  // the fog: clear in the piece's middle, fading out toward the bubble's rim; the rim runs out past the panel as it clears
  const Rm = cr * (.95 + .9 * io(seg(t, .6, 1.2)) + 6 * io(seg(t, 1.1, 1.5))), f = (k) => (k * Rm).toFixed(1) + 'px';
  const mk = t > 1.5 ? 'none' : `radial-gradient(circle at 50% 50%,#000 0,#000 ${f(.1)},rgba(0,0,0,.75) ${f(.25)},rgba(0,0,0,.35) ${f(.5)},rgba(0,0,0,.08) ${f(.8)},transparent ${f(1)})`;
  const bl = 3 * (1 - seg(t, .15, .7));
  css(v.el, { opacity: (seg(t, 0, .2) * lerp(.5, 1, io(seg(t, .2, 1.2)))).toFixed(3), filter: bl > .05 ? `blur(${bl.toFixed(2)}px)` : 'none', maskImage: mk, webkitMaskImage: mk });
  // the bubble: its bright rim sits just past the piece as it grows, then it opens out and goes; the rings follow it out
  const hr = cr * (1.75 + .6 * io(seg(t, .6, 1.3)));
  css(g, { opacity: (seg(t, 0, .15) * (1 - seg(t, 1, 1.65))).toFixed(3), transform: `scale(${(hr / 280).toFixed(4)})` });
  css(rg, { opacity: (.6 * seg(t, .45, .85) * (1 - seg(t, 1.25, 1.9))).toFixed(3), transform: `scale(${(.45 + 1.15 * out3(seg(t, .3, 1.9))).toFixed(4)})` });
}

/* the proof tiles' three objects, live: real samples from the workshop. A steel ball polishing itself, brushed satin to mirror
   (the finish); a square of the deep iris velvet with a slow wave running through it (the cloth); the pearl-steel hallmark
   stamped under every frame, 25 in it, rocking like a coin (the warranty). Each is framed so the three carry the same visual
   weight: the dark mirror ball a little smaller, the light coin and the thin swatch a little larger. N3K holds those sizes */
let n3V = [];
const N3K = [1.09, .98, 1.035];
// a plain weave as a bump map: each thread passes over one and under the next, so the velvet reads as cloth up close
function weaveTex(rx, ry) {
  const n = 256, T = 16, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), id = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n * T, v = j / n * T, ci = Math.floor(u), cj = Math.floor(v), fu = u - ci, fv = v - cj;
    const h = (ci + cj) % 2 ? Math.sin(Math.PI * fu) * (.75 + .25 * Math.sin(Math.PI * fv)) : Math.sin(Math.PI * fv) * (.75 + .25 * Math.sin(Math.PI * fu));
    const k = (j * n + i) * 4; id.data[k] = id.data[k + 1] = id.data[k + 2] = Math.round(255 * (.15 + .85 * h)); id.data[k + 3] = 255;
  }
  x.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
// the hallmark's face as a bump map: 25 in the middle, ATRIO · COMO · ANNI round the rim, inside a fine ring (redrawn once Marcellus is in)
function stampTex() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const draw = () => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '420px Marcellus'; x.fillText('25', n / 2, n / 2 + 20);
    x.lineWidth = 10; x.strokeStyle = '#000'; x.beginPath(); x.arc(n / 2, n / 2, n * .43, 0, Math.PI * 2); x.stroke();
    x.font = '64px Marcellus'; const word = 'ATRIO · COMO · ANNI · ', R0 = n * .37;
    for (let i = 0; i < 44; i++) { const ch = (word + word)[i % (word.length * 2)], a = -Math.PI / 2 + i / 44 * Math.PI * 2; x.save(); x.translate(n / 2 + Math.cos(a) * R0, n / 2 + Math.sin(a) * R0); x.rotate(a + Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); }
    t.needsUpdate = true;
  };
  draw(); document.fonts.load('64px Marcellus').then(draw);
  return t;
}
const PROOF3 = [
  (v) => {   // the finish: satin to mirror over a six-second loop, holds the mirror, then dulls again quickly
    const m = metalMat({}, 'chrome'), b = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), m); v.scene.add(b);
    return { rad: 1.05 * N3K[0], pitch: .42, update(t) {
      const p = (t % 6) / 6, k = p < .9 ? io(seg(p, .08, .62)) : 1 - io(seg(p, .9, 1));
      m.roughness = lerp(.42, .03, k); m.clearcoat = lerp(0, .6, k); m.color.set(k > .5 ? '#EDEDEF' : '#E2E2E6'); b.rotation.y = t * .25 + 2.4 * io(seg(p, .08, .62));
    } };
  },
  (v) => {   // the cloth: a square of the Sera's deep iris velvet, a slow wave running through it
    const g = new THREE.PlaneGeometry(1.7, 1.7, 128, 128), P = g.attributes.position, base = P.array.slice(), m = softMat({}, '#6D6581', 'velvet');
    m.side = THREE.DoubleSide; m.bumpMap = weaveTex(6, 6); m.bumpScale = .2;
    const s = new THREE.Mesh(g, m), grp = new THREE.Group(); grp.add(s); s.rotation.x = -.8; v.scene.add(grp);
    return { rad: .98 * N3K[1], pitch: .12, update(t) {
      for (let i = 0; i < P.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], r2 = x * x + y * y;
        P.array[i * 3 + 2] = .19 * Math.sin(x * 2.3 + t * 1.3) + .11 * Math.sin(y * 2.8 - t * 1.05) + .2 * Math.max(0, Math.abs(x) - .45) * Math.sin(t * 1.6 + y * 3) - .05 * r2 * Math.sin(t * .7);
      }
      P.needsUpdate = true; g.computeVertexNormals(); grp.rotation.y = Math.sin(t * .35) * .4 + .25;
    } };
  },
  (v) => {   // the warranty: the hallmark rocks to and fro like a coin settling, never quite edge-on, so it always shows its 25
    const cap = metalMat({}, 'pearl'); cap.bumpMap = stampTex(); cap.bumpScale = 6; cap.roughness = .14;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .14, 160, 1), [metalMat({}, 'pearl'), cap, cap]), grp = new THREE.Group();
    coin.rotation.x = Math.PI / 2; grp.add(coin); v.scene.add(grp);
    return { rad: 1.04 * N3K[2], pitch: .1, update(t) { grp.rotation.y = Math.sin(t * .55) * .65; grp.rotation.x = Math.sin(t * .8) * .12; } };
  },
];
function proofBuild() { return PROOF3.map((f, i) => { const v = new View(E('n3c' + i)); v.o = f(v); return v; }); }
function proofDraw(u) {
  const off = stripOff(u); if (!SC.strip.on || 1088 - off > 900 || 1428 - off < 0) return;
  n3V.forEach((v) => { v.o.update(time); frameTo(v.cam, v.w, v.h, v.o.rad, v.w / 2, v.h / 2, v.w * .8, v.o.pitch, 1); v.draw(); });
}
function stripUpdate(u, dt) {
  const off = stripOff(u), st = E('strip');
  css(st, { transform: `translateY(${(-off).toFixed(1)}px)` });
  // the two panels rise from below, the left one first
  [0, 1].forEach((i) => { const r = io(seg(u, 11.92 + i * .16, 12.48 + i * .16)); css(E('card' + i), { transform: `translateY(${((1 - r) * (VY + VH + 20)).toFixed(1)}px)` }); });
  liquid(0, u); liquid(1, u);
  const live = u > 12.95 && u < 14.3;
  chV.forEach((v) => css(v.el, { pointerEvents: live ? 'auto' : 'none' }));
  // drag: inertia, then a spring back to the hero angle
  chV.forEach((v) => {
    if (drag && drag.v === v) return;
    v.a += v.vel * dt; v.vel *= Math.exp(-dt * 2.6);
    if (Math.abs(v.vel) < .35) { const tg = Math.round(v.a / (Math.PI * 2)) * Math.PI * 2; v.a += (tg - v.a) * (1 - Math.exp(-dt * 2.2)); }
  });
  // "CHAIRS THAT STAY" and the proof tiles follow the cards up
  const sy = (y) => y - off;
  css(E('n3h'), { transform: `translateY(${((1 - out3(clamp((900 - sy(966) - 40) / 260))) * 110).toFixed(2)}%)` });
  $$('.n3t').forEach((el, i) => { const k = out3(clamp((900 - sy(1088) - 30 - i * 40) / 280)); css(el, { opacity: k.toFixed(3), transform: `translateY(${((1 - k) * 70).toFixed(1)}px)` }); });
  $$('.n3f').forEach((el, i) => { const k = out3(clamp((900 - sy(1088) - 210 - i * 40) / 260)); css(el, { transform: `translateY(${((1 - k) * 110).toFixed(2)}%)` }); });
  // live slow: the heading writes on, the cards come up one after another
  const lsTop = sy(LSY), lp = clamp((900 - lsTop - 120) / 420);
  $$('#lsH span').forEach((s, i, all) => css(s, { opacity: clamp(lp * all.length * 1.2 - i).toFixed(3) }));
  $$('#lsTrack .lc').forEach((el, i) => { const k = out3(clamp((900 - lsTop - 260 - i * 40) / 300)); css(el, { opacity: el._hid ? '0' : k.toFixed(3), transform: `translateY(${((1 - k) * 90).toFixed(1)}px)` }); });
  css(E('lsRow'), { pointerEvents: lsTop < 500 && lsTop > -700 ? 'auto' : 'none' });
  // lead-in to the materials
  const t1 = sy(T1Y + 162);
  $$('.t1h').forEach((l, i) => css(l, { transform: `translateY(${((1 - out3(clamp((900 - t1 - 40 - i * 50) / 260))) * 110).toFixed(2)}%)` }));
  ['t1c', 't1c2'].forEach((id, j) => css(E(id), { opacity: clamp((900 - t1 - 120 - j * 40) / 240).toFixed(3) }));
}
// drag to turn (Noho), with the white arrow cursor
$$('.cv').forEach((el) => {
  el.addEventListener('pointerenter', () => cur.classList.add('drag'));
  el.addEventListener('pointerleave', () => { if (!drag) cur.classList.remove('drag'); });
  el.addEventListener('pointerdown', (e) => { const v = chV[+el.dataset.i]; drag = { v, x: e.clientX, t: performance.now() }; v.vel = 0; el.setPointerCapture(e.pointerId); cur.classList.add('down'); });
  el.addEventListener('pointermove', (e) => { if (!drag || drag.v !== chV[+el.dataset.i]) return; const now = performance.now(), dx = e.clientX - drag.x, da = dx * .011; drag.v.a += da; drag.v.vel = lerp(drag.v.vel, da / Math.max(.008, (now - drag.t) / 1000), .5); drag.x = e.clientX; drag.t = now; });
  const up = () => { if (!drag) return; drag = null; cur.classList.remove('down'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
});
$$('.swt[data-i]').forEach((g) => g.addEventListener('click', (e) => { const s = e.target.closest('i'); if (!s) return; $$('i', g).forEach((x) => x.classList.toggle('on', x === s)); const f = $('.fin', g); if (f) f.textContent = s.dataset.k; chV[+g.dataset.i].p.setFinish({ metal: s.dataset.k }); }));
// + opens the spec sheet; the chair steps down and back a little to make room for it, so the two never touch
[0, 1].forEach((i) => E('plus' + i).addEventListener('click', () => {
  const on = E('plus' + i).classList.toggle('on'), sp = E('spec' + i);
  gsap.to(sp, { autoAlpha: on ? 1 : 0, y: on ? 0 : -8, duration: .45, delay: on ? .12 : 0, ease: 'expo.out' });
  gsap.to(['#cv' + i, `#card${i} .cglow`], { y: on ? 66 : 0, scale: on ? .84 : 1, duration: .7, ease: 'expo.inOut' });
}));
// live slow: hover turns the card into the piece at home; the row drags sideways; the tabs filter it
$$('#lsTrack .lc').forEach((el) => {
  const ph = $('.lph', el), sw = $('.lsw', el), tag = $('.ltag', el), bk = $('.lbk', el);
  el.addEventListener('mouseenter', () => { if (lsDrag.moved) return; gsap.to(ph, { opacity: 1, duration: .45, ease: 'power2.out' }); gsap.fromTo($('img', ph), { scale: 1.02 }, { scale: 1, duration: 1.2, ease: 'expo.out' }); gsap.to(sw, { opacity: 1, duration: .4, delay: .08 }); if (tag) tag.style.color = CREAM; bk.style.color = CREAM; });
  el.addEventListener('mouseleave', () => { gsap.to(ph, { opacity: 0, duration: .45, ease: 'power2.out' }); gsap.to(sw, { opacity: 0, duration: .3 }); if (tag) tag.style.color = LILD; bk.style.color = '#B3B1B7'; });
});
const lsDrag = { on: false, x: 0, tx: 0, v: 0, moved: false, max: 0 };
function lsBounds() { const n = $$('#lsTrack .lc').filter((c) => !c._hid).length; lsDrag.max = Math.max(0, n * 478 - 4 - 1432); }
lsBounds();
E('lsRow').addEventListener('pointerdown', (e) => { lsDrag.on = true; lsDrag.x = e.clientX; lsDrag.moved = false; lsDrag.v = 0; });
addEventListener('pointermove', (e) => { if (!lsDrag.on) return; const dx = (e.clientX - lsDrag.x) / S; if (Math.abs(dx) > 3) lsDrag.moved = true; lsDrag.tx += dx; lsDrag.v = dx; lsDrag.x = e.clientX; });
addEventListener('pointerup', () => { lsDrag.on = false; setTimeout(() => { lsDrag.moved = false; }, 50); });
E('lsRow').addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { lsDrag.tx -= e.deltaX / S; e.preventDefault(); } }, { passive: false });
let lsX = 0;
function lsTick(dt) {
  if (!lsDrag.on) { lsDrag.tx += lsDrag.v * 6 * dt * 10; lsDrag.v *= Math.exp(-dt * 6); }
  lsDrag.tx = clamp(lsDrag.tx, -lsDrag.max, 0); lsX += (lsDrag.tx - lsX) * (1 - Math.exp(-dt * 12));
  css(E('lsTrack'), { transform: `translateX(${lsX.toFixed(1)}px)` });
}
$$('#lsTabs span').forEach((t) => t.addEventListener('click', () => {
  const c = t.dataset.c; $$('#lsTabs span').forEach((x) => { x.style.color = x === t ? INK : MUT; $('em', x).textContent = x === t ? '— ' : ''; });
  let k = 0;
  $$('#lsTrack .lc').forEach((el, i) => { const show = c === 'ALL' || LS[i].cat === c; el._hid = !show; el.style.pointerEvents = show ? '' : 'none'; if (show) { gsap.to(el, { left: k * 478, duration: .7, ease: 'expo.inOut' }); k++; } });
  lsDrag.tx = 0; lsBounds();
}));

/* ======================================================================================================
   materials
   ====================================================================================================== */
let matCover = false;
const drift = (c, u) => (u - AR0) * DRIFT[c];
function matUpdate(u) {
  const off = stripOff(u), bot = VY + VH;
  const e0 = u < 17.2 ? PANEL0 - off : lerp(PANEL0 - T1Y, VY, io(seg(u, 17.2, 17.95)));
  const edges = [Math.max(VY, e0), lerp(bot, VY, io(seg(u, 18.5, 19.3))), lerp(bot, VY, io(seg(u, 19.7, 20.5)))], starts = [17.2, 18.5, 19.7];
  const xe = io(seg(u, 21.0, 21.6));
  $$('#s-mat .mp').forEach((p, i) => {
    const e = edges[i], vis = e < bot - .5 && !(i < 2 && edges[i + 1] <= VY + .5);
    const tin = clamp((400 - e) / 70), tout = i < 2 ? clamp((edges[i + 1] - 500) / 70) : 1;
    $$('.mpl', p).forEach((l) => css(l, { opacity: (tin * tout * (i === 2 ? 1 - seg(u, 20.95, 21.12) : 1)).toFixed(3) }));
    css(p, { top: e.toFixed(1) + 'px', height: Math.max(0, bot - e).toFixed(1) + 'px', visibility: vis ? 'visible' : 'hidden' });
    if (!vis) return;
    css($('.mpi', p), { top: (-e).toFixed(1) + 'px' });
    css($('.mpb', p), { transform: `translateY(${clamp(90 - (u - starts[i]) * 120, -90, 90).toFixed(1)}px)`, opacity: String(i === 2 ? 1 - seg(u, 21.0, 21.45) : 1) });
  });
  matCover = edges[0] < VY + 60 && xe < .5;
  // the last inset hands its sofa to the archive cell below it. The photograph scales evenly (never squeezed) from the panel's .375
  // down to the grid's size while its frame closes in round the sofa and slides to the cell; then it dissolves into the cell's still
  // (a-velaIn), drawn from the photograph's own camera as the window VIN of it and moved by the same transform, so the two sofas lie
  // exactly on top of each other the whole way
  const p = $$('#s-mat .mp')[2], cy = OFF[1] + 300 - drift(1, u), K0 = .375, K1 = 360 / VIN[2], PX = 780, PY = 1256;   // PX, PY: the sofa's centre in the photo
  const K = K0 * Math.pow(K1 / K0, xe);
  const ox = lerp(495 + K0 * PX, 360 + K1 * (PX - VIN[0]), xe) - K * PX, oy = lerp(150 + K0 * PY, cy + K1 * (PY - VIN[1]), xe) - K * PY;   // the photo's top-left corner
  const ix0 = Math.max(0, lerp(0, VIN[0], xe)), iy0 = Math.max(0, lerp(0, VIN[1], xe)), ix1 = Math.min(1200, lerp(1200, VIN[0] + VIN[2], xe)), iy1 = Math.min(1800, lerp(1800, VIN[1] + VIN[3], xe));
  const box = { left: (ox + K * ix0).toFixed(2) + 'px', top: (oy + K * iy0).toFixed(2) + 'px', width: (K * (ix1 - ix0)).toFixed(2) + 'px', height: (K * (iy1 - iy0)).toFixed(2) + 'px' };
  const fade = seg(xe, .35, .75);
  css($('.mpin', p), { ...box, opacity: (1 - fade).toFixed(3) });
  css($('.mpin img', p), { transform: `translate(${(-K * ix0).toFixed(2)}px,${(-K * iy0).toFixed(2)}px) scale(${K.toFixed(5)})` });
  css($('.mpv', p), { transform: `translate(${(ox + K * VIN[0]).toFixed(2)}px,${(oy + K * VIN[1]).toFixed(2)}px) scale(${(K / K1).toFixed(5)})`, opacity: (u < 21.62 ? fade : 0).toFixed(3) });
  css($('.mpd', p), { ...box, opacity: String(1 - seg(u, 21.0, 21.3)) });
  $$('#s-mat .mp > i').forEach((l) => css(l, { opacity: String(1 - seg(u, 21.0, 21.2)) }));
}

/* ======================================================================================================
   archive
   ====================================================================================================== */
function archUpdate(u) {
  const lk = out3(seg(u, 21.2, 21.7));
  $$('#agrid .acol').forEach((col, c) => {
    css(col, { transform: `translateY(${(OFF[c] - drift(c, u)).toFixed(1)}px)` });
    $$('.ac', col).forEach((cell, r) => {
      css($('.hr', cell), { transform: `scaleY(${lk.toFixed(4)})` }); css($('.hb', cell), { transform: `scaleX(${lk.toFixed(4)})` });
      const cx = c * 360 + 180, cy = OFF[c] - drift(c, u) + (r - 1) * 300 + 150, dist = Math.hypot(cx - 720, cy - 450);
      const own = c === 1 && r === 2, k = own ? 1 : out3(seg(u, 21.45 + dist / 1400 * .3, 21.75 + dist / 1400 * .3)), hand = own && u < 21.62;   // the hand-off cell arrives whole
      css($('img', cell), { opacity: hand ? '0' : k.toFixed(3), transform: `scale(${lerp(.7, 1, k).toFixed(4)})` });
    });
  });
  const ui = seg(u, 21.5, 21.8);
  ['atop', 'ahead', 'asw'].forEach((id) => css(E(id), { opacity: ui.toFixed(3) }));
  css(E('agrid'), { pointerEvents: u > 21.7 && u < 23.4 && !pvOpen ? 'auto' : 'none' }); css(E('asw'), { pointerEvents: u > 21.7 && u < 23.4 ? 'auto' : 'none' });
  // the boxed name follows the cursor (Gufram)
  const tag = E('atag');
  if (aHover && !pvOpen && u > 21.7 && u < 23.4) { const [x, y] = toStage(PT.cx, PT.cy); css(tag, { opacity: '1', transform: `translate(${(x + 20).toFixed(1)}px,${(y + 22).toFixed(1)}px)` }); } else css(tag, { opacity: '0' });
}
let aHover = null;
$$('#agrid .ac').forEach((cell) => {
  cell.addEventListener('mouseenter', () => { aHover = cell; const i = INFO[KEYOF(cell.dataset.k)]; E('atag').textContent = `${i.name} · ${i.price}`; });
  cell.addEventListener('mouseleave', () => { if (aHover === cell) aHover = null; });
  cell.addEventListener('click', () => openPV(KEYOF(cell.dataset.k), cell.dataset.k, $('img', cell)));
});
let pvKey = 'ora';
function fillPV(key, view) {
  const i = INFO[key]; pvKey = key;
  E('pvName').textContent = i.name; E('pvSub').textContent = i.sub; E('pvStory').textContent = sentc(i.story);
  E('pvF1').innerHTML = `MATERIAL<br><span style="color:${CREAM}">${i.mat}</span>`; E('pvF2').innerHTML = `SIZE<br><span style="color:${CREAM}">${i.size}</span>`; E('pvF3').innerHTML = `PRICE<br><span style="color:${CREAM}">${i.price}</span>`;
  E('pvThumbs').innerHTML = i.views.map((v, j) => `<div class="hov pvt" data-v="${v}" style="left:0;top:${j * 128}px;width:110px;height:118px;background:${v === view ? INK : '#F1F0F4'};transition:background .3s"><img src="${CUT(v)}" style="left:7px;top:7px;width:96px;height:104px;object-fit:contain"></div>`).join('');
  $$('#pvThumbs .pvt').forEach((t) => t.addEventListener('click', () => { $$('#pvThumbs .pvt').forEach((x) => { x.style.background = x === t ? INK : '#F1F0F4'; }); swapBig(CUT(t.dataset.v)); }));
  E('pvBig').src = CUT(view === 'ora' ? 'oraFin' : view);
}
function swapBig(src) { const b = E('pvBig'); gsap.to(b, { opacity: 0, y: 14, duration: .2, ease: 'power2.in', onComplete() { b.src = src; gsap.fromTo(b, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: .5, ease: 'expo.out' }); } }); }
function openPV(key, view, fromImg) {
  if (pvOpen) return; pvOpen = true; lenis.stop(); fillPV(key, view);
  const pv = E('pv'); gsap.set(pv, { visibility: 'visible' });
  // the clicked cut-out flies to the big position (FLIP); the grid shrinks away
  let r0 = fromImg.getBoundingClientRect();
  if (fromImg.dataset.ins) { // the archive stills carry a margin round the piece: fly from the piece's own box
    const [ix, iy] = fromImg.dataset.ins.split(',').map(Number), sx = r0.width / fromImg.offsetWidth, sy = r0.height / fromImg.offsetHeight;
    r0 = { left: r0.left + ix * sx, top: r0.top + iy * sy, width: r0.width - 2 * ix * sx, height: r0.height - 2 * iy * sy };
  }
  const [x0, y0] = toStage(r0.left, r0.top), big = E('pvBig');
  gsap.fromTo(big, { left: x0, top: y0, width: r0.width / S, height: r0.height / S }, { left: 200, top: 120, width: 660, height: 660, duration: .9, ease: 'expo.inOut' });
  gsap.fromTo(['#pvL', '#pvR'], { opacity: 0 }, { opacity: 1, duration: .5, ease: 'power2.out' });
  gsap.fromTo(['#pvC', '#pvThumbs', '#pvUp', '#pvDn'], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, delay: .35, ease: 'expo.out' });
  gsap.to('#agrid', { scale: .92, opacity: 0, duration: .7, ease: 'expo.inOut', transformOrigin: '50% 50%' });
}
function closePV() {
  if (!pvOpen) return; pvOpen = false;
  gsap.to('#pv', { autoAlpha: 0, duration: .45, ease: 'power2.out', onComplete() { E('pv').style.opacity = 1; } });
  gsap.to('#agrid', { scale: 1, opacity: 1, duration: .7, ease: 'expo.out' });
  lenis.start();
}
E('pvX').addEventListener('click', closePV); $('#asw span').addEventListener('click', closePV);
const stepPV = (d) => { const k = ORDER[(ORDER.indexOf(pvKey) + d + ORDER.length) % ORDER.length]; fillPV(k, k); swapBig(CUT(k === 'ora' ? 'oraFin' : k)); };
E('pvUp').addEventListener('click', () => stepPV(-1)); E('pvDn').addEventListener('click', () => stepPV(1));

/* ======================================================================================================
   the dark rises (Obscura / Kairo reveal): a soft curved edge, many tones, drawn small and upscaled
   ====================================================================================================== */
rv = (() => {
  const K = [[0, 1.35, 0, .3, .52], [.15, .8, .06, .28, .48], [.35, .5, .22, .28, .46], [.55, .22, .32, .28, .46], [.72, -.04, .3, .29, .46], [.86, -.27, .2, .32, .46], [1, -.75, .02, .35, .46]];
  const STOPS = [[0, '#0E0D10'], [.08, '#111013'], [.17, '#18161C'], [.27, '#232028'], [.37, '#332F3A'], [.46, '#4A4553'], [.55, '#67616F'], [.63, '#87818F'], [.71, '#A7A2AF'], [.8, '#C6C2CC'], [.9, '#E4E2E8'], [1, '#F9F8FB']];
  const cr = (p0, p1, p2, p3, t) => .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), SS = STOPS.map(([t, h]) => [t, hex(h)]), LUT = new Uint8ClampedArray(512 * 4);
  for (let i = 0; i < 512; i++) {
    const v = i / 511; let k = 0; while (k < SS.length - 2 && v > SS[k + 1][0]) k++;
    const t = (v - SS[k][0]) / (SS[k + 1][0] - SS[k][0]);
    for (let c = 0; c < 3; c++) LUT[i * 4 + c] = cr(SS[Math.max(0, k - 1)][1][c], SS[k][1][c], SS[k + 1][1][c], SS[Math.min(SS.length - 1, k + 2)][1][c], t);
    const al = v < .72 ? 1 : 1 - (v - .72) / .28; LUT[i * 4 + 3] = 255 * al * al * (3 - 2 * al);
  }
  const params = (p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const t = (p - K[i][0]) / (K[i + 1][0] - K[i][0]), o = []; for (let j = 1; j < 5; j++) o.push(cr(K[Math.max(0, i - 1)][j], K[i][j], K[i + 1][j], K[Math.min(K.length - 1, i + 2)][j], t)); o[1] = Math.max(0, o[1]); o[2] = Math.max(.05, o[2]); return o; };
  const el = E('rev'), ctx = el.getContext('2d'); let img = null, last = -1;
  return {
    size() { const w = 240, h = Math.max(90, Math.round(w * H / W)); el.width = w; el.height = h; img = ctx.createImageData(w, h); last = -1; },
    draw(hp) {                     // hp 0 = paper, 1 = night; the dark comes down from the top edge
      const p = clamp(1 - hp); if (Math.abs(p - last) < 1e-4) return; last = p;
      const w = el.width, h = el.height, D = img.data, A = W / H, [c, a, sg, Wd] = params(p);
      for (let x = 0; x < w; x++) {
        const X = (x + .5) / w - .5, gg = Math.exp(-X * X / (2 * sg * sg)), e = c + a * gg, de = a * gg * (-X / (sg * sg)), kk = 1 / Math.sqrt(1 + (de / A) * (de / A)), inv = kk / (Wd * (1 + .45 * gg));
        for (let y = 0; y < h; y++) { let v = .5 + ((y + .5) / h - e) * inv; v = v < 0 ? 0 : v > 1 ? 1 : v; const li = (v * 511 | 0) * 4, o = (y * w + x) * 4; D[o] = LUT[li]; D[o + 1] = LUT[li + 1]; D[o + 2] = LUT[li + 2]; D[o + 3] = LUT[li + 3]; }
      }
      ctx.putImageData(img, 0, 0);
    },
  };
})();

/* ======================================================================================================
   close
   ====================================================================================================== */
let clW = null, clYaw = 0;
function closeUpdate(u, dt) {
  const hp = seg(u, 23.35, 24.45);
  css(E('rev'), { visibility: hp > 0 && hp < 1 ? 'visible' : 'hidden' }); if (hp > 0 && hp < 1) rv.draw(hp);
  css(E('cwall'), { opacity: hp >= 1 ? '1' : '0' });
  const fl = io(seg(u, 24.45, 25.0)), br = 1 + .035 * Math.sin(time * .9), cf = E('cfloor');
  if (fl > 0 && (cf._vw !== VW || cf._vh !== VH)) drawPool();
  css(cf, { opacity: (fl * (.97 + .03 * Math.sin(time * .9))).toFixed(3) });
  $$('#s-close .mk .ln').forEach((l) => css(l, { transform: `translateY(${((1 - out3(seg(u, 24.7, 25.1))) * 110).toFixed(2)}%)` }));
  $$('#s-close .cf').forEach((l, i) => { const k = out3(seg(u, 24.85 + i * .05, 25.15 + i * .05)); css(l, { opacity: k.toFixed(3), transform: `translateY(${((1 - k) * 12).toFixed(1)}px)` }); });
  css(E('cB'), { opacity: seg(u, 24.95, 25.25).toFixed(3) });
  const fo = seg(u, 24.3, 24.6) * (1 - seg(u, 26.2, 26.7)); css(E('film1'), { opacity: (.16 * fo).toFixed(3) }); css(E('film2'), { opacity: (.035 * fo).toFixed(3) });
  // the chair: the light comes on, it breathes, and the chair turns a few degrees towards the cursor
  clYaw += (PT.sx * .16 - clYaw) * (1 - Math.exp(-dt * 2));
  const o = clW.ora; o.rotation.y = o.userData.ry + clYaw + Math.sin(time * .2) * .04;
  clW.exposure = 1.05 * io(seg(u, 24.5, 25.05)); clW.L.key.intensity = 3.2 * br;
  const [px, py] = toPx(720, 500); frameTo(clW.cam, W * DPR, H * DPR, o.userData.rad, px * DPR, py * DPR, 600 * S * DPR, 0, 1);
  // footer slides over it; OTTO's giant wordmark rises letter by letter
  const fy = (1 - io(seg(u, 25.9, 26.8))) * (VH + 40);
  css(E('foot'), { transform: `translateY(${fy.toFixed(1)}px)`, visibility: fy < VH + 39 ? 'visible' : 'hidden' });
  /* the wordmark comes out of the door: the doorway fills with iris light from its hinge, then the word slides out from
     behind the frame, the O leading, each letter a beat after the one before it, so the gaps open and close and never cross. Once they are out, each letter lifts a little as the cursor passes over it */
  const dl = seg(u, 26.15, 26.55);
  css(E('fdl'), { transform: `scaleX(${io(dl).toFixed(4)})`, opacity: (.8 + .2 * Math.sin(time * .8)).toFixed(3) });
  const wm = E('fwm'), fws = $$('#foot .fw');
  if (wm.offsetWidth && !wm._m) { wm._m = 1; fws.forEach((l) => { l._x = l.offsetLeft - wm.offsetLeft + l.offsetWidth; l._cx = 28 + l.offsetLeft + l.offsetWidth / 2; l._ly = 0; }); }
  if (wm._m) {
    const [mx, my] = toStage(PT.cx, PT.cy), near = u > 26.9 && my > 520 + fy && my < 850 + fy;
    fws.forEach((l, i) => {
      const j = fws.length - 1 - i, k = Math.pow(seg(u, 26.3 + j * .05, 26.78 + j * .05), .5), e = 1 - Math.pow(1 - k, 4), D = fws[fws.length - 1]._x;
      l._ly += ((near ? -20 * Math.exp(-Math.pow((mx - l._cx) / 120, 2)) : 0) - l._ly) * (1 - Math.exp(-dt * 7));
      css(l, { transform: `translate(${(-(1 - e) * D).toFixed(1)}px,${l._ly.toFixed(2)}px) skewX(${(-(1 - e) * 10).toFixed(2)}deg)` });
    });
  }
}

/* ======================================================================================================
   frame
   ====================================================================================================== */
const bg = E('bg'), navLogo = $('#nav .c'), navL = $('#nav .l'), navR = $('#nav .r');
function theme(u) {
  const hero = u < 3.78 && SC.hero.on;
  let lt = (hero && HN.left && HN.right) || matCover || u > 23.55;
  // the nav stays through the door; its logo turns vivid iris over the dark leaf and over the room beyond, never white
  // the hero's room photo shrinking into the rooms frame: it still lies under the nav until about u 3.86
  let ph = SC.rooms.on && u >= 3.7 && u < 3.86 && !pvOpen, phL = ph, phC = ph, phR = ph, pc = false;
  if (RV) {   // the layouts: each nav link turns light only while the room photo lies under it (the split keeps it under the left links)
    const on = SC.rooms.on && !pvOpen && RPR.on, rs = on ? (RPR.list || [RPR]).filter((r) => r.y < VY + 58 && r.y + r.h > VY + 18) : [];
    const under = (x0, x1) => rs.some((r) => r.x < x1 && r.x + r.w > x0 && (!r.el || darkUnder(r, x0, x1, VY + 38)));
    if (!NAVI) NAVI = $$('#nav .l a, #nav .r a').map((el) => { const r = el.getBoundingClientRect(); return { el, x0: toStage(r.left, r.top)[0], x1: toStage(r.right, r.top)[0] }; });
    NAVI.forEach((n) => n.el.classList.toggle('onph', under(n.x0, n.x1)));
    phC = under(650, 790); phL = phR = ph = false;
    if (on && u < 5.9) { const [sx, sy] = toStage(PT.cx, PT.cy); pc = (RPR.list || [RPR]).some((r) => sx > r.x && sx < r.x + r.w && sy > r.y && sy < r.y + r.h); }
  }
  const vivid = ((hero && (HN.logo || HN.room)) || phC) && !pvOpen;
  if (ph) lt = true;
  if (MKV === 'c' && SC.making.on && u > 6.45 && mkEdge(u) > 40) lt = true;
  { // the night disc opening out of the dot: each link, and the wordmark, turns light the moment the disc has reached all of it
    const open = MKV === 'c' && SC.making.on && u > 6.29 && u < 6.6 && !pvOpen, R = 2600 * lerp(14 / 5200, 1, io(seg(u, 6.3, 6.68))), d = (x, y) => Math.hypot(x - 720, y - 452);
    if (open && NAVI) NAVI.forEach((n) => { if (Math.max(d(n.x0, 38), d(n.x1, 38)) < R) n.el.classList.add('onph'); });
    navLogo.classList.toggle('onph', open && Math.max(d(650, 28), d(790, 28)) < R);
  }
  if (pvOpen) lt = false;
  nav.classList.toggle('lt', lt); cur.classList.toggle('lt', lt || pc); navLogo.classList.toggle('vivid', vivid);
  navL.classList.toggle('lt', phL || (!pvOpen && hero && (HN.left || HN.room))); navR.classList.toggle('lt', phR || (!pvOpen && hero && (HN.right || HN.room)));
  const pm = SPACE ? seg(u, .9, 1.9) : 1;   // the space stands on white (its cut-outs were made for it), easing to the house's paper as the door comes
  css(bg, { background: u > 21.1 && u < 24.5 ? '#F9F8FB' : u >= 24.5 ? '#0E0D10' : pm < 1 ? `rgb(${Math.round(255 - 14 * pm)},${Math.round(255 - 15 * pm)},${Math.round(255 - 11 * pm)})` : '#F1F0F4' });
}
let last = performance.now(), mainWas = '?', NAVI = null;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
  lenis.raf(now);
  if (!ready) return;
  if (introT < 1) introT = Math.min(1, introT + dt / 2.6);
  const target = lenis.scroll / H; su += (target - su) * (1 - Math.exp(-dt * 10)); if (Math.abs(target - su) < 1e-4) su = target;
  const u = U = clamp(uOf(su), 0, TOTAL);
  PT.sx += (PT.nx - PT.sx) * .05; PT.sy += (PT.ny - PT.sy) * .05; PT.cx += (PT.x - PT.cx) * .24; PT.cy += (PT.y - PT.cy) * .24;
  cur.style.transform = `translate(${PT.cx.toFixed(1)}px,${PT.cy.toFixed(1)}px)`;
  for (const k in SC) { const s = SC[k], on = u >= s.from && u <= s.to; if (on !== s.on) { s.on = on; s.el.classList.toggle('on', on); } }
  if (SC.hero.on) heroUpdate(u, dt);
  if (SC.rooms.on) roomsUpdate(u);
  if (SC.making.on) makingUpdate(u, dt);
  { const nr = MKV === 'c' ? seg(u, 6.5, 6.72) * (1 - seg(u, 11.9, 12.28)) : 0; css(E('grain'), { opacity: (.07 * (1 - nr)).toFixed(3) }); }
  if (SC.strip.on) { stripUpdate(u, dt); lsTick(dt); }
  if (SC.mat.on) matUpdate(u); else matCover = false;
  if (SC.arch.on) archUpdate(u);
  if (SC.close.on) closeUpdate(u, dt);
  theme(u);
  // GL: the small views first (drawn into a corner and copied out), then the full-screen scene on top
  fluTick(dt);
  if (SC.rooms.on && u > 4.1 && u < 6.2 && RV !== 'e') {
    const p = keyPiece(room); if (!p.visible && !gsap.isTweening(E('kv'))) p.visible = true;
    keyP.forEach((q) => { if (q && q.visible) q.rotation.y = q.userData.ry + Math.sin(time * .4) * .25; });
    frameTo(keyV.cam, keyV.w, keyV.h, p.userData.rad, keyV.w / 2, keyV.h * .47, ROOMS[room].sz * (RV ? RVG[RV].ks : .82) * S * DPR, 0, 1); keyV.draw();
  }
  if (SC.strip.on && u < 14.6 + 1) chV.forEach((v, i) => { if (+v.el.style.opacity > 0 || u > 12.3) { v.p.rotation.y = v.base + v.a; frameTo(v.cam, v.w, v.h, v.p.userData.rad, v.w / 2, v.h / 2, 532 * S * DPR, v.pitch || 0, 1); v.draw(); } });
  proofDraw(u);
  let main = '';
  if (SC.hero.on && u < 3.4) main = 'hero'; else if (SC.making.on && u > 6.5 && u < 12.45) main = 'making'; else if (SC.close.on && u > 24.4 && u < 26.85) main = 'close';
  if (main === 'hero') drawMain(hw.scene, hw.cam, 1);
  else if (main === 'making') drawMain(mkW.scene, mkW.cam, mkW.exposure, CHN.on && chW ? chW : null);
  else if (main === 'close') drawMain(clW.scene, clW.cam, clW.exposure);
  else if (mainWas && mainWas !== '?') clearMain();
  if (main !== mainWas) { css(gl, { visibility: main ? 'visible' : 'hidden' }); if (main !== 'making') css(gl, { filter: 'none', opacity: '1' }); mainWas = main; }
}
requestAnimationFrame(frame);

/* ======================================================================================================
   load
   ====================================================================================================== */
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
(async () => {
  let mp = 0, ip = 0; const lw = $('#load .lw'), ln = E('loadN');
  const show = () => { const p = mp * .8 + ip * .2; ln.textContent = 'OPENING THE HOUSE · ' + String(Math.round(p * 100)).padStart(3, '0'); css(lw, { filter: `blur(${(16 * (1 - p)).toFixed(2)}px)`, opacity: (.3 + .7 * p).toFixed(3) }); };
  const imgs = $$('#stage img').map((i) => i.decode ? i.decode().catch(() => {}) : Promise.resolve());
  let n = 0; imgs.forEach((p) => p.then(() => { ip = ++n / imgs.length; show(); }));
  const wood = await loadImg(PH('walnut'));
  await load((p) => { mp = p; show(); });
  if (FIELDCAM && !SPACE) await loadPhotos();   // the field's photographed pieces
  if (SPACE) spaceBuild();
  await Promise.all(imgs); await document.fonts.ready;
  // worlds
  hw = heroWorld(wood, HERO[HV]); hw.ramp = HERO[HV].ramp;
  if (HERO[HV].doorIn) hw.doorIn = HERO[HV].doorIn;
  if (HERO[HV].edgeFade) { hw.edgeFade = true; hw.items.forEach((it, i) => { const s = HERO[HV].items[i]; it.fw0 = FW(s); it.fh0 = FH(s); it.z0 = s.z; it.grp = s.grp ?? -1 - i; }); }
  mkW = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(22, 1, .01, 100), exposure: 1 }; lights(mkW.scene); mkW.ora = oraBuild(); mkW.scene.add(mkW.ora);
  if (MKV === 'c') mkW.ora.traverse((o) => { if (o.isLineSegments) o.material.color.set('#DCD6EA'); else if (o.material && o.material.uniforms && o.material.uniforms.c) o.material.uniforms.c.value.set('#DCD6EA'); });
  clW = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(22, 1, .01, 100), exposure: 0 }; clW.L = lights(clW.scene, true); clW.ora = piece('ora'); pose(clW.ora, -.5, .17); clW.ora.userData.ry = clW.ora.rotation.y; clW.ora.relight(new THREE.Vector3(-.25, 1, .35).normalize(), .3); clW.scene.add(clW.ora);   // the close chair: a soft shadow straight down into the pool of light
  keyV = new View(E('kv')); keyPiece(0).visible = true;
  chV = CH.map((d, i) => { const v = new View(E('cv' + i)), p = piece(d.k, { liquid: true, liquidCol: d.lc }); pose(p, -0.62, .17); v.scene.add(p); v.p = p; v.base = p.rotation.y; v.a = 0; v.vel = 0; return v; });
  n3V = proofBuild();
  chW = chainBuild();
  fit();
  if (MKV === 'c') mkPaint();
  // compile every material now, so nothing stutters on first sight
  [[hw.scene, hw.cam], [mkW.scene, mkW.cam], [chW.scene, chW.cam], [chW.fs, chW.fc], [clW.scene, clW.cam], [keyV.scene, keyV.cam], ...chV.map((v) => [v.scene, v.cam]), ...n3V.map((v) => [v.scene, v.cam])].forEach(([s, c]) => R.compile(s, c));
  CAP.el = E('mcap');
  mkW.ora.updateMatrixWorld(true); mkW.ora.userData.lb = new THREE.Box3().setFromObject(mkW.ora);
  const u0 = parseFloat(Q.get('u'));
  if (!isNaN(u0)) { introT = 1; lenis.scrollTo(rOf(u0) * H, { immediate: true, force: true }); su = rOf(u0); }
  ready = true;
  ln.textContent = 'OPENING THE HOUSE · 100'; css(lw, { filter: 'blur(0px)', opacity: '1' });
  gsap.to('#load', { autoAlpha: 0, duration: isNaN(u0) ? .9 : .01, delay: isNaN(u0) ? .35 : 0, ease: 'power2.inOut', onComplete() { lenis.start(); } });
  if (!isNaN(u0)) introT = 1; else introT = 0;
  window.__dbg = { mkW, clW, keyV, chV, hw, THREE, R, CHN, rOf, uOf }; window.__ready = true; window.__go = (u) => { lenis.scrollTo(rOf(u) * H, { immediate: true, force: true }); su = rOf(u); };
})();
fit();
