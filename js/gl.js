/* ATRIO · the live 3D set.
   One WebGL renderer draws every live piece on the page, in one studio light (the same studio the still cut-outs were shot in).
   - The renderer's own canvas (#gl) is a full-viewport layer inside the stage: the hero flight, the making and the close draw there.
   - Small views (the room's key piece, the two drag cards) own a 2D canvas in the page. The renderer draws them into a corner
     of its canvas and copies the pixels across, so each one can be masked, blurred and moved like an image. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { TONES, rampLin, STOPS } from './tone.js?v=2';
export { THREE };

export const MODELS = {
  ora:    { url: 'img/3d/chair.glb', face: Math.PI, metal: /oak/i, soft: /fabric/i, defMetal: 'chrome', defSoft: '#A79EB8' },
  vela:   { url: 'img/3d/GlamVelvetSofa.glb', metal: /legs|feet/i, soft: /fabric/i, defMetal: 'pearl', defSoft: '#9F98AD', softKind: 'velvet', softNormal: 0.6 },
  sera:   { url: 'img/3d/SheenChair.glb', metal: /wood|metal/i, soft: /fabric/i, defMetal: 'chrome', defSoft: '#474155', softKind: 'velvet', softNormal: 0.5, hide: /label/i },
  nube:   { url: 'img/3d/SpecularSilkPouf.glb', soft: /silk/i, defSoft: '#65616E', softNormal: 1 },
  luce:   { url: 'img/3d/AnisotropyBarnLamp.glb', metal: /metal/i, defMetal: 'chrome' },
  tondo:  { url: 'img/3d/ph/coffee_table_round_01/coffee_table_round_01.gltf' },
  forma:  { url: 'img/3d/ph/metal_stool_02/metal_stool_02.gltf', metal: /./, defMetal: 'chrome' },
  anfora: { url: 'img/3d/ph/brass_vase_01/brass_vase_01.gltf', metal: /./, defMetal: 'pearl' },
  moda:   { url: 'img/3d/ph/modern_arm_chair_01/modern_arm_chair_01.gltf', metal: /legs/i, soft: /pillow/i, defMetal: 'noir', defSoft: '#65616E', softKind: 'velvet', softNormal: 0.5 },
};
export const METAL = {
  chrome: { color: '#EDEDEF', roughness: 0.05 },
  steel: { color: '#D2D2D4', roughness: 0.2 },
  pearl: { color: '#D0CDD6', roughness: 0.08 },
  smoke: { color: '#9A97A0', roughness: 0.1 },
  noir: { color: '#474649', roughness: 0.08 },
  /* coloured metals for the liquid-metal field: anodised steel, deep enough to stay sharp on the pale paper. No clear coat:
     a coat mirrors the bright studio untinted, so flat tops went white; bare metal keeps its colour in every reflection */
  graphite: { color: '#4E4C57', roughness: 0.24, cc: 0, env: 0.56 },
  iris: { color: '#6B4FD8', roughness: 0.24, cc: 0, env: 0.56 },
  plum: { color: '#6E2A6C', roughness: 0.24, cc: 0, env: 0.56 },
  cobalt: { color: '#2645A8', roughness: 0.24, cc: 0, env: 0.56 },
  rose: { color: '#B23468', roughness: 0.24, cc: 0, env: 0.56 },
  brass: { color: '#A87A30', roughness: 0.22, cc: 0, env: 0.8 },
  onyx: { color: '#2A292F', roughness: 0.2, cc: 0, env: 0.56 },   // noir for seats and bodies: no coat, so a seat stays black on top   // the studio dimmed in it a little, so tops keep their colour
};
export const SOFT = { iris: '#A79EB8', mist: '#DAD6E1', dusk: '#65616E', deep: '#474155', lilac: '#958DA6', pale: '#BEB8CA' };

/* ---------- renderer and studio ---------- */
export const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
R.outputColorSpace = THREE.SRGBColorSpace;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.setPixelRatio(1);
R.localClippingEnabled = true;
R.setClearColor(0x000000, 0);

function studio() {
  const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ float y = p.y; vec3 top = vec3(1.06,1.05,1.1), mid = vec3(.47,.46,.51), flo = vec3(.05,.048,.058);'
      + ' vec3 c = y > 0. ? mix(mid, top, smoothstep(0., .75, y)) : mix(mid, flo, smoothstep(0., .22, -y)); gl_FragColor = vec4(c,1.); }' })));
  const box = (w, h, x, y, z, k, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(k * 0.97, k * 0.96, k); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); sc.add(m); };
  box(9, 9, 0, 9, 0, 3.2, 0, Math.PI / 2);
  box(1.6, 12, -9, 3, 2, 6.0, Math.PI / 2);
  box(1.2, 12, 9, 3, -1, 3.6, -Math.PI / 2);
  box(10, 4, 0, 2.5, 12, 1.3);
  box(6, 10, 2, 4, -12, 2.4);
  const flag = (w, h, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x040405, side: THREE.DoubleSide })); m.position.set(x, 3, z); m.rotation.y = ry; sc.add(m); };
  flag(2.2, 14, -7, -7, Math.PI / 4); flag(2.2, 14, 7, 7, Math.PI / 4); flag(1.4, 14, 10, -4, -Math.PI / 2.4);
  return sc;
}
const pm = new THREE.PMREMGenerator(R);
export const ENV = pm.fromScene(studio(), 0.02).texture;

export function lights(scene, pool = false) {
  const key = new THREE.DirectionalLight(0xf5f3fa, pool ? 3.2 : 1.85); key.position.set(-1.6, 3.2, 2.2);
  const fill = new THREE.DirectionalLight(0xe9eefb, pool ? 0.1 : 0.24); fill.position.set(2.5, 1.2, 1.5);
  const rim = new THREE.DirectionalLight(0xffffff, pool ? 1.6 : 0.8); rim.position.set(0.5, 2.2, -2.8);
  scene.add(key, fill, rim); scene.environment = ENV; scene.environmentIntensity = pool ? 0.3 : 0.62;
  return { key, fill, rim };
}

/* ---------- models ---------- */
const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/'));
export const M = {};
export async function load(onProgress) {
  const names = Object.keys(MODELS); let done = 0;
  await Promise.all(names.map(async (name) => {
    const d = MODELS[name], g = await loader.loadAsync(d.url), root = g.scene;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3());
    root.position.set(-c.x, -box.min.y, -c.z); root.updateMatrixWorld(true);
    const parts = [];
    root.traverse((o) => { if (o.isMesh) parts.push({ mesh: o, mat: o.material, mname: o.material.name || '' }); });
    const b2 = new THREE.Box3().setFromObject(root);
    M[name] = { parts, d, size: b2.getSize(new THREE.Vector3()), sphere: b2.getBoundingSphere(new THREE.Sphere()), box: b2 };
    onProgress && onProgress(++done / names.length);
  }));
}

/* ---------- photographed pieces (the field) ----------
   Cut-outs of real product photographs, lifted off their backgrounds. Each stands as a flat card facing the camera, as the
   pieces do on gufram.it, sized so its bounding disc (half its diagonal) plays the part of a model's bounding sphere. */
export const PHOTOS = { curva: [718, 917], zeta: [590, 820], arco: [881, 778], cono: [596, 830], spira: [892, 872], cigno: [599, 488], volta: [857, 705], onda: [423, 304], fiore: [958, 670], guscio: [724, 758] };
export async function loadPhotos() {
  const tl = new THREE.TextureLoader();
  await Promise.all(Object.entries(PHOTOS).map(async ([name, [w, h]]) => {
    const tex = await tl.loadAsync('img/cut/' + name + '.png?v=3');
    tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 8;   // the shader reads the sRGB values as they are
    const d = Math.hypot(w, h), pw = 2 * w / d, ph = 2 * h / d, box = new THREE.Box3(new THREE.Vector3(-pw / 2, -ph / 2, 0), new THREE.Vector3(pw / 2, ph / 2, 0));
    M[name] = { photo: true, tex, d: {}, parts: [], size: new THREE.Vector3(pw, ph, .01), sphere: new THREE.Sphere(new THREE.Vector3(), 1), box };
  }));
}
let footTex = null;
function footTexture() {   // a soft, plain contact shadow under a photographed piece: no grain
  if (footTex) return footTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 32, 0, 128, 32, 128); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.setTransform(1, 0, 0, .25, 0, 24); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return (footTex = new THREE.CanvasTexture(c));
}
const PHOTO_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const PHOTO_FS = `uniform sampler2D map; uniform vec3 c0, c1, c2, c3; uniform float k, op; varying vec2 vUv;
  vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
  void main(){
    vec4 t = texture2D(map, vUv); if (t.a < .003) discard;
    vec3 s = t.rgb / t.a;                                                     // the photo's own sRGB values
    float L = clamp((dot(s, vec3(.2126, .7152, .0722)) - .5) * k + .5, 0., 1.);
    vec3 c = L < ${STOPS[1].toFixed(3)} ? mix(c0, c1, L / ${STOPS[1].toFixed(3)}) : L < ${STOPS[2].toFixed(3)} ? mix(c1, c2, (L - ${STOPS[1].toFixed(3)}) / ${(STOPS[2] - STOPS[1]).toFixed(3)}) : mix(c2, c3, (L - ${STOPS[2].toFixed(3)}) / ${(STOPS[3] - STOPS[2]).toFixed(3)});
    float a = t.a * op; gl_FragColor = vec4(enc(c) * a, a);                   // premultiplied
  }`;
function photoPiece(name, o) {
  const md = M[name], t = TONES[o.tone] || TONES.ink, Rm = rampLin(t), V = (i) => ({ value: new THREE.Vector3(...Rm[i]) });
  const U = { map: { value: md.tex }, c0: V(0), c1: V(1), c2: V(2), c3: V(3), k: { value: t.k }, op: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PHOTO_VS, fragmentShader: PHOTO_FS, transparent: true, depthWrite: false, premultipliedAlpha: true });
  const outer = new THREE.Group(), pw = md.size.x, ph = md.size.y;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat); outer.add(card);
  const shMat = new THREE.MeshBasicMaterial({ map: footTexture(), color: 0x1B1A1D, transparent: true, depthWrite: false, opacity: .22 });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(pw * .92, pw * .2), shMat); sh.position.set(0, -ph / 2 + pw * .035, -.002); outer.add(sh);
  outer.userData = { name, rad: 1, H: ph, kind: 'photo', metals: [], softs: [] };
  outer.photo = true; outer.yaw0 = 0;
  outer.setFinish = () => {}; outer.relight = () => {};
  let op = 1;
  outer.setOpacity = (v) => { if (Math.abs(v - op) < 1e-3) return; op = v; U.op.value = v; shMat.opacity = .22 * v; };
  outer.setOrder = (r) => { sh.renderOrder = 2 * r; card.renderOrder = 2 * r + 1; };
  return outer;
}

/* ---------- finishes ---------- */
const WHITE = new THREE.Color('#FFFFFF');
export function metalMat(base, f) {
  const p = METAL[f] || METAL.chrome;
  const m = new THREE.MeshPhysicalMaterial({ color: p.color, metalness: 1, roughness: p.roughness, clearcoat: p.cc ?? 0.6, clearcoatRoughness: 0.05, envMapIntensity: p.env ?? 1 });
  if (base.normalMap && base.normalScale) { m.normalMap = base.normalMap; m.normalScale = base.normalScale.clone().multiplyScalar(0.25); }
  return m;
}
export function softMat(base, col, kind, nk = 0) {
  const c = new THREE.Color(col);
  const m = new THREE.MeshPhysicalMaterial({
    color: c, metalness: 0, roughness: kind === 'velvet' ? 0.62 : 0.26,
    sheen: 1, sheenColor: c.clone().lerp(WHITE, kind === 'velvet' ? 0.55 : 0.75), sheenRoughness: kind === 'velvet' ? 0.38 : 0.18,
    specularIntensity: kind === 'velvet' ? 0.45 : 1, specularColor: new THREE.Color('#F6F4F9'), clearcoat: kind === 'velvet' ? 0.05 : 0.35, clearcoatRoughness: 0.32,
  });
  if (base.normalMap && nk) { m.normalMap = base.normalMap; m.normalScale = base.normalScale.clone().multiplyScalar(nk); }
  return m;
}

/* each model's own fine contact shadow, rendered once from under the floor: every surface is shaded by how close it is to the
   ground, so the feet leave crisp dark points and the seat a faint wide shade; then softened a little. Like a studio shot. */
const FP = {};
function footprint(name) {
  if (FP[name]) return FP[name];
  const md = M[name], sz = md.size, H = sz.y, w = sz.x * 1.9 + H * .3, d = sz.z * 1.9 + H * .3, res = 256;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uH: { value: H } },
    vertexShader: 'uniform float uH; varying float vY; void main() { vec4 w = modelMatrix * vec4(position, 1.); vY = max(w.y, 0.) / uH; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying float vY; void main() { float a = exp(-vY / .028) + .3 * exp(-vY / .22); gl_FragColor = vec4(vec3(a), 1.); }' });
  const sc = new THREE.Scene();
  for (const p of md.parts) { if (md.d.hide && md.d.hide.test(p.mname)) continue; const m = new THREE.Mesh(p.mesh.geometry, mat); m.matrixAutoUpdate = false; m.matrix.copy(p.mesh.matrixWorld); m.frustumCulled = false; sc.add(m); }
  // from below, looking up: screen right = +x, screen up = +z, so the read-back rows (bottom first) land the right way round
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, .00001, H * 4); cam.position.set(0, -.0002, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 1, 0);
  const rt = new THREE.WebGLRenderTarget(res, res), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), sci = R.getScissorTest(), prev = R.getRenderTarget();
  R.setRenderTarget(rt); R.setScissorTest(false); R.setClearColor(0x000000, 1); R.clear(); R.render(sc, cam);
  const buf = new Uint8Array(res * res * 4); R.readRenderTargetPixels(rt, 0, 0, res, res, buf);
  R.setRenderTarget(prev); R.setClearColor(cc, ca); R.setScissorTest(sci); rt.dispose(); mat.dispose();
  const c0 = document.createElement('canvas'); c0.width = c0.height = res; const x0 = c0.getContext('2d'), id = x0.createImageData(res, res);
  for (let i = 0; i < res * res; i++) { id.data[i * 4] = 52; id.data[i * 4 + 1] = 48; id.data[i * 4 + 2] = 62; id.data[i * 4 + 3] = buf[i * 4] * .62; }
  x0.putImageData(id, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = res; const x = c.getContext('2d');
  x.filter = 'blur(4.6px)'; x.globalAlpha = .86; x.drawImage(c0, 0, 0); x.filter = 'blur(19px)'; x.globalAlpha = .46; x.drawImage(c0, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (FP[name] = { t, w, d });
}

/* a cast shadow from one large soft light, the way a softbox throws it on a studio floor. The piece is projected onto the floor
   along 64 directions spread across the light's face and the hits are averaged, so the shadow is crisp where a foot meets the
   floor and opens into a soft penumbra the higher the part that throws it (contact hardening, like a photograph). A tight
   occlusion term darkens the very point of contact. L is the direction toward the light in the model's own frame. */
/* fine, still grain inside every shadow, as on a photographic print: a fixed pattern on the screen's own pixels (it never
   moves or flickers), which lifts and darkens the shadow's alpha a little, pixel by pixel */
export function grainy(m, k = 0) {
  if (!k) return m;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q = floor(gl_FragCoord.xy);
        float g = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453) + fract(sin(dot(q + 17.0, vec2(39.346, 11.135))) * 24634.6345) - 1.0;
        diffuseColor.a *= clamp(1.0 + ${k.toFixed(2)} * g, 0.0, 2.0); }`);
  };
  m.customProgramCacheKey = () => 'grainy' + k;
  return m;
}
const SS = {};
export function softShadow(name, L, spread = .2) {
  const key = `${name}:${L.x.toFixed(2)},${L.y.toFixed(2)},${L.z.toFixed(2)}`;
  if (SS[key]) return SS[key];
  const md = M[name], b = md.box, H = md.size.y, ox = -L.x / L.y * H, oz = -L.z / L.y * H, pen = H * spread / L.y * 1.2 + H * .1;
  const ax = Math.min(b.min.x, b.min.x + ox) - pen, bx = Math.max(b.max.x, b.max.x + ox) + pen;
  const az = Math.min(b.min.z, b.min.z + oz) - pen, bz = Math.max(b.max.z, b.max.z + oz) + pen;
  // room round the shadow for the blur: a tenth of its longer side on every edge, so the haze fades out before the canvas ends
  const pad = Math.max(bx - ax, bz - az) * .1, w = bx - ax + 2 * pad, d = bz - az + 2 * pad, cx = (ax + bx) / 2, cz = (az + bz) / 2, res = 768;
  const RW = w >= d ? res : Math.max(64, Math.round(res * w / d)), RH = w >= d ? Math.max(64, Math.round(res * d / w)) : res;
  const B = new THREE.Vector4(cx, cz, w / 2, d / 2), N = 64, uL = { value: new THREE.Vector3() };
  const cast = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilFail: THREE.KeepStencilOp,
    uniforms: { uL, uB: { value: B }, uK: { value: 1 / N } },
    vertexShader: 'uniform vec3 uL; uniform vec4 uB; void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 q = w.xyz - uL * (max(w.y, 0.) / uL.y); gl_Position = vec4((q.x - uB.x) / uB.z, (q.z - uB.y) / uB.w, 0., 1.); }',
    fragmentShader: 'uniform float uK; void main() { gl_FragColor = vec4(uK, uK, uK, 1.); }' });
  const occ = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uH: { value: H }, uB: { value: B } },
    vertexShader: 'uniform float uH; uniform vec4 uB; varying float vY; void main() { vec4 w = modelMatrix * vec4(position, 1.); vY = max(w.y, 0.) / uH; gl_Position = vec4((w.x - uB.x) / uB.z, (w.z - uB.y) / uB.w, vY * 2. - 1., 1.); }',
    fragmentShader: 'varying float vY; void main() { float a = exp(-vY / .018) + .25 * exp(-vY / .07); gl_FragColor = vec4(vec3(a), 1.); }' });
  const sc = new THREE.Scene();
  for (const p of md.parts) { if (md.d.hide && md.d.hide.test(p.mname)) continue; const m = new THREE.Mesh(p.mesh.geometry, cast); m.matrixAutoUpdate = false; m.matrix.copy(p.mesh.matrixWorld); m.matrixWorld.copy(p.mesh.matrixWorld); m.frustumCulled = false; sc.add(m); }
  const cam = new THREE.Camera();
  const rtC = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, stencilBuffer: true, depthBuffer: true });
  const rtO = new THREE.WebGLRenderTarget(RW, RH, { depthBuffer: true }), rtF = new THREE.WebGLRenderTarget(RW, RH);
  const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), sci = R.getScissorTest(), prev = R.getRenderTarget(), ac = R.autoClear;
  R.autoClear = false; R.setScissorTest(false); R.setClearColor(0x000000, 1);
  // the light's face: a disc of directions round L (a Vogel spiral, so the samples cover it evenly)
  const u = new THREE.Vector3(0, 1, 0).cross(L); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const v = new THREE.Vector3().crossVectors(L, u).normalize();
  R.setRenderTarget(rtC); R.clear(true, true, true);
  for (let j = 0; j < N; j++) {
    const r = Math.sqrt((j + .5) / N) * spread, a = j * 2.39996323;
    uL.value.copy(L).addScaledVector(u, r * Math.cos(a)).addScaledVector(v, r * Math.sin(a)).normalize();
    R.clear(false, false, true); R.render(sc, cam);
  }
  sc.children.forEach((m) => { m.material = occ; });
  R.setRenderTarget(rtO); R.clear(true, true, true); R.render(sc, cam);
  // combine: the cast shadow (never fully black: the room's own light fills it) and the contact under it
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tC: { value: rtC.texture }, tO: { value: rtO.texture } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D tC, tO; varying vec2 vU; void main() { float c = clamp(texture2D(tC, vU).r, 0., 1.), o = texture2D(tO, vU).r;'
      + ' float a = 1. - (1. - .26 * pow(c, 1.3)) * (1. - .4 * o); gl_FragColor = vec4(vec3(a), 1.); }' }));
  const qs = new THREE.Scene(); qs.add(q);
  R.setRenderTarget(rtF); R.clear(true, true, true); R.render(qs, cam);
  const buf = new Uint8Array(RW * RH * 4); R.readRenderTargetPixels(rtF, 0, 0, RW, RH, buf);
  R.setRenderTarget(prev); R.setClearColor(cc, ca); R.setScissorTest(sci); R.autoClear = ac;
  [rtC, rtO, rtF].forEach((t) => t.dispose()); cast.dispose(); occ.dispose(); q.material.dispose(); q.geometry.dispose();
  const c0 = document.createElement('canvas'); c0.width = RW; c0.height = RH; const x0 = c0.getContext('2d'), id = x0.createImageData(RW, RH);
  for (let i = 0; i < RW * RH; i++) { id.data[i * 4] = 52; id.data[i * 4 + 1] = 48; id.data[i * 4 + 2] = 62; id.data[i * 4 + 3] = buf[i * 4]; }
  x0.putImageData(id, 0, 0);
  const c = document.createElement('canvas'); c.width = RW; c.height = RH; const x = c.getContext('2d');
  // silky and well blurred, like a long-lens photograph: a soft body and a wide, faint haze round it, no grain
  x.filter = `blur(${(res / 768 * 14).toFixed(2)}px)`; x.globalAlpha = .78; x.drawImage(c0, 0, 0); x.globalAlpha = .42; x.filter = `blur(${(res / 768 * 34).toFixed(2)}px)`; x.drawImage(c0, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (SS[key] = { t, w, d, cx, cz });
}

/* the liquid arrival (after Noho's cards): the piece forms out of a glow as if poured. Every vertex is moved in world space,
   scaled by uLq (1 liquid, 0 set); uLp washes the colour toward the glow it comes out of. One uniform set per piece. */
function liquidize(m, U) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `uniform float uLq, uLt, uLr;
      /* Noho's arrival, read off the recording frame by frame: the legs reach out and down past where they will stand, like
         long tentacles, and a wave runs down each of them, larger toward its tip. The back spreads and its edge flaps like
         cloth. No twist. As k runs out the legs draw in and still */
      vec3 lqMove(vec3 w) {
        if (uLq <= 0.) return w;
        float k = uLq; vec3 q = w / uLr;
        float low = smoothstep(.15, -1., q.y), high = smoothstep(.1, 1., q.y), a = atan(q.z, q.x), r = length(q.xz);
        float k2 = k * k;   // the reach goes before the wriggle does, so the legs are back in the frame while they still move
        w.y -= low * low * k2 * .55 * uLr;
        w.xz *= 1. + k2 * (.5 * low + .22 * high);
        float ph = q.y * 8.5 + uLt * 5., amp = k * uLr * (.03 + .32 * low + .12 * high);
        w.x += sin(ph + a * 2.) * amp;
        w.z += cos(ph * .9 + a * 3.) * amp;
        w.y += sin(a * 3. + uLt * 3.1 + r * 5.) * k * uLr * (.025 + .1 * high);
        return w;
      }
` + sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
      vec4 lqW = modelMatrix * mvPosition; lqW.xyz = lqMove(lqW.xyz);
      mvPosition = viewMatrix * lqW;
      gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'uniform float uLp; uniform vec3 uLc;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, uLc, uLp);`);
  };
  m.customProgramCacheKey = () => 'liquid';
}

/* long thin triangles (a straight tube's sides run the whole leg) cannot bend, only shear, so for the liquid arrival every
   triangle longer than maxLen is split along its longest edge until none is; normals and uvs are carried across. Only the long
   ones are touched; the result is cached on the source geometry */
function tessellate(src, maxLen) {
  const key = 'tess' + maxLen.toFixed(5); if (src.userData[key]) return src.userData[key];
  if (src.groups.length > 1) return src;
  const g = src.index ? src.toNonIndexed() : src, keys = Object.keys(g.attributes), A = keys.map((k) => g.attributes[k]);
  const P = g.attributes.position.array, n = g.attributes.position.count / 3, m2 = maxLen * maxLen, pi = keys.indexOf('position');
  const comp = (at, i, c) => (at.normalized ? [at.getX, at.getY, at.getZ, at.getW][c].call(at, i) : at.array[i * at.itemSize + c]);
  const out = keys.map(() => []), vert = (i) => A.map((at) => { const r = []; for (let c = 0; c < at.itemSize; c++) r.push(comp(at, i, c)); return r; });
  const mid = (u, v) => u.map((x, k) => x.map((y, c) => (y + v[k][c]) / 2));
  const d2 = (u, v) => { const a = u[pi], b = v[pi]; return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; };
  const dr = (i, j) => (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2;
  let added = 0;
  for (let f = 0; f < n; f++) {
    const i = f * 3;
    if (Math.max(dr(i, i + 1), dr(i + 1, i + 2), dr(i + 2, i)) <= m2) {
      for (let v = i; v < i + 3; v++) A.forEach((at, k) => { for (let c = 0; c < at.itemSize; c++) out[k].push(comp(at, v, c)); });
      continue;
    }
    const st = [[vert(i), vert(i + 1), vert(i + 2)]];
    while (st.length) {
      const [a, b, c] = st.pop(), ab = d2(a, b), bc = d2(b, c), ca = d2(c, a), mx = Math.max(ab, bc, ca);
      if (mx <= m2) { [a, b, c].forEach((vx) => vx.forEach((x, k) => out[k].push(...x))); added++; continue; }
      if (mx === ab) { const m = mid(a, b); st.push([a, m, c], [m, b, c]); }
      else if (mx === bc) { const m = mid(b, c); st.push([b, m, a], [m, c, a]); }
      else { const m = mid(c, a); st.push([c, m, b], [m, a, b]); }
    }
  }
  const t = new THREE.BufferGeometry();
  keys.forEach((k, j) => t.setAttribute(k, new THREE.Float32BufferAttribute(out[j], A[j].itemSize)));
  t.computeBoundingSphere(); t.computeBoundingBox();
  return (src.userData[key] = t);
}

/* A piece: an outer group whose origin is the centre of the model's bounding sphere, so it turns about its middle.
   p.setFinish({ metal, soft }) recolours the real materials. p.setOpacity(o) fades it. */
export function piece(name, o = {}) {
  if (M[name] && M[name].photo) return photoPiece(name, o);
  const md = M[name], d = md.d, outer = new THREE.Group(), inner = new THREE.Group();
  const kind = o.softKind || d.softKind || 'silk', metals = [], softs = [], all = [], cols = [], pres = [];
  const LQ = o.liquid ? { uLq: { value: 0 }, uLt: { value: 0 }, uLr: { value: md.sphere.radius }, uLp: { value: 0 }, uLc: { value: new THREE.Color(o.liquidCol || '#F3F1F7') } } : null;
  for (const p of md.parts) {
    if (d.hide && d.hide.test(p.mname)) continue;
    let mat;
    if (d.metal && d.metal.test(p.mname) && o.metal !== false) { mat = metalMat(p.mat, o.metal || d.defMetal); metals.push(mat); }
    else if (d.soft && d.soft.test(p.mname) && o.softMetal) { mat = metalMat(p.mat, o.softMetal); metals.push(mat); }   // the whole piece cast in polished metal
    else if (d.soft && d.soft.test(p.mname) && (o.soft || d.defSoft)) { mat = softMat(p.mat, o.soft || d.defSoft, kind, d.softNormal || 0); softs.push(mat); }
    else mat = p.mat.clone();
    all.push(mat); if (LQ) liquidize(mat, LQ);
    const geo = LQ ? tessellate(p.mesh.geometry, md.sphere.radius * .045 / new THREE.Vector3().setFromMatrixScale(p.mesh.matrixWorld).x) : p.mesh.geometry;
    const mesh = new THREE.Mesh(geo, mat); mesh.matrixAutoUpdate = false; mesh.matrix.copy(p.mesh.matrixWorld);
    inner.add(mesh); cols.push(mesh);
    const pm = new THREE.Mesh(p.mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, side: mat.side }));
    pm.matrixAutoUpdate = false; pm.matrix.copy(p.mesh.matrixWorld); pm.visible = false; inner.add(pm); pres.push(pm);
  }
  if (o.shadow !== false && name !== 'luce') {
    const fp = footprint(name), sz = md.size, sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), grainy(new THREE.MeshBasicMaterial({ map: fp.t, transparent: true, depthWrite: false, toneMapped: false, opacity: o.shadowK ?? 1 })));
    sh.rotation.x = -Math.PI / 2; sh.position.y = sz.y * .002; sh.scale.set(fp.w, fp.d, 1); sh.renderOrder = -1; sh.material.userData.shadow = 1; inner.add(sh); outer.shadow = sh;
    all.push(sh.material);
  }
  const c = md.sphere.center; inner.position.set(-c.x, -c.y, -c.z);
  outer.add(inner);
  outer.userData = { name, rad: md.sphere.radius, H: md.size.y, kind, metals, softs };
  outer.lq = LQ;
  outer.setFinish = (f = {}) => {
    if (f.metal) { const p = METAL[f.metal]; metals.forEach((m) => { m.color.set(p.color); m.roughness = p.roughness; }); }
    if (f.soft) { const cc = new THREE.Color(f.soft); softs.forEach((m) => { m.color.copy(cc); m.sheenColor.copy(cc).lerp(WHITE, kind === 'velvet' ? 0.55 : 0.75); }); }
  };
  let op = 1;
  const shK = o.shadowK ?? 1;
  outer.setOpacity = (v) => { if (Math.abs(v - op) < 1e-3) return; op = v; const t = v < 0.999; all.forEach((m) => { if (m.userData.shadow) { m.opacity = v * shK; return; } if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = v; }); pres.forEach((m) => { m.visible = t; }); };
  // the order pieces are drawn in while they fade (far ones first): each one's depth copy, then the piece itself
  outer.setOrder = (r) => { pres.forEach((m) => { m.renderOrder = 2 * r; }); cols.forEach((m) => { m.renderOrder = 2 * r + 1; }); };
  outer.yaw0 = -(d.face || 0);   // turn this much to face the camera
  // once posed: throw the shadow of a light in the world (a direction toward it), as it falls in this piece's own frame
  outer.relight = (Lw, spread = .2) => {
    const sh = outer.shadow; if (!sh) return;
    const L = Lw.clone().applyQuaternion(outer.quaternion.clone().invert()); L.y = Math.max(L.y, .25); L.normalize();
    const S = softShadow(name, L, spread); sh.material.map = S.t; sh.material.needsUpdate = true;
    sh.position.set(S.cx, md.size.y * .002, S.cz); sh.scale.set(S.w, S.d, 1);
  };
  return outer;
}
/* the same look as a still: yaw = how far round the camera has walked, pitch = how far it looks down (shot() in tools/products.js) */
export function pose(p, yaw = -0.62, pitch = 0.17) { p.rotation.set(0, 0, 0); p.rotation.order = 'XYZ'; p.rotation.x = pitch; p.rotation.y = p.yaw0 - yaw; }

/* ---------- the Ora, buildable: plan / line / clay / steel and silk, all on one mesh ---------- */
export function oraBuild(lineCol = '#8A888D') {
  const md = M.ora, d = md.d, outer = new THREE.Group(), inner = new THREE.Group();
  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);            // finished below this height
  const clayTop = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);        // clay up to the fill height
  const clayBot = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);         // and above the finish line
  const clay = new THREE.MeshStandardMaterial({ color: '#E6E4E9', roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: [clayTop, clayBot] });
  const U = { c: { value: new THREE.Color(lineCol) }, t: { value: 0.0014 }, a: { value: 1 } };
  const outline = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, uniforms: U, depthWrite: false,
    vertexShader: 'uniform float t; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix*normal); mv.xyz += n * t * -mv.z; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 c; uniform float a; void main(){ gl_FragColor = vec4(c,a); }' });
  const edgeMat = new THREE.LineBasicMaterial({ color: lineCol, transparent: true, opacity: 0.85 });
  const prepass = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide });
  const metals = [], softs = [], finals = [], lineObjs = [], pre = [];
  for (const p of md.parts) {
    const add = (obj) => { obj.matrixAutoUpdate = false; obj.matrix.copy(p.mesh.matrixWorld); inner.add(obj); return obj; };
    let mat;
    if (d.metal.test(p.mname)) { mat = metalMat(p.mat, 'chrome'); metals.push(mat); } else if (d.soft.test(p.mname)) { mat = softMat(p.mat, SOFT.iris, 'silk'); mat.sheenColor.copy(mat.color).lerp(WHITE, 0.5); softs.push(mat); } else mat = p.mat.clone();
    mat.clippingPlanes = [cut]; finals.push(add(new THREE.Mesh(p.mesh.geometry, mat)));
    add(new THREE.Mesh(p.mesh.geometry, clay)).userData.clay = true;
    pre.push(add(new THREE.Mesh(p.mesh.geometry, prepass)));
    lineObjs.push(add(new THREE.Mesh(p.mesh.geometry, outline)));
    lineObjs.push(add(new THREE.LineSegments(new THREE.EdgesGeometry(p.mesh.geometry, 38), edgeMat)));
  }
  const c = md.sphere.center; inner.position.set(-c.x, -c.y, -c.z); outer.add(inner);
  outer.userData = { rad: md.sphere.radius, H: md.size.y, name: 'ora' };
  outer.yaw0 = -(d.face || 0);
  const v = new THREE.Vector3();
  /* fill: clay height 0..1, polish: finish height 0..1, line: line opacity */
  outer.setBuild = (fill, polish, line) => {
    outer.updateMatrixWorld(true);
    const s = outer.scale.y, y0 = inner.localToWorld(v.set(0, 0, 0)).y, H = md.size.y * s * 1.002;
    const hF = y0 - 0.001 + H * polish, hC = y0 - 0.001 + H * fill;
    cut.constant = hF; clayTop.constant = hC; clayBot.constant = -hF;
    U.a.value = line; edgeMat.opacity = 0.85 * line;
    lineObjs.forEach((o) => { o.visible = line > 0.003; });
    pre.forEach((o) => { o.visible = line > 0.003; });   // the hidden-line depth pass is only needed while lines show
  };
  outer.setFinish = (f = {}) => {
    if (f.metal) { const p = METAL[f.metal]; metals.forEach((m) => { m.color.set(p.color); m.roughness = p.roughness; }); }
    if (f.soft) { const cc = new THREE.Color(f.soft); softs.forEach((m) => { m.color.copy(cc); m.sheenColor.copy(cc).lerp(WHITE, 0.5); }); }   // a lighter sheen, so the silk you pick reads clearly
  };
  outer.setStroke = (t) => { U.t.value = t; };
  /* leg tips in the model's own space (lowest frame points, one per quarter), for the four plan points */
  const tips = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]].map(() => new THREE.Vector3(0, Infinity, 0));
  for (const p of md.parts) {
    if (!d.metal.test(p.mname)) continue;
    const pos = p.mesh.geometry.attributes.position, w = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      w.fromBufferAttribute(pos, i).applyMatrix4(p.mesh.matrixWorld);
      if (w.y > md.size.y * 0.06) continue;
      const q = (w.x > 0 ? 1 : 0) + (w.z > 0 ? 2 : 0);
      if (w.y < tips[q].y) tips[q].copy(w);
    }
  }
  outer.tips = tips.map((t) => t.clone().sub(c));   // relative to the outer origin (before rotation and scale)
  outer.inner = inner;
  return outer;
}

/* ---------- framing: put a piece's bounding sphere into a screen rectangle ----------
   cam: perspective camera of a W x H (px) viewport. cx, cy, size in screen px. fit 1 = sphere touches the box. */
export function frameTo(cam, W, H, rad, cx, cy, size, pitch = 0, fit = 1) {
  const f = (cam.fov * Math.PI) / 360, D = (rad * 2 * fit * H) / (size * 2 * Math.tan(f));
  cam.aspect = W / H;
  cam.position.set(0, Math.sin(pitch) * D, Math.cos(pitch) * D); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
  cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
  cam.near = Math.max(0.01, D - rad * 4); cam.far = D + rad * 4; cam.updateProjectionMatrix();
  return D;
}

/* ---------- views: draw into the corner of the renderer's canvas, copy into the view's own canvas ---------- */
export class View {
  constructor(canvas, { fov = 22, pool = false, exposure = 1 } = {}) {
    this.el = canvas; this.ctx = canvas.getContext('2d');
    this.scene = new THREE.Scene(); this.L = lights(this.scene, pool);
    this.cam = new THREE.PerspectiveCamera(fov, 1, 0.01, 100); this.exposure = exposure; this.w = 1; this.h = 1;
  }
  size(w, h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (this.el.width !== w || this.el.height !== h) { this.el.width = w; this.el.height = h; } this.w = w; this.h = h; }
  draw() {
    const { w, h } = this, Hc = R.domElement.height;
    if (w > R.domElement.width || h > Hc) return;
    R.setScissorTest(true); R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.toneMappingExposure = this.exposure;
    R.clear(); R.render(this.scene, this.cam);
    this.ctx.clearRect(0, 0, w, h); this.ctx.drawImage(R.domElement, 0, Hc - h, w, h, 0, 0, w, h);
  }
}
/* draw a scene straight onto the renderer's own (visible) canvas, full size */
export function drawMain(scene, cam, exposure = 1, under = null) {
  const c = R.domElement; R.setScissorTest(false); R.setViewport(0, 0, c.width, c.height); R.toneMappingExposure = exposure; R.clear();
  if (!under) { R.render(scene, cam); return; }
  // something drawn first, underneath (the making's photo ring): the scene then goes on top of it
  // (under.draw, when it has one, draws it its own way: the making's stream goes through a frame of its own first)
  const ac = R.autoClear; R.autoClear = false; if (under.draw) under.draw(); else R.render(under.scene, under.cam); R.clearDepth(); R.render(scene, cam); R.autoClear = ac;
}
export function clearMain() { const c = R.domElement; R.setScissorTest(false); R.setViewport(0, 0, c.width, c.height); R.clear(); }

/* ---------- the hero world: pieces in depth, and a smoked-oak door at the end ---------- */
export const CODE = { ora: 'ORA', vela: 'VEL', anfora: 'ANF', sera: 'SER', nube: 'NUB', forma: 'FOR', luce: 'LUC', tondo: 'TON', moda: 'MOD',
  curva: 'CUR', zeta: 'ZET', arco: 'ARC', cono: 'CON', spira: 'SPI', cigno: 'CIG', volta: 'VOL', onda: 'OND', fiore: 'FIO', guscio: 'GUS' };
export const ZD = 6000, DOOR = { W: 470, H: 900, OW: 400, OH: 860, Y: -20 };

function doorTexture(img) {
  // the leaf: smoked oak with two recessed panels (a dark groove and a pale lip), drawn once into a texture
  const c = document.createElement('canvas'); c.width = 800; c.height = 1720; const x = c.getContext('2d');
  const s = Math.max(c.width / img.width, c.height / img.height); x.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
  x.fillStyle = 'rgba(20,18,24,.38)'; x.fillRect(0, 0, c.width, c.height);
  const pan = (y0, y1) => { const X = c.width * .13, Y = c.height * y0, W = c.width * .74, H = c.height * (y1 - y0);
    x.strokeStyle = 'rgba(8,7,10,.62)'; x.lineWidth = 7; x.strokeRect(X, Y, W, H); x.strokeStyle = 'rgba(232,229,238,.16)'; x.lineWidth = 2.4; x.strokeRect(X + 10, Y + 10, W - 20, H - 20);
    x.fillStyle = 'rgba(10,9,12,.12)'; x.fillRect(X + 12, Y + 12, W - 24, H - 24); };
  pan(.07, .46); pan(.53, .93);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* a photo that tiles without a seam: near each edge it fades into the same photo moved on by half its size, so the left edge
   runs straight on into the right, and the top into the bottom */
function seamless(img) {
  const w = img.width, h = img.height, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let src = mk(); src.getContext('2d').drawImage(img, 0, 0);
  for (const axis of ['x', 'y']) {
    const out = mk(), o = out.getContext('2d'), sh = mk(), s = sh.getContext('2d');
    o.drawImage(src, 0, 0);
    if (axis === 'x') { s.drawImage(src, -w / 2, 0); s.drawImage(src, w / 2, 0); } else { s.drawImage(src, 0, -h / 2); s.drawImage(src, 0, h / 2); }
    const g = axis === 'x' ? s.createLinearGradient(0, 0, w, 0) : s.createLinearGradient(0, 0, 0, h);
    [[0, 1], [.06, .97], [.18, .6], [.3, 0], [.7, 0], [.82, .6], [.94, .97], [1, 1]].forEach(([t, a]) => g.addColorStop(t, `rgba(0,0,0,${a})`));
    s.globalCompositeOperation = 'destination-in'; s.fillStyle = g; s.fillRect(0, 0, w, h);
    o.drawImage(sh, 0, 0); src = out;
  }
  return src;
}
/* the light from under a door on the floor (u across, v away from the door): as wide as the opening (hw, a share of the width)
   and crisp at the gap, spreading and softening as it reaches out, and falling off fast */
function spillTexture(hw) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'), id = x.createImageData(256, 256);
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < 256; j++) {
    const v = j / 255, w = hw / 2 + .16 * v, soft = .012 + .2 * v, fall = Math.exp(-v * 3.6) * (1 - sm(.6, 1, v)) * (.55 + .45 * Math.exp(-v * 40));
    for (let i = 0; i < 256; i++) { const u = Math.abs(i / 255 - .5), a = fall * (1 - sm(w - soft, w + soft, u)), k = j * 1024 + i * 4;
      id.data[k] = id.data[k + 1] = id.data[k + 2] = 255; id.data[k + 3] = Math.round(255 * a); }
  }
  x.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* the shade in a corner where two surfaces meet: darkest at the edge (v = 0), gone a little way out */
function aoTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0);
  [[0, .5], [.08, .34], [.25, .16], [.5, .05], [1, 0]].forEach(([t, a]) => g.addColorStop(t, `rgba(10,8,12,${a})`));
  x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function contactTexture() {
  // a fine contact shadow: a tight dark core where the piece touches the floor, inside a wide soft falloff
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  [[0, .62], [.18, .5], [.38, .28], [.6, .11], [.8, .03], [1, 0]].forEach(([t, a]) => g.addColorStop(t, `rgba(27,25,31,${a})`));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* spec.items: either placed by where they sit on the first screen, { n, o, sx, sy, z, size } (stage px at the start; size is the
   apparent diameter of the piece's bounding sphere there), or standing on the floor at a real height, { n, o, x, z, h, floor: 1 }
   (world units: the door is 900 tall, about 2.1 m). spec.fade: the distance at which pieces start to appear. */
export const FLOOR_Y = DOOR.Y - DOOR.H / 2;
// even visual weight: a long low sofa reads small inside its bounding sphere, a tall dark vase or a lamp reads big
const MASS = { vela: 1.55, anfora: .95, luce: .76, nube: .9, tondo: 1.0, forma: .95, sera: 1.06,
  curva: 1.02, zeta: 1.19, arco: 1.01, cono: .98, spira: 1.15, cigno: 1.16, volta: .96, onda: 1.11, fiore: .97, guscio: .94 };   // the photos: from how much of their frame they fill
// the one light the whole set is shot in (the key light's direction): every shadow in the flight falls the same way
export const LIGHT = new THREE.Vector3(-1.2, 4.2, 1.6).normalize();
// the box (stage px) a piece standing on the floor at (x, depth z) fills on the first screen; ry = its turn
function floorBox(md, sc, ry, x, z) {
  const b = md.box, c = Math.cos(ry), s = Math.sin(ry); let l = 1e9, r = -1e9, t = 1e9, bo = -1e9;
  for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) {
    const px = x + (X * c + Z * s) * sc, pz = z - (-X * s + Z * c) * sc, py = FLOOR_Y + Y * sc, k = 900 / pz, sx = 720 + px * k, sy = 450 - py * k;
    l = Math.min(l, sx); r = Math.max(r, sx); t = Math.min(t, sy); bo = Math.max(bo, sy);
  }
  return { l, r, t, b: bo };
}
/* rows standing along the aisle: each piece goes as close behind the one before as it can without touching it on screen
   (a clear gap between them), and pieces further back are drawn a little larger than true perspective (grow), so the
   sizes read as even all the way to the door */
function layRows(spec) {
  return spec.rows.flatMap((row) => {
    let z = row.z0, prev = null; const out = [];
    for (const [n, o, h] of row.items) {
      const md = M[n], base = h * (spec.hk || 1) * 430 / md.size.y, ry = -(md.d.face || 0) - row.yaw; let bx, sc;
      for (; z < 9000; z += 10) {
        sc = base * Math.pow(z / row.z0, spec.grow ?? .5); bx = floorBox(md, sc, ry, row.side * row.X, z);
        if (!prev || (row.side < 0 ? bx.l > prev.r + spec.gap : bx.r < prev.l - spec.gap)) break;
      }
      if (z > (spec.zmax || 5300)) break;
      out.push({ n, o, floor: 1, x: row.side * row.X, z, sc, yaw: row.yaw, box: bx }); prev = bx; z += 10;
    }
    return out;
  });
}
export function heroWorld(woodImg, spec) {
  const scene = new THREE.Scene(); lights(scene);
  if (spec.rows) spec.items = layRows(spec);
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(450 / 900) * 180 / Math.PI, 1440 / 900, 1, 16000);   // far enough for the field's door, which starts a long way off
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shTex = contactTexture();
  const items = spec.items.map((s) => {
    const o = s.o || {}, p = piece(s.n, o), md = M[s.n], z = s.z;
    let x, y, sh = null;
    if (s.floor) {
      pose(p, s.yaw ?? -0.62, 0);
      const sc = s.sc ?? s.h / md.size.y; p.scale.setScalar(sc);
      x = s.x; y = -(FLOOR_Y + md.sphere.center.y * sc);
    } else {
      if (!p.photo) pose(p, s.yaw ?? -0.62, s.pitch ?? 0.17);   // a photo stays square to the camera
      const k = z / 900; p.scale.setScalar((s.size * (MASS[s.n] || 1) * .5 * k) / p.userData.rad);
      x = (s.sx - 720) * k; y = (s.sy - 450) * k;
    }
    p.position.set(x, -y, -z); scene.add(p);
    if (spec.light !== false) p.relight(LIGHT, spec.spread ?? .2);
    return { p, n: s.n, code: CODE[s.n], x, y, z, ph: rnd() * 6.28, rx: p.rotation.x, ry: p.rotation.y, still: !!s.floor, flat: !!p.photo, sh, orb: s.orb || null, k: z / 900 };
  });
  items.slice().sort((a, b) => b.z - a.z).forEach((it, i) => it.p.setOrder(i + 1));
  // the door: a frame, a leaf on its left hinge, a pearl steel knob, and light under it
  const wood = new THREE.Texture(woodImg); wood.colorSpace = THREE.SRGBColorSpace; wood.needsUpdate = true;
  /* the frame and the wall round it are one surface of the same smoked oak: the grain is laid on by position (one photo per
     806 x 1290, centred on the door), not stretched over each box, so it runs on from the frame into the wall without a join.
     The photo is made to wrap without a seam, so the wall never shows a repeat line or a mirrored mark */
  const grain = new THREE.CanvasTexture(seamless(woodImg)); grain.colorSpace = THREE.SRGBColorSpace; grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.anisotropy = 8;
  const AWAY = { value: 0 };   // how much further off than its place the door stands (setDoorAway): the grain goes with it
  const oak = (k = 1, rough = .62, env = 1) => {
    const m = new THREE.MeshStandardMaterial({ map: grain, color: new THREE.Color(.5 * k, .49 * k, .53 * k), roughness: rough, metalness: 0, envMapIntensity: env });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uAway = AWAY;
      sh.vertexShader = 'uniform float uAway;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        { vec4 wp = modelMatrix * vec4(position, 1.); vec3 q = wp.xyz - vec3(0., ${DOOR.Y.toFixed(1)}, ${(-ZD).toFixed(1)} - uAway);
          vec3 n = abs(mat3(modelMatrix) * normal);
          vec2 f = n.x > n.y && n.x > n.z ? q.zy : n.y > n.z ? q.xz : q.xy;
          vMapUv = vec2(f.x / 806. + .5, (f.y + ${(DOOR.H / 2).toFixed(1)}) / 1290.); }`);
    };
    m.customProgramCacheKey = () => 'oak-by-position';
    return m;
  };
  const frameMat = oak(), floorMat = oak(.42, .86, .3);   // the floor faces the key light and the bright studio sky, so it is laid darker and more matt to sit level with the wall
  const leafMat = new THREE.MeshStandardMaterial({ map: doorTexture(woodImg), roughness: .55, metalness: 0, color: new THREE.Color(.92, .91, .95) });
  const edgeMat = new THREE.MeshStandardMaterial({ map: wood, color: new THREE.Color(.36, .35, .38), roughness: .6 });
  const door = new THREE.Group(); door.position.set(0, DOOR.Y, -ZD); scene.add(door);
  const { W, H, OW, OH } = DOOR, jw = (W - OW) / 2, bottom = -H / 2, top = H / 2;
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); door.add(b); return b; };
  box(jw, H, 60, -OW / 2 - jw / 2, 0, 0, frameMat); box(jw, H, 60, OW / 2 + jw / 2, 0, 0, frameMat); box(OW, H - OH, 60, 0, top - (H - OH) / 2, 0, frameMat);
  const hinge = new THREE.Group(); hinge.position.set(-OW / 2, bottom + OH / 2, 0); door.add(hinge);
  // the leaf stands a finger's width (GAP) off the floor, as a real door does: the lit room behind shows through as a thin line
  const GAP = 7;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(OW, OH - GAP, 22), [edgeMat, edgeMat, edgeMat, edgeMat, leafMat, leafMat]); leaf.position.set(OW / 2, GAP / 2, 0); hinge.add(leaf);
  const knobMat = new THREE.MeshPhysicalMaterial({ color: METAL.pearl.color, metalness: 1, roughness: .08, clearcoat: .6, clearcoatRoughness: .05 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(13, 32, 20), knobMat); knob.position.set(OW * .84, 0, 24); hinge.add(knob);
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 4, 32), knobMat); rose.rotation.x = Math.PI / 2; rose.position.set(OW * .84, 0, 12); hinge.add(rose);
  /* light under the door: the warm room behind the leaf, seen only through the gap (a lit card just behind the leaf, no wider
     than the opening), and the fan of light it throws on the floor in front: as wide as the opening and crisp at the gap,
     spreading and softening as it reaches out, gone within about a foot and a half. No glow on the wall: light from under a
     door only lands on the floor */
  const warm = new THREE.Color('#FFF1DE');
  const slitMat = new THREE.MeshBasicMaterial({ color: warm, toneMapped: false, transparent: true });
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(OW, GAP + 8), slitMat); slit.position.set(0, bottom + (GAP + 8) / 2, -14); door.add(slit);
  const SPILL = 300, spillMat = new THREE.MeshBasicMaterial({ map: spillTexture(OW / (OW * 1.6)), color: warm, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, opacity: .5 });
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(OW * 1.6, SPILL), spillMat); spill.rotation.x = -Math.PI / 2; spill.position.set(0, bottom + .8, SPILL / 2 - 4); spill.visible = false; door.add(spill);
  let dk = 1;   // how far the door has come out of the distance (setDoorFade)
  const setGlow = (k) => { slitMat.opacity = k * dk; slit.visible = k * dk > .003; spillMat.opacity = .5 * k * dk; };
  /* the wall the door is set in, made of the frame itself (the same material, the same light, the grain running on), so you
     cannot tell where the frame ends: not there at first; it opens out from the frame to the edges of the window as the door
     comes up to full height, so the door in its frame fills the screen edge to edge. setWall(E, Ev): how far it reaches past
     the frame at the sides and above and below (world units) */
  const wall = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 60), frameMat); m.visible = false; door.add(m); return m; });
  // the floor the door and the wall stand on, running out toward you; it opens out with the wall
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1), floorMat); floor.visible = false; door.add(floor);
  // a soft contact shade where the wall meets the floor, on both faces of the corner (not across the opening, where the light is)
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTexture(), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const ao = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), aoMat); if (i > 1) m.rotation.set(-Math.PI / 2, 0, Math.PI); m.visible = false; door.add(m); return m; });   // floor ones turned so their dark edge lies along the wall
  const AOW = 70, AOF = 90;
  const setWall = (E, Ev) => {
    const on = E > .5; [...wall, floor, spill, ...ao].forEach((m) => { m.visible = on; }); if (!on) return;
    const [l, r, t] = wall, HH = H + Ev, FW = W + 2 * E, FD = 2600;   // the floor runs on past you, so its near edge is never seen
    l.scale.set(E, HH, 1); l.position.set(-W / 2 - E / 2, bottom + HH / 2, 0); r.scale.set(E, HH, 1); r.position.set(W / 2 + E / 2, bottom + HH / 2, 0);
    t.scale.set(W, Ev, 1); t.position.set(0, top + Ev / 2, 0);
    floor.scale.set(FW, 1, FD); floor.position.set(0, bottom - 2, -30 + FD / 2);
    const sw = FW / 2 - OW / 2, sx = OW / 2 + sw / 2;   // each side of the opening
    ao[0].scale.set(sw, AOW, 1); ao[0].position.set(-sx, bottom + AOW / 2, 30.4); ao[1].scale.set(sw, AOW, 1); ao[1].position.set(sx, bottom + AOW / 2, 30.4);
    ao[2].scale.set(sw, AOF, 1); ao[2].position.set(-sx, bottom + .4, 30 + AOF / 2); ao[3].scale.set(sw, AOF, 1); ao[3].position.set(sx, bottom + .4, 30 + AOF / 2);
  };
  /* the door coming out of the distance: in the field flight it is not there at first and fades in, far off and small, once
     the pieces have passed. Every material of the door except its light (which setGlow scales by the same amount) */
  const doorMats = []; door.traverse((m) => { if (m.isMesh) [].concat(m.material).forEach((mt) => { if (mt !== slitMat && mt !== spillMat && mt !== aoMat && !doorMats.includes(mt)) doorMats.push(mt); }); });
  const setDoorFade = (v) => {
    if (Math.abs(v - dk) < 1e-3) return; dk = v; door.visible = v > .003; const t = v < .999;
    doorMats.forEach((m) => { if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = v; });
    aoMat.opacity = v;
  };
  /* the field: the door starts far beyond its place and travels in to it as you move, so it comes out of the distance small and
     grows steadily, instead of turning up already large */
  const setDoorAway = (x) => { door.position.z = -ZD - x; AWAY.value = x; };
  // the leaf goes into the dim room as it opens: it leaves the studio light (k 1 closed, lower as it swings back)
  const leafCol = leafMat.color.clone(), edgeCol = edgeMat.color.clone(), knobEnv = knobMat.envMapIntensity, leafEnv = leafMat.envMapIntensity, edgeEnv = edgeMat.envMapIntensity;
  const setLeafDim = (k, ke = k) => { leafMat.color.copy(leafCol).multiplyScalar(k); edgeMat.color.copy(edgeCol).multiplyScalar(k);
    leafMat.envMapIntensity = leafEnv * ke; edgeMat.envMapIntensity = edgeEnv * ke; knobMat.envMapIntensity = knobEnv * Math.max(ke, .25); };   // the studio sheen goes too, or the dark wood turns pale at a grazing angle
  return { scene, cam, items, door, hinge, rnd, setWall, setGlow, setDoorFade, setDoorAway, setLeafDim, fade: spec.fade || 6600 };
}
