/* ATRIO · Space. A field of pieces that drifts toward the eye, after the rhythm of gufram.it's hero:
   - one stage with perspective 1000px; every layer is a 100vw x 75vw 4 x 3 grid holding ONE piece in one cell
   - layers sit 220px apart in depth and only ever move along z, so nothing scatters sideways: a piece grows straight out
     of its cell, most of the field stays near the middle of the window, and each one passes over the eye and loops to the back
   - the field always drifts (+2 a frame at 60 fps); the wheel adds to the target; the shown position eases to it (5% a frame)
   - a layer fades in over its first 300px past z -2000, and is never dimmed again on the way in
   No shadows anywhere: the pieces are cut-out renders on white */
(() => {
  const $ = (s) => document.querySelector(s);

  /* the door mark, as on the main site */
  const DOOR_MARK = (fs) => { const H = 92.4, W = 54, s = 9.5, r = 27, ix1 = W - s, rx = (ix1 - s) / 2, ry = r - 5, ov = 6, px = fs / 100;
    return `<svg width="${((W + 2 * ov) * px).toFixed(2)}" height="${(H * px).toFixed(2)}" viewBox="${-ov} 0 ${W + 2 * ov} ${H}" style="display:block;flex:none"><path d="M0 ${H}V${r}A${r} ${r} 0 0 1 ${W} ${r}V${H}H${ix1}V${r}A${rx} ${ry} 0 0 0 ${s} ${r}V${H}Z" fill="currentColor"/><rect x="${-ov}" y="${H - 4.6}" width="${W + 2 * ov}" height="4.6" fill="currentColor"/><circle cx="${(ix1 - rx * .4).toFixed(2)}" cy="${(H * .6).toFixed(1)}" r="4.6" fill="currentColor"/></svg>`; };
  document.querySelectorAll('.lm').forEach((el) => { el.innerHTML = DOOR_MARK(parseFloat(getComputedStyle(el).fontSize)); });

  /* the pieces, in the order they arrive: colour and kind alternate so no two neighbours match (sf- pieces: Sketchfab, credits in img/3d/sf/CREDITS.md).
     [file, name, what it is, size: the piece's longer side as a share of its cell, roughly true to scale] */
  const PIECES = [
    ['vela-tomato', 'Vela', 'Velvet sofa, tomato', .8],
    ['sf-pumpkin', 'Zucca', 'Velvet pumpkin chair, butter', .5],
    ['nube-cobalt', 'Nube', 'Silk pouf, cobalt', .46],
    ['sf-ball', 'Pianeta', 'Ball chair, red', .48],
    ['bust', 'Busto', 'Carrara marble', .34],
    ['sf-couch', 'Mezzaluna', 'Curved velvet sofa, cobalt', .78],
    ['sera-butter', 'Sera', 'Velvet loveseat, butter', .58],
    ['sf-lachaise', 'Riva', 'Sculpted lounge chair, white', .62],
    ['baroque-blush', 'Contessa', 'Lacquered armchair, blush', .5],
    ['sf-petal', 'Petalo', 'Petal armchair, rose', .48],
    ['jug-cobalt', 'Brocca', 'Glazed jug, cobalt', .32],
    ['sf-sculpt', 'Radice', 'Sculpted stool, tomato lacquer', .44],
    ['lounge', 'Pilota', 'Leather lounge chair', .54],
    ['sf-samy', 'Gomitolo', 'Knitted pouf, sage', .4],
    ['nube-tangerine', 'Nube', 'Silk pouf, tangerine', .46],
    ['sf-egg', 'Uovo', 'Egg chair, white and red', .54],
    ['fauteuil-grass', 'Duca', 'Lacquered armchair, grass', .5],
    ['sf-blossom', 'Fiore', 'Flower sofa, blush and gold', .7],
    ['vela-lilac', 'Vela', 'Velvet sofa, lilac', .8],
    ['sf-beanbag', 'Morbido', 'Velvet bean bag, cobalt', .5],
    ['barn-red', 'Faro', 'Wall light, red lacquer', .3],
    ['sf-cocoon', 'Bozzolo', 'Rattan cocoon chair', .54],
    ['aloe', 'Aloe', 'Plant in a stone pot', .26],
    ['sf-round', 'Globo', 'Lacquered ball chair, tangerine', .54],
    ['sera-sky', 'Sera', 'Velvet loveseat, sky', .58],
    ['sf-waveform', 'Marea', 'Sculpted lounge, lilac lacquer', .6],
    ['chester-plum', 'Salotto', 'Velvet sofa, plum', .74],
    ['sf-eames', 'Notturno', 'Leather lounge chair and ottoman', .72],
    ['stool-tangerine', 'Gabbia', 'Bar stool, tangerine', .42],
    ['sf-artdeco', 'Conchiglia', 'Scallop sofa, grass velvet', .76],
    ['globe', 'Luna', 'Glass pendant', .44],
    ['sf-sidetable', 'Clessidra', 'Side table, coral lacquer', .36],
    ['ora-cobalt', 'Ora', 'Lacquered chair, cobalt', .46],
    ['sf-hexpouf', 'Alveare', 'Quilted pouf, blue', .44],
    ['nube-blush', 'Nube', 'Silk pouf, blush', .46],
    ['sf-wing', 'Ala', 'Leather lounge chair, white', .58],
    ['dining-butter', 'Cena', 'Lacquered chair, butter', .44],
    ['sf-forest', 'Bosco', 'Swivel chair, blush velvet', .52],
    ['vela-sage', 'Vela', 'Velvet sofa, sage', .8],
    ['sf-mushrooms', 'Funghi', 'Glass mushroom lamps', .44],
    ['vase-tomato', 'Fiamma', 'Glazed vase, tomato', .34],
    ['sf-zigzag', 'Arlecchino', 'Patchwork chesterfield', .78],
    ['modarm', 'Sabbia', 'Oak and leather armchair', .5],
    ['sf-bean', 'Fagiolo', 'Leather bean chair, plum', .5],
    ['rocker-cobalt', 'Dondolo', 'Rocking chair, cobalt', .52],
    ['sf-stone', 'Sasso', 'Pebble cushion, grey', .32],
    ['brass', 'Ottone', 'Brass vase', .34],
    ['sf-panton', 'Onda', 'Moulded chair, red', .44],
    ['sera-grass', 'Sera', 'Velvet loveseat, grass', .58],
    ['sf-pouf', 'Fiocco', 'Velvet pouf, sky', .44],
    ['nube-ink', 'Nube', 'Silk pouf, ink', .46],
    ['sf-curve', 'Ansa', 'Curved banquette, oxblood', .74],
    ['ora-tomato', 'Ora', 'Lacquered chair, tomato', .46],
    ['sf-hug', 'Abbraccio', 'Bouclé armchair', .48],
    ['pedestal-sage', 'Colonna', 'Plant stand, sage', .42],
    ['sf-salt', 'Sale', 'Salt stone lamp', .3],
    ['ottoman-tangerine', 'Tamburo', 'Velvet ottoman, tangerine', .48],
    ['sf-morello', 'Notte', 'Bouclé armchair, ink', .48],
    ['tableround', 'Lago', 'Marble table', .6],
    ['sf-woven', 'Treccia', 'Woven leather pouffe', .4],
    ['barn-butter', 'Faro', 'Wall light, butter lacquer', .3],
    ['sf-eggpod', 'Guscio', 'Egg pod chair, black and red', .54],
    ['vela-butter', 'Vela', 'Velvet sofa, butter', .8],
    ['sf-knit', 'Maglia', 'Knitted stool', .32],
  ];
  /* the cell each layer uses, in turn: rows a b c, columns 1 to 4. Neighbours land far apart, never in the same cell */
  const SLOTS = ['c2', 'b2', 'c3', 'a3', 'b1', 'c4', 'a2', 'a4', 'b3', 'c1', 'b4', 'a1'];
  const SPACING = -220, MAX = 1000, N = PIECES.length;
  const wrap = gsap.utils.wrap((N - 2) * SPACING, MAX), clamp = gsap.utils.clamp(0, 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DRIFT = reduce ? 0 : 2;

  const flow = $('#flow');
  const items = [];

  fetch('img/space/manifest.json?v=2').then((r) => r.json()).then((man) => {
    PIECES.forEach(([id, name, sub, size], i) => {
      const [w, h] = man[id] || [1, 1];
      const pn = document.createElement('div'); pn.className = 'pn';
      const cd = document.createElement('div'); cd.className = 'cd ' + SLOTS[i % SLOTS.length];
      const im = new Image(); im.decoding = 'async'; im.alt = `${name}, ${sub.toLowerCase()}`;
      im.width = w; im.height = h;
      im.style.width = (w >= h ? size : size * w / h) * 100 + '%';
      im.src = `img/space/${id}.webp?v=2`;
      cd.append(im); pn.append(cd); flow.append(pn);
      const it = { name, sub, pn, im, z: null, mask: null, on: true };
      // a 48 x 48 alpha map, so the name tag answers to the piece itself and not to the empty corners of its box
      im.addEventListener('load', () => {
        const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data; const m = new Uint8Array(48 * 48);
        for (let k = 0; k < m.length; k++) m[k] = d[k * 4 + 3]; it.mask = m;
      }, { once: true });
      items.push(it);
    });
    place();
    requestAnimationFrame(() => flow.classList.add('on'));
    gsap.ticker.add(tick);
  });

  /* position: the target (scroll) and the shown value (y) */
  const scroll = { y: 0 }; let y = 0;
  const place = () => {
    for (let i = 0; i < items.length; i++) {
      const it = items[i], z = Math.trunc(wrap(i * SPACING + y + 150));
      if (z === it.z) continue; it.z = z;
      const vis = z > -2000;
      if (vis !== it.on) { it.on = vis; it.pn.style.visibility = vis ? '' : 'hidden'; }
      if (!vis) continue;
      it.pn.style.transform = `translate3d(-50%,-50%,${z}px)`;
      it.pn.style.opacity = clamp((z + 2000) / 300);
    }
  };
  const tick = (time, dt) => {
    const k = Math.min(dt, 64) / (1000 / 60); // the same speed at 60, 120 or 144 Hz
    scroll.y += DRIFT * k;
    y += (scroll.y - y) * (1 - Math.pow(1 - EASE, k));
    place();
    hover();
  };

  /* calm: a scroll is a nudge, not a rush. Each input counts for half, and the target never runs more than LEAD ahead of
     (or behind) what is shown, so even a hard flick gives one short, smooth surge that settles back into the slow drift */
  const PUSH = .5, LEAD = 420, EASE = .045;
  const push = (v) => { scroll.y = Math.max(y - LEAD, Math.min(y + LEAD, scroll.y + v * PUSH)); };
  addEventListener('wheel', (e) => { e.preventDefault(); push(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1)); }, { passive: false });
  let ty = null;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0].clientY; if (ty !== null) push((ty - t) * 3); ty = t; e.preventDefault(); }, { passive: false });
  addEventListener('touchend', () => { ty = null; });
  addEventListener('keydown', (e) => {
    const f = { ArrowDown: 1, PageDown: 2, ' ': 2, ArrowUp: -1, PageUp: -2 }[e.key];
    if (f) { e.preventDefault(); push(f * 440); }
  });

  /* the name tag: the nearest piece under the pointer, read from its alpha so empty corners don't count */
  const tag = $('#tag'), tagT = $('#tagT'), tagS = $('#tagS'), ul = tag.querySelector('.ul');
  let mx = -1, my = -1, cur = null;
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; tag.style.transform = `translate(${mx}px,${my}px)`; tag.classList.toggle('r', mx > innerWidth * .62); }, { passive: true });
  document.addEventListener('pointerleave', () => { mx = -1; });
  function hover() {
    let best = null;
    if (mx >= 0) for (const it of items) {
      if (!it.mask || it.z < -1700 || it.z > 860 || (best && it.z <= best.z)) continue;
      const r = it.im.getBoundingClientRect();
      if (mx < r.left || mx > r.right || my < r.top || my > r.bottom) continue;
      const u = Math.min(47, ((mx - r.left) / r.width * 48) | 0), v = Math.min(47, ((my - r.top) / r.height * 48) | 0);
      if (it.mask[v * 48 + u] > 90) best = it;
    }
    if (best === cur) return;
    cur = best;
    if (!best) { tag.classList.remove('on'); return; }
    tag.classList.remove('on');
    tagT.textContent = best.name; tagS.textContent = best.sub;
    ul.style.width = tagT.parentElement.offsetWidth + 'px';
    void tag.offsetWidth; tag.classList.add('on');
  }
})();
