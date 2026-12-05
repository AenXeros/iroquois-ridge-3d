// Iroquois Ridge High School (Oakville, Ontario) - procedural 3D model, exaggerated-scale version.
//
// Footprints are traced from aerial imagery in a building-aligned frame:
//   u = metres along the long axis of the building, v = metres across it.
// World space: x = u, y = up, z = -v.
//
// Exaggeration: the school is drawn K times its real footprint (and with taller, more storeys),
// and everything around it is pushed outward with a radial warp so nothing overlaps.
// Windows, doors, cars, trees and houses stay real-world size, so the school reads as bigger.

export function buildSchool(THREE, OSM, opts = {}) {
  const TAU = Math.PI * 2, UP = [0, 1, 0], DOWN = [0, -1, 0];
  let seed = 20261205;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = a => a[Math.floor(rnd() * a.length)];

  // ------------------------------------------------------------ exaggeration
  const K = opts.scale ?? 1.8, KC = [15, 18], R0 = 80;
  const S = p => [KC[0] + (p[0] - KC[0]) * K, KC[1] + (p[1] - KC[1]) * K];
  const W = p => {
    const du = p[0] - KC[0], dv = p[1] - KC[1], r = Math.hypot(du, dv);
    if (r < R0) return S(p);
    const f = K * R0 + (r - R0);
    return [KC[0] + du * f / r, KC[1] + dv * f / r];
  };
  const Wl = pts => pts.map(W);

  // ---------------------------------------------------------------- materials
  // tile = metres covered by one repeat of the texture the viewer generates for this material
  const M = {};
  const mat = (name, color, r = 0.9, m = 0, tile = null, extra = {}) => {
    M[name] = new THREE.MeshStandardMaterial({ name, color, roughness: r, metalness: m, side: THREE.DoubleSide, ...extra });
    if (tile) M[name].userData.tile = tile;
  };
  mat('brick', 0x9c4c3a, 0.92, 0, [4.5, 2.4]); mat('stone', 0xd2cbbb, 0.85, 0, [2.4, 2.4]); mat('cream', 0xe2dccb, 0.85, 0, [3, 4.3]);
  mat('coping', 0xa9a7a2, 0.5, 0.5); mat('roof', 0xbab5a9, 0.95, 0, [10, 10]); mat('roofWhite', 0xeeeeea, 0.75, 0, [10, 10]);
  mat('glass', 0x9fb2c0, 0.05, 0.25, [1, 1]); mat('skyglass', 0x6d8fa8, 0.06, 0.8); mat('frame', 0x3b3833, 0.4, 0.6);
  mat('door', 0x8b9096, 0.6, 0.3, [3, 3]); mat('unit', 0xc6c9cd, 0.5, 0.4); mat('unitDark', 0x7e848a, 0.5, 0.4); mat('vent', 0xe4e2dc, 0.6, 0.2);
  mat('solar', 0x152440, 0.18, 0.6); mat('fascia', 0xd3cab7, 0.8, 0, [3, 3]); mat('soffit', 0xe8e3d7, 0.9); mat('metal', 0xa9afb5, 0.3, 0.85);
  mat('flagRed', 0xd52b1e, 0.8); mat('white', 0xf3f3ef, 0.8); mat('paintWhite', 0xeeeeea, 0.7); mat('yellow', 0xe1b62e, 0.7);
  mat('grass', 0x5d8c3d, 1, 0, [9, 9]); mat('meadow', 0x76914a, 1, 0, [9, 9]); mat('field', 0x4f8a35, 1, 0, [9, 9]); mat('field2', 0x447c2e, 1, 0, [9, 9]);
  mat('asphalt', 0x47494d, 0.95, 0, [6, 6]); mat('road', 0x3e4145, 0.95, 0, [6, 6]); mat('concrete', 0xbcb8af, 0.9, 0, [3, 3]); mat('paver', 0xbdae98, 0.9, 0, [1.2, 1.2]);
  mat('rubber', 0x242528, 0.95, 0, [3, 3]); mat('pink', 0xe08ba1, 0.8); mat('track', 0xaa4d37, 0.95, 0, [3, 3]); mat('sand', 0xc9ad84, 1, 0, [5, 5]);
  mat('water', 0x24414a, 0.03, 0.1); mat('trunk', 0x5b4838, 0.95, 0, [1, 2]); mat('pine', 0x2b4f31, 0.95, 0, [2, 2]);
  for (const [n, c] of [['leaf1', 0x3e7031], ['leaf2', 0x557f34], ['leaf3', 0x6b923e], ['leaf4', 0x48682c], ['leaf5', 0x7c8c39]]) mat(n, c, 0.95, 0, [2, 2]);
  mat('portable', 0xcfd4d6, 0.7, 0.1, [3, 3]); mat('portableRoof', 0x9fb0b8, 0.5, 0.4); mat('shed', 0x8e6448);
  mat('houseBrick', 0x8f5341, 0.92, 0, [4.5, 2.4]); mat('houseSiding', 0xd6cdbb, 0.85, 0, [3, 3]); mat('houseSiding2', 0x9eaab0, 0.85, 0, [3, 3]); mat('houseStone', 0xb7aa96, 0.9, 0, [2, 2]);
  mat('houseRoof', 0x4d4b4e, 0.9, 0, [2.5, 2.5]); mat('houseRoof2', 0x5c4a40, 0.9, 0, [2.5, 2.5]); mat('houseRoof3', 0x3b3e43, 0.9, 0, [2.5, 2.5]);
  mat('trim', 0xf0eee7, 0.7); mat('houseGlass', 0x1d2731, 0.06, 0.8); mat('garage', 0xe7e4dc, 0.7, 0, [3, 3]);
  mat('metalRoof', 0xc8cdd1, 0.4, 0.6, [4, 4]); mat('roofDark', 0x5a5e63, 0.9, 0, [10, 10]); mat('metalPanel', 0x8e969c, 0.5, 0.5, [3, 3]);
  mat('fence', 0x55595d, 0.6, 0.6, null, { transparent: true, opacity: 0.35, depthWrite: false });
  mat('bus', 0xf0b11a, 0.45, 0.1); mat('tyre', 0x161719, 0.9); mat('carGlass', 0x10161c, 0.04, 0.85); mat('chrome', 0xd5d8dc, 0.2, 1);
  mat('headlight', 0xf4f1e6, 0.15, 0.3); mat('taillight', 0x8f1712, 0.3, 0.2); mat('wood', 0x87684a, 0.9); mat('umbrella', 0x2b2e33, 0.8);
  const CAR_COLOURS = [['carWhite', 0xecebe8], ['carBlack', 0x15161a], ['carGrey', 0x5f646a], ['carSilver', 0xaeb3b8], ['carRed', 0x9a2420], ['carBlue', 0x26497f], ['carNavy', 0x1d2638]];
  mat('carPaint', 0xffffff, 0.28, 0.55); // per-car colour comes from the instance colour

  // ------------------------------------------------------------ mesh builders
  const statics = {};
  let tgt = statics;
  // While the school itself is drawn, XF scales it uniformly by K (all three axes) about KC; UVs are taken after
  // scaling, so bricks and panels stay real-world size while the building, windows and canopy all grow together.
  let XF = null;
  const P = (u, y, v) => XF ? [KC[0] + (u - KC[0]) * K, y * K, -(KC[1] + (v - KC[1]) * K)] : [u, y, -v];
  function tri(m, a, b, c, hint, uvs) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) return;
    if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = c; c = t; if (uvs) uvs = [uvs[0], uvs[2], uvs[1]]; }
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    const B = tgt[m] || (tgt[m] = { p: [], t: [] });
    if (uvs) { for (const [i, q] of [a, b, c].entries()) { B.p.push(q[0], q[1], q[2]); B.t.push(uvs[i][0], uvs[i][1]); } return; }
    for (const q of [a, b, c]) {
      B.p.push(q[0], q[1], q[2]);
      if (ay >= ax && ay >= az) B.t.push(q[0], q[2]); else if (ax >= az) B.t.push(q[2], q[1]); else B.t.push(q[0], q[1]);
    }
  }
  const quad = (m, a, b, c, d, hint) => { tri(m, a, b, c, hint); tri(m, a, c, d, hint); };
  const quadUV = (m, a, b, c, d, uv, hint) => { tri(m, a, b, c, hint, [uv[0], uv[1], uv[2]]); tri(m, a, c, d, hint, [uv[0], uv[2], uv[3]]); };
  // window interiors come from a 4x4 atlas: rows 0-1 classrooms, row 2 blinds, row 3 halls and lobbies
  const cell = (kind) => {
    const row = kind === 'lobby' ? 3 : kind === 'blinds' ? 2 : Math.floor(rnd() * 2), col = Math.floor(rnd() * 4), e = 0.004;
    return [[col / 4 + e, 1 - (row + 1) / 4 + e], [(col + 1) / 4 - e, 1 - (row + 1) / 4 + e], [(col + 1) / 4 - e, 1 - row / 4 - e], [col / 4 + e, 1 - row / 4 - e]];
  };
  const V2 = p => new THREE.Vector2(p[0], p[1]);
  function flat(m, pts, y, holes = []) {
    const faces = THREE.ShapeUtils.triangulateShape(pts.map(V2), holes.map(h => h.map(V2)));
    const all = pts.concat(...holes);
    for (const f of faces) tri(m, P(all[f[0]][0], y, all[f[0]][1]), P(all[f[1]][0], y, all[f[1]][1]), P(all[f[2]][0], y, all[f[2]][1]), UP);
  }
  const rect = (m, u0, u1, v0, v1, y) => quad(m, P(u0, y, v0), P(u1, y, v0), P(u1, y, v1), P(u0, y, v1), UP);
  function box(m, u, v, y0, w, d, h, rot = 0, o = {}) {
    const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180);
    const Lc = (du, dv) => [u + du * c - dv * s, v + du * s + dv * c];
    const k = [Lc(-w / 2, -d / 2), Lc(w / 2, -d / 2), Lc(w / 2, d / 2), Lc(-w / 2, d / 2)];
    for (let i = 0; i < 4; i++) {
      const a = k[i], b = k[(i + 1) % 4];
      quad(o.side || m, P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y0 + h, b[1]), P(a[0], y0 + h, a[1]), [(a[0] + b[0]) / 2 - u, 0, -((a[1] + b[1]) / 2 - v)]);
    }
    quad(o.top || m, P(k[0][0], y0 + h, k[0][1]), P(k[1][0], y0 + h, k[1][1]), P(k[2][0], y0 + h, k[2][1]), P(k[3][0], y0 + h, k[3][1]), UP);
    if (o.bottom) quad(o.bottom === true ? m : o.bottom, P(k[0][0], y0, k[0][1]), P(k[1][0], y0, k[1][1]), P(k[2][0], y0, k[2][1]), P(k[3][0], y0, k[3][1]), DOWN);
  }
  function cyl(m, u, v, y0, r0, r1, h, seg = 12, o = {}) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, am = (a0 + a1) / 2;
      const p = (a, r, y) => P(u + r * Math.cos(a), y, v + r * Math.sin(a));
      quad(m, p(a0, r0, y0), p(a1, r0, y0), p(a1, r1, y0 + h), p(a0, r1, y0 + h), [Math.cos(am), (r0 - r1) / Math.max(h, 0.01), -Math.sin(am)]);
      if (r1 > 0.001) tri(o.top || m, P(u, y0 + h, v), p(a0, r1, y0 + h), p(a1, r1, y0 + h), UP);
      if (o.bottom) tri(o.bottom === true ? m : o.bottom, P(u, y0, v), p(a0, r0, y0), p(a1, r0, y0), DOWN);
    }
  }
  const disc = (m, u, v, y, r, seg = 32) => { for (let i = 0; i < seg; i++) { const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU; tri(m, P(u, y, v), P(u + r * Math.cos(a0), y, v + r * Math.sin(a0)), P(u + r * Math.cos(a1), y, v + r * Math.sin(a1)), UP); } };
  function ribbon(m, A, B, y, closed = true) {
    const n = A.length, last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) { const j = (i + 1) % n; quad(m, P(A[i][0], y, A[i][1]), P(A[j][0], y, A[j][1]), P(B[j][0], y, B[j][1]), P(B[i][0], y, B[i][1]), UP); }
  }
  function offsetLine(pts, off) {
    const n = pts.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      out.push([pts[i][0] - dy / l * off, pts[i][1] + dx / l * off]);
    }
    return out;
  }
  const strip = (m, pts, width, y, off = 0) => { if (pts.length > 1) ribbon(m, offsetLine(pts, off + width / 2), offsetLine(pts, off - width / 2), y, false); };
  function densify(pts, step) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
      for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    return out;
  }
  const lineW = pts => Wl(densify(pts, 6));
  // local frame for objects: a = along, b = across, y = up
  const frame = (u, v, rot) => {
    const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180);
    return { p: (a, y, b) => P(u + a * c - b * s, y, v + a * s + b * c), d: (a, y, b) => [a * c - b * s, y, -(a * s + b * c)] };
  };
  // extrude a profile drawn in the (a, y) plane along local b
  function prism(F, pts, b0, b1, sideM, capM) {
    const faces = THREE.ShapeUtils.triangulateShape(pts.map(V2), []);
    for (const f of faces) {
      tri(capM, F.p(pts[f[0]][0], pts[f[0]][1], b0), F.p(pts[f[1]][0], pts[f[1]][1], b0), F.p(pts[f[2]][0], pts[f[2]][1], b0), F.d(0, 0, -1));
      tri(capM, F.p(pts[f[0]][0], pts[f[0]][1], b1), F.p(pts[f[1]][0], pts[f[1]][1], b1), F.p(pts[f[2]][0], pts[f[2]][1], b1), F.d(0, 0, 1));
    }
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      let na = b[1] - a[1], ny = -(b[0] - a[0]);
      if (na * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { na = -na; ny = -ny; }
      quad(typeof sideM === 'function' ? sideM(i) : sideM, F.p(a[0], a[1], b0), F.p(b[0], b[1], b0), F.p(b[0], b[1], b1), F.p(a[0], a[1], b1), F.d(na, ny, 0));
    }
  }
  const circle = (cx, cy, r, n = 10) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU)]);
  const ico = (d) => new THREE.IcosahedronGeometry(1, d).attributes.position.array;
  const ICO1 = ico(1), ICO0 = ico(0);
  function blob(m, u, y, v, rx, ry, rough = 0.18, src = ICO1) {
    const k = rr(0, 100), jit = (x, yy, z) => 1 + rough * (Math.sin(x * 5.1 + k) * Math.cos(z * 4.3 - k) + Math.sin(yy * 6.7 + k * 0.7)) * 0.5;
    for (let i = 0; i < src.length; i += 9) {
      const q = j => { const x = src[i + j], yy = src[i + j + 1], z = src[i + j + 2], s = jit(x, yy, z); return [u + x * rx * s, y + yy * ry * s, -v + z * rx * s]; };
      tri(m, q(0), q(3), q(6), [src[i] + src[i + 3] + src[i + 6], src[i + 1] + src[i + 4] + src[i + 7], src[i + 2] + src[i + 5] + src[i + 8]]);
    }
  }
  function inPoly(u, v, p) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > v) !== (p[j][1] > v) && u < (p[j][0] - p[i][0]) * (v - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  }
  const distSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const distLine = (p, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, distSeg(p, pts[i - 1], pts[i])); return d; };
  const area2 = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

  // ------------------------------------------------------- instanced objects
  const protos = {}, inst = {};
  function proto(name, fn) { const saved = tgt; tgt = {}; fn(); protos[name] = tgt; tgt = saved; inst[name] = []; }
  const KEEP_CLEAR = [[-112, -118], [-40, -172], [-250, -250], [-12, -118]]; // preset camera spots (viewer.template.html) stay free of trees
  const place = (name, u, v, rot = 0, s = 1, y = 0, colour = null) => { if (/^(tree|pine)/.test(name) && KEEP_CLEAR.some(c => Math.hypot(u - c[0], v - c[1]) < 22)) return; inst[name].push([u, y, v, rot, s, colour]); };

  // ------------------------------------------------------------ the building
  const FL = 3.7; // storey height (real metres, before scaling)
  const sections = [
    { name: 'W',   h: 5.0,  g: true, poly: [[-33.8, 59.6], [-21.6, 59.6], [-12.4, 68.9], [-12.4, 46.2], [-16.6, 46.2], [-16.6, 4.7], [-33.8, 4.7]] },
    { name: 'N1',  h: 5.2,  g: true, poly: [[-12.4, 76.7], [62.3, 76.7], [62.3, 39.3], [48.0, 39.3], [48.0, 46.2], [40.4, 46.2], [40.4, 60.0], [-12.4, 60.0]] },
    { name: 'N2',  h: 6.6, poly: [[-12.4, 60.0], [40.4, 60.0], [40.4, 46.2], [-12.4, 46.2]] },
    { name: 'M',   h: 7.8, g: true, poly: [[-16.6, 46.2], [48.0, 46.2], [48.0, 39.3], [62.3, 39.3], [62.3, 4.7], [-16.6, 4.7]] },
    { name: 'R4C', h: 11.6, clere: 'bays', poly: [[-16.6, 10.2], [-4.4, 10.2], [-4.4, 16.5], [40.8, 16.5], [40.8, 10.6], [52.9, 10.6], [52.9, 4.7], [-16.6, 4.7]] },
    { name: 'S',   h: 11.0, g: true, poly: [[-25.4, 4.7], [62.3, 4.7], [62.3, -23.7], [52.75, -23.7], [52.75, -25.6], [22.4, -25.6], [22.4, -17.9], [7.0, -17.9], [7.0, -25.9], [-15.9, -25.9], [-15.9, -24.4], [-25.4, -24.4]] },
    { name: 'G',   h: 14.4, clere: 'band', roof: 'roofWhite', poly: [[-11.9, 4.7], [48.6, 4.7], [48.6, -3.4], [-11.9, -3.4]] },
    { name: 'SB',  h: 7.6, g: true, poly: [[-1.1, -25.9], [7.0, -25.9], [7.0, -17.9], [22.4, -17.9], [22.4, -25.6], [30.4, -25.6], [30.4, -36.1], [-1.1, -36.1]] },
  ];
  for (const s of sections) if (area2(s.poly) < 0) s.poly.reverse();
  const SH = n => sections.find(s => s.name === n).h;
  const doors = [
    { sec: 'S', p: [-25.4, -0.5], type: 'glass', w: 4.4 },
    { sec: 'W', p: [-29.6, 4.7], type: 'glass', w: 4.0 },
    { sec: 'SB', p: [14.6, -36.1], type: 'curtain', w: 13, h: 6.3 },
    { sec: 'S', p: [62.3, -10], type: 'glass', w: 3.6 }, { sec: 'S', p: [40, -25.6], type: 'glass', w: 3.6 },
    { sec: 'M', p: [62.3, 22], type: 'glass', w: 3.6 }, { sec: 'N1', p: [62.3, 58], type: 'glass', w: 3.0 }, { sec: 'W', p: [-33.8, 30], type: 'glass', w: 3.6 },
    { sec: 'N1', p: [6, 76.7], type: 'rollup', w: 3.8 }, { sec: 'N1', p: [27, 76.7], type: 'rollup', w: 3.8 }, { sec: 'N1', p: [44, 76.7], type: 'rollup', w: 3.8 },
    { sec: 'N1', p: [55, 76.7], type: 'glass', w: 2.2 }, { sec: 'W', p: [-33.8, 50], type: 'glass', w: 3.0 }, { sec: 'M', p: [62.3, 36], type: 'rollup', w: 3.8 },
  ];
  const neighbourH = (u, v, self) => { let h = 0; for (const s of sections) if (s !== self && s.h > h && inPoly(u, v, s.poly)) h = s.h; return h; };

  // generic wall with recessed openings; style: 'school' | 'plain' | 'retail' | 'civic'
  function wall(sec, A, B, n, base, style = 'school') {
    const H = sec.h, L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 0.05) return;
    const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], hint = [n[0], 0, -n[1]];
    const at = (t, off, y) => P(A[0] + d[0] * t + n[0] * off, y, A[1] + d[1] * t + n[1] * off);
    const face = (m, t0, t1, y0, y1, off = 0, h = hint) => { if (t1 - t0 > 1e-3 && y1 - y0 > 1e-3) quad(m, at(t0, off, y0), at(t1, off, y0), at(t1, off, y1), at(t0, off, y1), h); };
    const ground = base < 0.01;

    // vertical cladding bands
    const bands = [];
    const add = (y0, y1, m) => { y0 = Math.max(y0, base); if (y1 > y0 + 1e-3) bands.push([y0, y1, m]); };
    const top = H - 0.35;
    if (style === 'school' && ground) {
      add(0, 0.6, 'stone');
      let bt = Math.min(top, 2 * FL);
      if (top - bt < 1.6) bt = top;
      let y = 0.6;
      for (let f = 1; f * FL < bt - 0.4; f++) { add(y, f * FL - 0.15, 'brick'); add(f * FL - 0.15, f * FL + 0.2, 'stone'); y = f * FL + 0.2; }
      add(y, bt, 'brick');
      if (bt < top) { add(bt, bt + 0.4, 'stone'); add(bt + 0.4, top, 'cream'); }
    } else if (style === 'school') add(base, top, 'cream');
    else if (style === 'civic') { add(0, 0.5, 'stone'); add(0.5, Math.min(4.2, top), 'brick'); add(Math.min(4.2, top), top, 'metalPanel'); }
    else if (style === 'retail') { add(0, 0.5, 'stone'); add(0.5, top - 1.2, 'brick'); add(top - 1.2, top, 'fascia'); }
    else add(base, top, 'brick');
    add(top, H, 'coping');
    bands.sort((a, b) => a[0] - b[0]);
    const matAt = y => { for (const b of bands) if (y >= b[0] && y <= b[1]) return b[2]; return 'cream'; };

    // openings
    const ops = [];
    if (ground) for (const dr of doors) {
      if (style !== 'school' || dr.sec !== sec.name) continue;
      const rx = dr.p[0] - A[0], ry = dr.p[1] - A[1], t = rx * d[0] + ry * d[1];
      if (Math.abs(rx * n[0] + ry * n[1]) > 0.6 || t < dr.w / 2 + 0.3 || t > L - dr.w / 2 - 0.3) continue;
      ops.push({ t0: t - dr.w / 2, t1: t + dr.w / 2, y0: 0, y1: dr.type === 'curtain' ? dr.h : dr.type === 'rollup' ? 3.8 : 2.9, kind: dr.type });
    }
    const free = (t0, t1, y0, y1) => ops.every(o => t1 + 0.6 < o.t0 || t0 - 0.6 > o.t1 || y1 < o.y0 || y0 > o.y1);
    const bayRow = (sill, h, w = 2.4, bay = 3.6, kind = 'window') => {
      const count = Math.floor((L - 1.8) / bay), start = (L - count * bay) / 2;
      for (let i = 0; i < count; i++) { const tc = start + (i + 0.5) * bay; if (free(tc - w / 2, tc + w / 2, sill, sill + h)) ops.push({ t0: tc - w / 2, t1: tc + w / 2, y0: sill, y1: sill + h, kind }); }
    };
    const northService = style === 'school' && sec.name === 'N1' && n[1] > 0.9;
    if (style === 'school') {
      if (ground && sec.g && !northService) for (let f = 0; f * FL + 2.8 <= H - 0.75; f++) bayRow(f * FL + 0.9, 1.9, 2.3);
      if (!ground && sec.clere === 'bays' && H - base >= 2.6) bayRow(base + 0.8, 1.7, 2.3);
      if (!ground && sec.clere === 'band' && H - base >= 2.2 && L > 4) ops.push({ t0: 0.5, t1: L - 0.5, y0: base + 0.55, y1: H - 0.85, kind: 'band' });
    } else if (style === 'retail' && ground) bayRow(0.5, 2.8, 4.6, 5.2, 'store');
    else if (style === 'civic' && ground) bayRow(1.0, 2.0, 2.0, 6.0);

    // wall surface split around openings
    const ys = new Set([base, H]);
    for (const b of bands) { ys.add(b[0]); ys.add(b[1]); }
    for (const o of ops) { ys.add(o.y0); ys.add(o.y1); }
    const yl = [...ys].filter(y => y >= base - 1e-6 && y <= H + 1e-6).sort((a, b) => a - b);
    for (let i = 0; i < yl.length - 1; i++) {
      const y0 = yl[i], y1 = yl[i + 1], ym = (y0 + y1) / 2, m = matAt(ym), off = m === 'coping' || m === 'stone' ? 0.06 : 0;
      const cuts = ops.filter(o => o.y0 <= ym && o.y1 >= ym).map(o => [o.t0, o.t1]).sort((a, b) => a[0] - b[0]);
      let t = 0;
      for (const c of cuts) { face(m, t, c[0], y0, y1, off); t = c[1]; }
      face(m, t, L, y0, y1, off);
    }
    // parapet cap and inside face
    quad('coping', at(0, 0.08, H), at(L, 0.08, H), at(L, -0.35, H), at(0, -0.35, H), UP);
    quad('coping', at(0, -0.35, H - 0.5), at(L, -0.35, H - 0.5), at(L, -0.35, H), at(0, -0.35, H), [-n[0], 0, n[1]]);

    // opening details
    const dep = 0.2, along = [d[0], 0, -d[1]];
    for (const o of ops) {
      const rev = o.y0 < 4.4 && ground && style === 'school' ? 'stone' : style === 'school' ? 'cream' : 'stone';
      quad(rev, at(o.t0, 0, o.y0), at(o.t0, -dep, o.y0), at(o.t0, -dep, o.y1), at(o.t0, 0, o.y1), along);
      quad(rev, at(o.t1, 0, o.y0), at(o.t1, -dep, o.y0), at(o.t1, -dep, o.y1), at(o.t1, 0, o.y1), [-along[0], 0, -along[2]]);
      quad(rev, at(o.t0, 0, o.y1), at(o.t1, 0, o.y1), at(o.t1, -dep, o.y1), at(o.t0, -dep, o.y1), DOWN);
      if (o.y0 > 0.01) quad(rev, at(o.t0, 0, o.y0), at(o.t1, 0, o.y0), at(o.t1, -dep, o.y0), at(o.t0, -dep, o.y0), UP);
      const g = -dep, fr = g + 0.025, W0 = o.t1 - o.t0, Hh = o.y1 - o.y0;
      if (o.kind === 'rollup') {
        face('door', o.t0, o.t1, o.y0, o.y1, g);
        face('frame', o.t0, o.t1, o.y1 - 0.25, o.y1, fr);
        continue;
      }
      const glassPane = (t0, t1, y0, y1, kind) => {
        if (style !== 'school') return face('houseGlass', t0, t1, y0, y1, g);
        quadUV('glass', at(t0, g, y0), at(t1, g, y0), at(t1, g, y1), at(t0, g, y1), cell(kind), hint);
      };
      if (o.kind === 'curtain' || o.kind === 'band') {
        const k = Math.max(1, Math.round(W0 / (o.kind === 'band' ? 3 : 3.2))), rows = o.kind === 'curtain' ? [[0, 4.3], [4.3, Hh]] : [[0, Hh]];
        for (let i = 0; i < k; i++) for (const r of rows) glassPane(o.t0 + i * W0 / k, o.t0 + (i + 1) * W0 / k, o.y0 + r[0], o.y0 + r[1], 'lobby');
      } else glassPane(o.t0, o.t1, o.y0, o.y1, o.kind === 'window' ? (rnd() < 0.28 ? 'blinds' : 'room') : 'lobby');
      const mull = (t, w = 0.07) => face('frame', t - w / 2, t + w / 2, o.y0, o.y1, fr);
      const tran = (y, w = 0.07) => face('frame', o.t0, o.t1, y - w / 2, y + w / 2, fr);
      mull(o.t0 + 0.04, 0.08); mull(o.t1 - 0.04, 0.08); tran(o.y0 + 0.04, 0.08); tran(o.y1 - 0.04, 0.08);
      if (o.kind === 'window') { mull(o.t0 + W0 / 2); tran(o.y0 + Hh * 0.7); }
      else if (o.kind === 'band') { for (let t = o.t0 + 1.5; t < o.t1 - 0.3; t += 1.5) mull(t); tran(o.y0 + Hh / 2); }
      else if (o.kind === 'curtain') { const k = Math.round(W0 / 1.5); for (let i = 1; i < k; i++) mull(o.t0 + i * W0 / k, 0.09); for (const y of [2.3, 4.3]) if (y < Hh - 0.3) tran(o.y0 + y, 0.09); }
      else if (o.kind === 'glass') { const k = Math.max(2, Math.round(W0 / 1.1)); for (let i = 1; i < k; i++) mull(o.t0 + i * W0 / k, 0.09); tran(2.3, 0.1); for (let i = 0; i < k; i++) { const tc = o.t0 + (i + 0.5) * W0 / k; face('metal', tc - 0.02, tc + 0.02, 0.95, 1.15, fr + 0.02); } }
      else if (o.kind === 'store') { mull(o.t0 + W0 / 2, 0.06); tran(o.y0 + 2.3, 0.06); }
      // projecting precast sill
      if (o.y0 > 0.5 && style === 'school') { face('stone', o.t0 - 0.1, o.t1 + 0.1, o.y0 - 0.14, o.y0, 0.07); quad('stone', at(o.t0 - 0.1, 0.07, o.y0), at(o.t1 + 0.1, 0.07, o.y0), at(o.t1 + 0.1, -0.02, o.y0), at(o.t0 - 0.1, -0.02, o.y0), UP); }
    }
    if (ops.some(o => o.kind === 'curtain')) {
      const o = ops.find(o => o.kind === 'curtain'), t0 = o.t0 - 1.0, t1 = o.t1 + 1.0; // entrance canopy
      quad('fascia', at(t0, 0, 3.0), at(t1, 0, 3.0), at(t1, 1.4, 3.0), at(t0, 1.4, 3.0), DOWN);
      quad('fascia', at(t0, 0, 3.3), at(t1, 0, 3.3), at(t1, 1.4, 3.3), at(t0, 1.4, 3.3), UP);
      quad('fascia', at(t0, 1.4, 3.0), at(t1, 1.4, 3.0), at(t1, 1.4, 3.3), at(t0, 1.4, 3.3), hint);
    }
  }

  // extrude a footprint with walls split where taller neighbours cover them
  function building(sec, others, style, roofM) {
    const poly = sec.poly, n = poly.length;
    flat(roofM || sec.roof || 'roof', poly, sec.h - 0.45);
    const nh = (u, v) => { let h = 0; for (const s of others) if (s !== sec && s.h > h && inPoly(u, v, s.poly)) h = s.h; return h; };
    for (let i = 0; i < n; i++) {
      const A = poly[i], B = poly[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (L < 0.01) continue;
      const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], nrm = [d[1], -d[0]];
      const steps = Math.max(1, Math.round(L / 0.25));
      const pt = k => [A[0] + d[0] * (k / steps) * L, A[1] + d[1] * (k / steps) * L];
      const baseAt = k => { const t = (k + 0.5) / steps * L, h = nh(A[0] + d[0] * t + nrm[0] * 0.2, A[1] + d[1] * t + nrm[1] * 0.2); return h >= sec.h - 0.05 ? -1 : h; };
      let runStart = 0, runBase = baseAt(0);
      for (let k = 1; k <= steps; k++) {
        const b = k < steps ? baseAt(k) : null;
        if (b !== runBase) { if (runBase >= 0) wall(sec, pt(runStart), pt(k), nrm, runBase, style); runStart = k; runBase = b; }
      }
      const Z = poly[(i + n - 1) % n], Lp = Math.hypot(A[0] - Z[0], A[1] - Z[1]), dp = [(A[0] - Z[0]) / Lp, (A[1] - Z[1]) / Lp], np = [dp[1], -dp[0]];
      if (nh(A[0] + (nrm[0] + np[0]) * 0.2, A[1] + (nrm[1] + np[1]) * 0.2) < sec.h - 0.05) {
        const c = (a, b) => P(A[0] + nrm[0] * a + np[0] * b, sec.h, A[1] + nrm[1] * a + np[1] * b);
        quad('coping', c(0.08, 0.08), c(0.08, -0.35), c(-0.35, -0.35), c(-0.35, 0.08), UP);
      }
    }
  }
  XF = true;
  for (const s of sections) building(s, sections, 'school');

  // roof equipment
  const roofItems = [];
  const clearOnRoof = (u, v, s, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(o => inPoly(u + o[0], v + o[1], s.poly)) && neighbourH(u, v, s) <= s.h && roofItems.every(q => Math.hypot(q[0] - u, q[1] - v) > q[2] + r);
  for (const s of sections) {
    if (s.name === 'G') continue;
    const us = s.poly.map(p => p[0]), vs = s.poly.map(p => p[1]), area = Math.abs(area2(s.poly)) / 2, y = s.h - 0.45;
    for (let k = 0, t = 0; k < Math.round(area / 260) && t < 300; t++) {
      const u = rr(Math.min(...us), Math.max(...us)), v = rr(Math.min(...vs), Math.max(...vs));
      if (!clearOnRoof(u, v, s, 2.0)) continue;
      const big = rnd() < 0.4;
      box('unit', u, v, y, big ? 2.8 : 2.0, big ? 1.5 : 1.2, big ? 1.1 : 0.9, 0, { top: 'unitDark' });
      cyl('frame', u + (big ? 0.7 : 0.45), v, y + (big ? 1.1 : 0.9), 0.33, 0.33, 0.04, 12);
      if (big) cyl('frame', u - 0.7, v, y + 1.1, 0.33, 0.33, 0.04, 12);
      box('unitDark', u, v - (big ? 1.05 : 0.9), y, 0.4, 0.6, 0.4); roofItems.push([u, v, 2.0]); k++;
    }
    for (let k = 0, t = 0; k < Math.round(area / 70) && t < 600; t++) {
      const u = rr(Math.min(...us), Math.max(...us)), v = rr(Math.min(...vs), Math.max(...vs));
      if (!clearOnRoof(u, v, s, 0.5)) continue;
      if (rnd() < 0.7) cyl('vent', u, v, y, 0.2, 0.2, 0.3, 10, { top: 'unitDark' }); else box('unit', u, v, y, 0.7, 0.7, 0.55, 0, { top: 'unitDark' });
      roofItems.push([u, v, 0.5]); k++;
    }
  }
  { // solar array on the gym roof (tilted 10 degrees)
    const y = SH('G') - 0.45 + 0.1;
    for (let u = -10.4; u + 0.75 < 4.6; u += 0.85) for (let v = -2.1; v + 1.3 < 1.6; v += 1.7) {
      const v1 = v + 1.3;
      quad('solar', P(u, y, v), P(u + 0.75, y, v), P(u + 0.75, y + 0.23, v1), P(u, y + 0.23, v1), UP);
      quad('frame', P(u, y - 0.1, v1), P(u + 0.75, y - 0.1, v1), P(u + 0.75, y + 0.23, v1), P(u, y + 0.23, v1), [0, 0, -1]);
    }
  }
  box('white', 14.5, 13.3, SH('R4C') - 0.45, 5.2, 2.8, 0.5, 0, { top: 'skyglass' });
  box('unit', 41.5, 37.6, SH('M') - 0.45, 4.6, 3.2, 1.5, 0, { top: 'unitDark' }); box('unit', 41.5, 29, SH('M') - 0.45, 0.9, 15, 0.45);
  { // sloped skylight between the south block and the classroom wing
    const u0 = 7.4, u1 = 22.1, vT = -17.95, vB = -21.0, yT = SH('S') - 0.9, yB = SH('SB') + 0.1, yR = SH('SB') - 0.45;
    quad('skyglass', P(u0, yT, vT), P(u1, yT, vT), P(u1, yB, vB), P(u0, yB, vB), UP);
    for (let i = 0; i <= 12; i++) { const u = u0 + (u1 - u0) * i / 12; quad('frame', P(u - 0.05, yT + 0.02, vT), P(u + 0.05, yT + 0.02, vT), P(u + 0.05, yB + 0.02, vB), P(u - 0.05, yB + 0.02, vB), UP); }
    for (const u of [u0, u1]) tri('cream', P(u, yR, vT), P(u, yT, vT), P(u, yR, vB));
    quad('frame', P(u0, yR, vB), P(u1, yR, vB), P(u1, yB, vB), P(u0, yB, vB), [0, 0, 1]);
  }
  box('frame', 17.5, 78.6, 0, 7, 3.6, 3.3, 0, { top: 'roof' }); // loading dock shelter

  // ------------------------------------------------ entrance canopy + rotunda (real proportions, see reference photo)
  const CH = 4.3, CT = 0.95, RC = [-28.8, -31.4], RR = 5.9;
  box('fascia', -30.05, -0.2, CH - CT, 9.3, 9.8, CT, 0, { top: 'roof', bottom: 'soffit' });
  box('fascia', -31.55, -18.25, CH - CT, 6.3, 26.3, CT, 0, { top: 'roof', bottom: 'soffit' });
  cyl('fascia', RC[0], RC[1], CH - CT, RR, RR, CT, 64, { top: 'roof', bottom: 'soffit' });
  cyl('stone', RC[0], RC[1], CH - 0.12, RR + 0.07, RR + 0.07, 0.14, 64); cyl('stone', RC[0], RC[1], CH - CT - 0.03, RR + 0.07, RR + 0.07, 0.14, 64);
  const pier = (u, v) => { box('stone', u, v, 0, 1.05, 1.05, 0.55); box('brick', u, v, 0.55, 0.85, 0.85, CH - CT - 0.8); box('stone', u, v, CH - CT - 0.25, 1.0, 1.0, 0.25); };
  for (const v of [2.2, -4.3, -10.8, -17.3, -23.8]) pier(-33.95, v);
  for (const v of [-10.8, -17.3, -23.8]) pier(-29.15, v);
  for (const a of [185, 232, 279, 326, 13, 60]) pier(RC[0] + 5.0 * Math.cos(a * Math.PI / 180), RC[1] + 5.0 * Math.sin(a * Math.PI / 180));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; disc('white', RC[0] + RR * 0.55 * Math.cos(a), RC[1] + RR * 0.55 * Math.sin(a), CH - CT - 0.01, 0.16, 8); }
  cyl('metal', RC[0], RC[1], CH, 0.08, 0.05, 8.6, 8);
  {
    const y0 = 7.5, y1 = 8.5, v = RC[1], u = RC[0] + 0.08;
    quad('flagRed', P(u, y0, v), P(u + 0.5, y0, v), P(u + 0.5, y1, v), P(u, y1, v));
    quad('white', P(u + 0.5, y0, v), P(u + 1.5, y0, v), P(u + 1.5, y1, v), P(u + 0.5, y1, v));
    quad('flagRed', P(u + 1.5, y0, v), P(u + 2.0, y0, v), P(u + 2.0, y1, v), P(u + 1.5, y1, v));
    for (const dv of [0.02, -0.02]) quad('flagRed', P(u + 1.0, y0 + 0.15, v + dv), P(u + 1.3, y0 + 0.5, v + dv), P(u + 1.0, y1 - 0.15, v + dv), P(u + 0.7, y0 + 0.5, v + dv));
  }
  XF = null;

  // ------------------------------------------------------------------- site
  const Y = { asphalt: 0.03, road: 0.035, concrete: 0.06, paver: 0.07, rubber: 0.08, line: 0.1, paint: 0.12 };
  flat('grass', [[-1400, -1400], [1400, -1400], [1400, 1400], [-1400, 1400]], 0);

  // OSM roads
  const roads = OSM.roads.map(r => ({ ...r, w: r.type === 'tertiary' ? (r.name.startsWith('Glen') ? 14 : 11) : 8.5, wp: lineW(r.pts) }));
  const nearRoad = (p, self, margin) => roads.some(r => r !== self && distLine(p, r.pts) < r.w / 2 + margin);
  for (const r of roads) {
    strip('road', r.wp, r.w, Y.road);
    if (r.type === 'tertiary') {
      strip('yellow', r.wp, 0.12, Y.line, 0.13); strip('yellow', r.wp, 0.12, Y.line, -0.13);
      if (r.w > 12) { strip('paintWhite', r.wp, 0.15, Y.line, 5.1); strip('paintWhite', r.wp, 0.15, Y.line, -5.1); }
    }
    // sidewalks, broken where another road crosses
    for (const side of [-1, 1]) {
      const off = side * (r.w / 2 + 2.6);
      const sw = offsetLine(densify(r.pts, 3), off);
      let run = [];
      const flush = () => { if (run.length > 1) strip('concrete', Wl(run), 1.6, Y.concrete); run = []; };
      for (const p of sw) { if (nearRoad(p, r, 0.5)) flush(); else run.push(p); }
      flush();
    }
  }
  for (const s of OSM.service) strip('asphalt', lineW(s), 6, Y.asphalt);
  for (const s of OSM.paths) strip('concrete', lineW(s), 2.2, Y.concrete - 0.005);
  // crosswalks at Glenashton / Grosvenor
  function zebra(at, dir, width) {
    const p = W(at), l = Math.hypot(dir[0], dir[1]), d = [dir[0] / l, dir[1] / l], n = [-d[1], d[0]];
    for (let s = -width / 2 + 0.4; s < width / 2; s += 1.0) {
      const c = [p[0] + n[0] * s, p[1] + n[1] * s];
      quad('paintWhite', P(c[0] - d[0] * 1.5 - n[0] * 0.25, Y.paint, c[1] - d[1] * 1.5 - n[1] * 0.25), P(c[0] + d[0] * 1.5 - n[0] * 0.25, Y.paint, c[1] + d[1] * 1.5 - n[1] * 0.25),
        P(c[0] + d[0] * 1.5 + n[0] * 0.25, Y.paint, c[1] + d[1] * 1.5 + n[1] * 0.25), P(c[0] - d[0] * 1.5 + n[0] * 0.25, Y.paint, c[1] - d[1] * 1.5 + n[1] * 0.25), UP);
    }
  }
  zebra([50, -77.3], [44, -20], 14); zebra([82, -63], [26, 9], 14); zebra([68.5, -84], [-10, 25], 11);

  // school parking and driveways (traced, then warped)
  const lots = [
    [[-106, 28], [-100, 40], [-52, 63], [-36.6, 63], [-36.6, 6], [-37.6, 4.7], [-37.6, -38.6], [-46, -43], [-46, -70], [-82, -70], [-92, -58], [-106, -20]],
    [[-58, 57], [-34.5, 60.5], [-22, 60.5], [-13.2, 69.5], [-13.2, 77.5], [64, 77.5], [64, 119], [-8, 119], [-40, 101], [-58, 74]],
    [[-37, -50], [22, -50], [22, -65], [-35, -89], [-37, -89]],
    [[-46, -43], [50, -43], [58, -45.5], [65, -52], [67, -61], [60, -64.5], [56, -56], [48, -50], [-46, -50]],
    [[-46, -50], [-37.5, -50], [-37.5, -101], [-46, -104.5]],
  ];
  for (const l of lots) {
    const w = Wl(densify(l.concat([l[0]]), 5)).slice(0, -1);
    flat('asphalt', w, Y.asphalt);
    const ring = w.concat([w[0]]);
    for (let i = 1; i < ring.length; i++) { const a = ring[i - 1], b = ring[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.1) box('concrete', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, L, 0.2, 0.15, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI); }
  }
  const pave = (m, pts, y) => flat(m, Wl(densify(pts.concat([pts[0]]), 4)).slice(0, -1), y);
  pave('paver', [[-37.5, 4.7], [-25, 4.7], [-25, -24.5], [-21.5, -27], [-21.5, -38.5], [-37.5, -38.5]], Y.paver);
  pave('paver', [[-50, 10], [-36.6, 10], [-36.6, 44], [-50, 44]], Y.paver);
  pave('concrete', [[62.3, 80], [70, 80], [70, 6], [77, -18], [73, -47], [58, -47], [62.3, -26]], Y.concrete);
  strip('concrete', lineW([[72, -42], [66.5, -58]]), 3.2, Y.concrete);
  strip('concrete', lineW([[-21.5, -34], [-9, -40], [-6.5, -43]]), 2.6, Y.concrete);
  pave('rubber', [[-6.5, -25.9], [53, -25.6], [53, -34.9], [43.7, -41.5], [43.7, -43], [-3, -43], [-6.5, -38]], Y.rubber);
  { // painted games on the plaza
    const r = (u0, u1, v0, v1) => { const a = W([u0, v0]), b = W([u1, v1]); rect('pink', Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), Y.paint); };
    r(3.7, 19, -41.8, -40.9); r(3.7, 19, -38.2, -37.3); r(3.7, 4.6, -40.9, -38.2); r(18.1, 19, -40.9, -38.2);
    const el = (rx, ry) => Array.from({ length: 48 }, (_, i) => W([39.6 + rx * Math.cos(i / 48 * TAU), -36.2 + ry * Math.sin(i / 48 * TAU)]));
    ribbon('pink', el(5.9, 5.3), el(4.8, 4.2), Y.paint);
    const c = W([39.6, -36.2]); box('white', c[0], c[1], 0.08, 6.5, 2.0, 0.45, 35); box('white', c[0], c[1], 0.08, 6.5, 2.0, 0.45, 125);
    for (const p of [[23.6, -41], [32.2, -41], [23.6, -38.4], [32.2, -38.4]]) { const q = W(p); cyl('metal', q[0], q[1], 0, 0.09, 0.09, 3.2, 6); }
    const s = W([27.9, -39.7]); box('unit', s[0], s[1], 3.2, 13.5, 5, 0.18, 0, { bottom: true });
    const k = W([49.3, -29.9]); box('white', k[0], k[1], 0, 3.2, 3.2, 2.7, 0, { top: 'roof' });
    for (const p of [[8, -39.5], [15.5, -39.6]]) { const q = W(p); box('wood', q[0], q[1], 0.08, 2.2, 0.8, 0.45); }
  }
  for (const p of [[-41.5, 39.5], [-39, 33], [-39, 27], [-39, 21], [-41.3, 15.5], [-44, 30], [-44, 22]]) { const q = W(p); cyl('wood', q[0], q[1], 0, 0.95, 0.95, 0.75, 10); cyl('metal', q[0], q[1], 0.75, 0.04, 0.04, 1.5, 5); cyl('umbrella', q[0], q[1], 2.1, 1.7, 0, 0.6, 8); }
  { const c = W([-68, 36]); cyl('concrete', c[0], c[1], 0, 10.8, 10.8, 0.15, 40, { top: 'grass' }); }
  for (const v of [12, 25, 38, 51, 64, 75]) { const q = W([66.3, v]); box('concrete', q[0], q[1], 0, 2.4, 6, 0.55, 0, { top: 'meadow' }); }

  // running track and football field
  const TC = W([118.6, 69.1]), LS = 82.8;
  const stadium = (R, n = 36) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pts.push([TC[0] + R * Math.cos(a), TC[1] + LS / 2 + R * Math.sin(a)]); }
    for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; pts.push([TC[0] + R * Math.cos(a), TC[1] - LS / 2 + R * Math.sin(a)]); }
    return pts;
  };
  ribbon('track', stadium(45), stadium(37.5), 0.05);
  for (let k = 0; k <= 6; k++) ribbon('paintWhite', stadium(37.5 + k * 1.25 + 0.05), stadium(37.5 + k * 1.25 - 0.05), 0.08);
  ribbon('concrete', stadium(37.5), stadium(37.2), 0.07);
  flat('field', stadium(37.2), 0.04);
  for (let i = 0; i < 22; i += 2) rect('field2', TC[0] - 29.7, TC[0] + 29.7, TC[1] - 50.3 + i * 4.572, TC[1] - 50.3 + (i + 1) * 4.572, 0.055);
  for (let i = 0; i <= 11; i++) rect('paintWhite', TC[0] - 29.7, TC[0] + 29.7, TC[1] - 50.3 + i * 9.144 - 0.07, TC[1] - 50.3 + i * 9.144 + 0.07, 0.085);
  for (const s of [-1, 1]) rect('paintWhite', TC[0] + s * 29.7 - 0.07, TC[0] + s * 29.7 + 0.07, TC[1] - 50.3, TC[1] + 50.3, 0.085);
  for (const s of [-1, 1]) {
    const v = TC[1] + s * 50.3;
    cyl('yellow', TC[0], v, 0, 0.13, 0.13, 3, 8); box('yellow', TC[0], v, 3, 5.7, 0.2, 0.2);
    cyl('yellow', TC[0] - 2.8, v, 3, 0.09, 0.09, 6, 6); cyl('yellow', TC[0] + 2.8, v, 3, 0.09, 0.09, 6, 6);
  }
  for (const s of [-1, 1]) { // aluminium bleachers on the home side
    const u = TC[0] - 49, v = TC[1] + s * 14;
    for (let r = 0; r < 6; r++) box('metal', u - r * 0.8, v, r * 0.42, 0.8, 18, 0.42 + 0.04, 0, { top: 'metal' });
  }

  // baseball diamond (OSM pitch) with backstop
  if (OSM.pitch) {
    flat('field', Wl(densify(OSM.pitch, 6)).slice(0, -1), 0.03);
    const home = W([-88.5, 156.3]), cen = W(OSM.pitch.slice(0, -1).reduce((s, p) => [s[0] + p[0] / (OSM.pitch.length - 1), s[1] + p[1] / (OSM.pitch.length - 1)], [0, 0]));
    const ax = Math.atan2(cen[1] - home[1], cen[0] - home[0]);
    const fan = [home]; for (let i = 0; i <= 24; i++) { const a = ax - 0.8 + 1.6 * i / 24; fan.push([home[0] + 36 * Math.cos(a), home[1] + 36 * Math.sin(a)]); }
    flat('sand', fan, 0.045);
    const base = a => [home[0] + 27.4 * Math.cos(ax + a), home[1] + 27.4 * Math.sin(ax + a)];
    const d2 = [home[0] + 2.5 * Math.cos(ax), home[1] + 2.5 * Math.sin(ax)], d1 = base(-Math.PI / 4), d3 = base(Math.PI / 4), dm = [home[0] + 38.8 * Math.cos(ax) * 0.62, home[1] + 38.8 * Math.sin(ax) * 0.62];
    flat('field2', [d2, [d1[0] * 0.92 + home[0] * 0.08, d1[1] * 0.92 + home[1] * 0.08], [home[0] + 33 * Math.cos(ax), home[1] + 33 * Math.sin(ax)], [d3[0] * 0.92 + home[0] * 0.08, d3[1] * 0.92 + home[1] * 0.08]], 0.05);
    disc('sand', dm[0], dm[1], 0.055, 2.7, 20);
    for (const b of [d1, d3, [home[0] + 38.8 * Math.cos(ax), home[1] + 38.8 * Math.sin(ax)]]) box('white', b[0], b[1], 0.05, 0.4, 0.4, 0.1, ax * 180 / Math.PI + 45);
    for (let i = 0; i <= 10; i++) {
      const a = ax + Math.PI - 0.9 + 1.8 * i / 10, p = [home[0] + 16 * Math.cos(a), home[1] + 16 * Math.sin(a)];
      cyl('fence', p[0], p[1], 0, 0.05, 0.05, 6, 6);
      if (i < 10) { const a2 = ax + Math.PI - 0.9 + 1.8 * (i + 1) / 10, q = [home[0] + 16 * Math.cos(a2), home[1] + 16 * Math.sin(a2)]; quad('fence', P(p[0], 0, p[1]), P(q[0], 0, q[1]), P(q[0], 6, q[1]), P(p[0], 6, p[1])); }
    }
  }
  if (OSM.pond) { const w = Wl(densify(OSM.pond, 5)).slice(0, -1); flat('meadow', offsetLine(w.concat([w[0]]), -4).slice(0, -1), 0.01); flat('water', w, 0.02); }
  if (OSM.playground) flat('sand', Wl(OSM.playground).slice(0, -1), 0.04);

  // neighbouring buildings from OSM
  if (OSM.civic) {
    const poly = Wl(OSM.civic.slice(0, -1)); if (area2(poly) < 0) poly.reverse();
    const civic = { name: 'IRCC', h: 9, poly }, arenaPoly = Wl([[-203, -9], [-166, -9], [-166, 23], [-203, 23]]);
    const arena = { name: 'arena', h: 13.5, poly: area2(arenaPoly) < 0 ? arenaPoly.reverse() : arenaPoly };
    building(civic, [civic, arena], 'civic', 'roofDark');
    building(arena, [civic, arena], 'civic', 'metalRoof');
  }
  const extraLots = [[[-200, -112], [-112, -112], [-100, -50], [-125, -40], [-200, -40]]];
  for (const l of extraLots) flat('asphalt', Wl(densify(l.concat([l[0]]), 5)).slice(0, -1), Y.asphalt);
  if (OSM.retail) {
    const poly = Wl(OSM.retail.slice(0, -1)); if (area2(poly) < 0) poly.reverse();
    building({ name: 'retail', h: 6.5, poly }, [], 'retail', 'roof');
    flat('asphalt', Wl(densify([[111.9, -87.8], [125.4, -136.0], [100, -128], [88, -100], [96, -86]], 4)), Y.asphalt);
  }

  // portables and sheds behind the school
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const q = W([33.3 + i * 10.7, 102.8 + j * 8.6]); box('portable', q[0], q[1], 0.3, 10, 7.4, 3, 0, { top: 'portableRoof' }); box('frame', q[0] - 3, q[1] - 3.72, 0.3, 1, 0.06, 2.1); box('concrete', q[0] - 3, q[1] - 4.6, 0, 1.6, 1.6, 0.3); }
  { const q = W([20, 112.5]); box('shed', q[0], q[1], 0, 4.6, 6, 2.8, 0, { top: 'houseRoof2' }); }
  for (const p of [[-28.5, 90.5], [-18.6, 95.2]]) { const q = W(p); box('portable', q[0], q[1], 0.3, 12, 7, 3, 25, { top: 'portableRoof' }); }
  for (const p of [[-69, -8.7], [-64, -27.7], [-75, 8.8], [-60, -47.3], [-24, -65], [-6, -62], [12, -60], [-20, 100], [50, 92], [-90, 0], [-50, 70], [20, -48]]) { const q = W(p); cyl('metal', q[0], q[1], 0, 0.13, 0.09, 10, 8); box('frame', q[0] + 0.6, q[1], 9.8, 1.6, 0.45, 0.2); box('headlight', q[0] + 0.6, q[1], 9.75, 1.2, 0.3, 0.06); }

  // ------------------------------------------------------- prototypes
  // trees
  const LEAVES = ['leaf1', 'leaf2', 'leaf3', 'leaf4', 'leaf5'];
  for (let t = 0; t < 8; t++) proto('tree' + t, () => {
    const h = rr(2.6, 3.6), lm = LEAVES[t % LEAVES.length], R = rr(2.6, 3.4);
    cyl('trunk', 0, 0, 0, 0.26, 0.16, h + R * 0.6, 7);
    for (let b = 0; b < 3; b++) { const a = rr(0, TAU); quad('trunk', P(0, h * 0.8, 0), P(0.1, h * 0.8, 0), P(Math.cos(a) * 1.6, h + 1.4, Math.sin(a) * 1.6), P(Math.cos(a) * 1.6 + 0.1, h + 1.4, Math.sin(a) * 1.6)); }
    const lobes = 2 + (t % 2);
    blob(lm, 0, h + R * 0.95, 0, R, R * 0.85, 0.22);
    for (let i = 0; i < lobes; i++) { const a = i / lobes * TAU + rr(-0.3, 0.3), d = R * rr(0.45, 0.7); blob(lm, Math.cos(a) * d, h + R * rr(0.55, 1.2), Math.sin(a) * d, R * rr(0.55, 0.75), R * rr(0.5, 0.7), 0.25); }
  });
  // low-detail versions used for trees far from the school (about a tenth of the triangles, no shadows)
  for (let t = 0; t < 4; t++) proto('treeLo' + t, () => {
    const h = rr(2.6, 3.4), R = rr(2.7, 3.3), lm = LEAVES[t % LEAVES.length];
    cyl('trunk', 0, 0, 0, 0.26, 0.16, h + R * 0.5, 5);
    blob(lm, 0, h + R * 0.9, 0, R * 1.05, R * 0.9, 0.2, ICO0);
    blob(lm, R * 0.4, h + R * 0.6, R * 0.2, R * 0.7, R * 0.6, 0.2, ICO0);
  });
  proto('pineLo', () => { cyl('trunk', 0, 0, 0, 0.28, 0.18, 2, 5); cyl('pine', 0, 0, 1.2, 3.0, 0.4, 5, 7); cyl('pine', 0, 0, 5.0, 2.0, 0, 5, 7); });
  for (let t = 0; t < 3; t++) proto('pine' + t, () => {
    cyl('trunk', 0, 0, 0, 0.28, 0.18, 2.2, 7);
    const tiers = 6 + t;
    for (let i = 0; i < tiers; i++) { const y = 1.2 + i * 1.25, r = 3.0 * (1 - i / (tiers + 0.8)) + 0.3; cyl('pine', 0, 0, y, r, r * 0.15, 2.3, 11, { bottom: 'pine' }); }
  });
  // cars: sedan, suv, hatchback in each colour
  const CAR_SHAPES = {
    sedan: { len: 2.3, lower: [[-2.3, 0.3], [2.3, 0.3], [2.34, 0.6], [2.2, 0.82], [1.25, 0.93], [-1.65, 0.96], [-2.28, 0.88], [-2.34, 0.6]], cab: [[1.25, 0.93], [0.4, 1.4], [-0.95, 1.42], [-1.65, 0.96]], w: 0.9, cw: 0.76 },
    suv: { len: 2.4, lower: [[-2.4, 0.36], [2.4, 0.36], [2.43, 0.7], [2.25, 0.98], [1.5, 1.05], [-2.4, 1.08], [-2.43, 0.7]], cab: [[1.5, 1.05], [0.85, 1.7], [-2.25, 1.73], [-2.4, 1.08]], w: 0.95, cw: 0.82 },
    hatch: { len: 2.05, lower: [[-2.05, 0.3], [2.05, 0.3], [2.08, 0.6], [1.95, 0.83], [1.1, 0.94], [-2.0, 0.97], [-2.08, 0.6]], cab: [[1.1, 0.94], [0.3, 1.45], [-1.75, 1.47], [-2.0, 0.97]], w: 0.88, cw: 0.76 },
  };
  for (const [shape, c] of Object.entries(CAR_SHAPES)) { const col = 'carPaint'; proto(`car_${shape}`, () => {
    const F = frame(0, 0, 0);
    prism(F, c.lower, -c.w, c.w, col, col);
    prism(F, c.cab, -c.cw, c.cw, i => (i === 1 || i === 3 ? col : 'carGlass'), 'carGlass');
    for (const a of [c.len - 0.85, -(c.len - 0.8)]) for (const s of [-1, 1]) {
      prism(F, circle(a, 0.33, 0.33, 8), s > 0 ? c.w - 0.22 : -c.w - 0.02, s > 0 ? c.w + 0.02 : -c.w + 0.22, 'tyre', 'tyre');
      prism(F, circle(a, 0.33, 0.19, 6), s > 0 ? c.w + 0.02 : -c.w - 0.03, s > 0 ? c.w + 0.03 : -c.w - 0.02, 'chrome', 'chrome');
    }
    const fa = c.lower[2][0] + 0.005, ra = -fa;
    for (const s of [-1, 1]) {
      quad('headlight', F.p(fa, 0.62, s * 0.55), F.p(fa, 0.62, s * (c.w - 0.08)), F.p(fa - 0.05, 0.76, s * (c.w - 0.1)), F.p(fa - 0.05, 0.76, s * 0.55), F.d(1, 0, 0));
      quad('taillight', F.p(ra, 0.65, s * 0.5), F.p(ra, 0.65, s * (c.w - 0.08)), F.p(ra, 0.82, s * (c.w - 0.08)), F.p(ra, 0.82, s * 0.5), F.d(-1, 0, 0));
    }
    quad('frame', F.p(fa + 0.01, 0.42, -0.6), F.p(fa + 0.01, 0.42, 0.6), F.p(fa + 0.01, 0.56, 0.6), F.p(fa + 0.01, 0.56, -0.6), F.d(1, 0, 0));
  }); }
  // houses: two storeys, gable roof, attached garage; front faces local -b
  const HOUSE_WALLS = ['houseBrick', 'houseSiding', 'houseBrick', 'houseSiding2', 'houseStone', 'houseBrick'], HOUSE_ROOFS = ['houseRoof', 'houseRoof2', 'houseRoof3'];
  for (let t = 0; t < 10; t++) proto('house' + t, () => {
    const wm = HOUSE_WALLS[t % HOUSE_WALLS.length], rm = HOUSE_ROOFS[t % 3], w = rr(9.5, 11.5), d = rr(9, 11), h = 6.0, ph = rr(2.6, 3.4), hip = t % 4 === 1;
    const F = frame(0, 0, 0), G = frame(0, 0, 90);
    box(wm, 0, 0, 0, w, d, h);
    if (hip) { // hipped roof
      const o = 0.5, e = [[-w / 2 - o, -d / 2 - o], [w / 2 + o, -d / 2 - o], [w / 2 + o, d / 2 + o], [-w / 2 - o, d / 2 + o]], r0 = [-w / 2 + d / 2, 0], r1 = [w / 2 - d / 2, 0];
      quad(rm, P(e[0][0], h, e[0][1]), P(e[1][0], h, e[1][1]), P(r1[0], h + ph, 0), P(r0[0], h + ph, 0), [0, 1, 1]);
      quad(rm, P(e[3][0], h, e[3][1]), P(e[2][0], h, e[2][1]), P(r1[0], h + ph, 0), P(r0[0], h + ph, 0), [0, 1, -1]);
      tri(rm, P(e[0][0], h, e[0][1]), P(e[3][0], h, e[3][1]), P(r0[0], h + ph, 0), [-1, 1, 0]); tri(rm, P(e[1][0], h, e[1][1]), P(e[2][0], h, e[2][1]), P(r1[0], h + ph, 0), [1, 1, 0]);
      flat('trim', e, h - 0.02);
    } else prism(G, [[-d / 2 - 0.5, h - 0.1], [d / 2 + 0.5, h - 0.1], [0, h + ph]], -w / 2 - 0.4, w / 2 + 0.4, i => (i === 0 ? 'trim' : rm), wm);
    // garage
    const gw = 6.2, gd = 7, gu = w / 2 + gw / 2;
    box(wm, gu, -d / 2 + gd / 2 - 0.6, 0, gw, gd, 3.3);
    prism(frame(gu, -d / 2 + gd / 2 - 0.6, 90), [[-gd / 2 - 0.3, 3.2], [gd / 2 + 0.3, 3.2], [0, 4.9]], -gw / 2 - 0.3, gw / 2 + 0.3, i => (i === 0 ? 'trim' : rm), wm);
    const fz = -d / 2 - 0.62, win = (a, y, ww, hh, back = false) => {
      const z = back ? d / 2 : -d / 2, o = back ? 1 : -1, hn = [0, 0, back ? -1 : 1];
      quad('trim', P(a - ww / 2 - 0.12, y - 0.12, z + o * 0.02), P(a + ww / 2 + 0.12, y - 0.12, z + o * 0.02), P(a + ww / 2 + 0.12, y + hh + 0.12, z + o * 0.02), P(a - ww / 2 - 0.12, y + hh + 0.12, z + o * 0.02), hn);
      quad('houseGlass', P(a - ww / 2, y, z + o * 0.04), P(a + ww / 2, y, z + o * 0.04), P(a + ww / 2, y + hh, z + o * 0.04), P(a - ww / 2, y + hh, z + o * 0.04), hn);
    };
    quad('garage', P(gu - 2.5, 0, fz - 0.02), P(gu + 2.5, 0, fz - 0.02), P(gu + 2.5, 2.3, fz - 0.02), P(gu - 2.5, 2.3, fz - 0.02), [0, 0, 1]);
    win(-w / 4, 0.9, 1.6, 1.5); win(w / 6, 0, 1.0, 2.2); win(-w / 3, 3.7, 1.2, 1.3); win(0, 3.7, 1.2, 1.3); win(w / 3, 3.7, 1.2, 1.3);
    for (const a of [-w / 3, 0, w / 3]) { win(a, 0.9, 1.4, 1.5, true); win(a, 3.7, 1.2, 1.3, true); }
    box('concrete', w / 6, -d / 2 - 0.8, 0, 2.2, 1.6, 0.25);
    if (t % 3 === 0) box('houseStone', -w / 3, d / 6, h + ph * 0.3, 1.0, 1.0, ph * 0.9);
  });
  proto('bus', () => {
    const F = frame(0, 0, 90);
    prism(F, [[-6, 0.5], [6, 0.5], [6, 2.0], [5.6, 2.9], [-6, 3.05]], -1.25, 1.25, 'bus', 'bus');
    box('carGlass', 0, -0.3, 1.85, 2.54, 9.8, 0.8); box('white', 0, 0, 3.0, 2.3, 11.6, 0.08);
    for (const v of [-4, 3.8]) for (const s of [-1, 1]) prism(frame(s * 1.1, v, 90), circle(0, 0.5, 0.5, 12), -0.17, 0.17, 'tyre', 'tyre');
  });

  // ---------------------------------------------------- populate the site
  const placed = [];
  const LOD_DIST = 290;
  const tree = (o, s = rr(0.8, 1.25), conifer = rnd() < 0.15) => {
    const p = W(o), far = Math.hypot(p[0] - KC[0], p[1] - KC[1]) > LOD_DIST;
    const name = conifer ? (far ? 'pineLo' : 'pine' + Math.floor(rnd() * 3)) : (far ? 'treeLo' + Math.floor(rnd() * 4) : 'tree' + Math.floor(rnd() * 8));
    place(name, p[0], p[1], rr(0, 360), s);
  };
  const carNames = Object.keys(inst).filter(n => n.startsWith('car_'));
  const car = (p, rot) => place(pick(carNames), p[0], p[1], rot, 1, 0, pick(CAR_COLOURS)[1]);
  function carRow(a0, b0, occ = 0.75) {
    const a = W(a0), b = W(b0), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 2.75), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ang = Math.atan2(d[1], d[0]) * 180 / Math.PI + 90;
    for (let i = 0; i <= n; i++) {
      const lu = a[0] + d[0] * i * 2.75, lv = a[1] + d[1] * i * 2.75;
      quad('paintWhite', P(lu - d[0] * 0.06 - d[1] * 2.6, Y.line, lv - d[1] * 0.06 + d[0] * 2.6), P(lu + d[0] * 0.06 - d[1] * 2.6, Y.line, lv + d[1] * 0.06 + d[0] * 2.6), P(lu + d[0] * 0.06 + d[1] * 2.6, Y.line, lv + d[1] * 0.06 - d[0] * 2.6), P(lu - d[0] * 0.06 + d[1] * 2.6, Y.line, lv - d[1] * 0.06 - d[0] * 2.6), UP);
      if (i < n && rnd() < occ) car([lu + d[0] * 1.375, lv + d[1] * 1.375], ang + (rnd() < 0.5 ? 0 : 180) + rr(-3, 3));
    }
    for (const e of [[a, -1], [b, 1]]) { // landscaped island at each end of the row
      const c = [e[0][0] + d[0] * e[1] * 2.2, e[0][1] + d[1] * e[1] * 2.2];
      box('concrete', c[0], c[1], 0, 3.0, 5.4, 0.16, Math.atan2(d[1], d[0]) * 180 / Math.PI, { top: 'meadow' });
      if (rnd() < 0.6) place('tree' + Math.floor(rnd() * 8), c[0], c[1], rr(0, 360), rr(0.55, 0.75));
    }
  }
  [[[-88, 11.5], [-62, 11.5]], [[-88, 6.1], [-62, 6.1]], [[-84, -6], [-50, -6]], [[-84, -11.4], [-50, -11.4]], [[-78, -25], [-50, -25]], [[-78, -30.4], [-50, -30.4]],
   [[-72, -44.6], [-50, -44.6]], [[-72, -50], [-50, -50]], [[-74, -64], [-50, -64]], [[-101.5, 18], [-101.5, -20]], [[-95, 39], [-58, 56.6]],
   [[-31, -53], [-31, -86]], [[-18.2, -54], [-18.2, -76]], [[-12.8, -54], [-12.8, -76]], [[-0.2, -54], [-0.2, -70]], [[5.2, -54], [5.2, -68]], [[18.6, -53], [18.6, -64]],
   [[-6, 109], [18, 109]], [[-30, 80], [-16, 80]], [[0, 116], [30, 116]],
   [[-190, -100], [-125, -100]], [[-190, -94.6], [-125, -94.6]], [[-190, -78], [-122, -78]], [[-190, -72.6], [-122, -72.6]], [[-190, -56], [-118, -56]]].forEach(r => carRow(r[0], r[1], 0.55));
  { const b = W([-40.2, -8]); place('bus', b[0] - 1, b[1], 0); const b2 = W([-40.2, 10]); place('bus', b2[0] - 1, b2[1] + 4, 0); }
  // cars driving on the streets
  for (const r of roads) {
    const pts = r.wp; let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += L;
      if (acc > (r.type === 'tertiary' ? 45 : 110) && rnd() < 0.6) {
        acc = 0; const s = rnd() < 0.5 ? 1 : -1, dir = Math.atan2(b[1] - a[1], b[0] - a[0]), off = s * (r.w > 12 ? 3.0 : 2.2);
        car([b[0] - Math.sin(dir) * off, b[1] + Math.cos(dir) * off], dir * 180 / Math.PI + (s > 0 ? 0 : 180));
      }
    }
  }

  // houses along the real streets
  const siteOrig = [[-35, -112], [-35, 150], [60, 195], [172, 250], [172, -36], [132, -44], [92, -56], [55, -72]];
  const blocked = (p) => inPoly(p[0], p[1], siteOrig) || OSM.parks.some(pk => inPoly(p[0], p[1], pk)) || (OSM.pond && inPoly(p[0], p[1], OSM.pond))
    || (OSM.retail && Math.hypot(p[0] - 128, p[1] - 105 * -1) < 45) || Math.hypot(p[0] - KC[0], p[1] - KC[1]) > 640;
  for (const r of roads) {
    if (r.name.startsWith('Grosvenor') || r.name.startsWith('Glenashton')) continue;
    const pts = densify(r.pts, 2);
    for (const side of [-1, 1]) {
      let last = -99;
      for (let i = 1; i < pts.length; i++) {
        if (i - last < 8) continue;
        const a = pts[i - 1], b = pts[i], dl = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / dl * side, (b[0] - a[0]) / dl * side];
        const off = r.w / 2 + 14 + rr(0, 2), c = [b[0] + n[0] * off, b[1] + n[1] * off];
        if (blocked(c) || nearRoad(c, null, 9) || placed.some(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 15)) continue;
        last = i; placed.push(c);
        const rot = Math.atan2(-n[0], n[1]) * 180 / Math.PI, wc = W(c);
        place('house' + Math.floor(rnd() * 10), wc[0], wc[1], rot);
        // driveway to the street, front yard and back yard trees
        const fr = rot * Math.PI / 180, fa = [Math.cos(fr), Math.sin(fr)], fb = [-Math.sin(fr), Math.cos(fr)];
        const g0 = [wc[0] + fa[0] * 8.3 - fb[0] * 5, wc[1] + fa[1] * 8.3 - fb[1] * 5], g1 = W([b[0] + n[0] * (r.w / 2 + 0.2) + fa[0] * 8.3, b[1] + n[1] * (r.w / 2 + 0.2) + fa[1] * 8.3]);
        strip('asphalt', [g0, g1], 5.4, Y.asphalt);
        if (rnd() < 0.6) tree([c[0] - n[0] * (off - r.w / 2 - 6) + rr(-3, 3), c[1] - n[1] * (off - r.w / 2 - 6) + rr(-3, 3)], rr(0.6, 1.0));
        if (rnd() < 0.7) tree([c[0] + n[0] * rr(11, 16) + rr(-4, 4), c[1] + n[1] * rr(11, 16) + rr(-4, 4)], rr(0.8, 1.3), rnd() < 0.25);
      }
    }
  }
  // Glenashton: houses on the south side back onto the road
  {
    const g = roads.find(r => r.name.startsWith('Glenashton')), pts = densify(g.pts, 2);
    let last = -99;
    for (let i = 1; i < pts.length; i++) {
      if (i - last < 8) continue;
      const a = pts[i - 1], b = pts[i], dl = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / dl, -(b[0] - a[0]) / dl];
      const c = [b[0] + n[0] * 26, b[1] + n[1] * 26];
      if (blocked(c) || nearRoad(c, g, 9) || placed.some(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 15)) continue;
      last = i; placed.push(c);
      const wc = W(c); place('house' + Math.floor(rnd() * 10), wc[0], wc[1], Math.atan2(n[0], -n[1]) * 180 / Math.PI);
      for (let k = 0; k < 2; k++) if (rnd() < 0.7) tree([b[0] + n[0] * rr(10, 14) + rr(-6, 6), b[1] + n[1] * rr(10, 14) + rr(-6, 6)], rr(0.8, 1.2));
    }
  }

  // trees on the school grounds and in the parks
  const glen = roads.find(r => r.name.startsWith('Glenashton'));
  for (let i = 1; i < glen.pts.length; i++) {
    const a = glen.pts[i - 1], b = glen.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    for (let t = 0; t < L; t += 14) { const p = [a[0] + (b[0] - a[0]) * t / L + n[0] * 11.5, a[1] + (b[1] - a[1]) * t / L + n[1] * 11.5]; if (Math.hypot(p[0] - KC[0], p[1] - KC[1]) < 330 && !nearRoad(p, glen, 4)) tree(p, rr(0.9, 1.2), false); }
  }
  const onLot = p => lots.concat(extraLots).some(l => inPoly(p[0], p[1], l));
  const nearSchool = p => sections.some(s => inPoly(p[0], p[1], s.poly)) || Math.hypot(p[0] + 30, p[1] + 10) < 22;
  const inTrack = p => { const w = W(p); const dv = Math.max(0, Math.abs(w[1] - TC[1]) - LS / 2); return Math.hypot(w[0] - TC[0], dv) < 50; };
  const scatter = (n, poly, opts2 = {}) => {
    const us = poly.map(p => p[0]), vs = poly.map(p => p[1]);
    for (let i = 0, t = 0; i < n && t < n * 30; t++) {
      const p = [rr(Math.min(...us), Math.max(...us)), rr(Math.min(...vs), Math.max(...vs))];
      if (!inPoly(p[0], p[1], poly) || onLot(p) || nearSchool(p) || inTrack(p) || nearRoad(p, null, 3) || (OSM.pitch && inPoly(p[0], p[1], OSM.pitch)) || (OSM.pond && inPoly(p[0], p[1], OSM.pond))) continue;
      if (OSM.civic && inPoly(p[0], p[1], OSM.civic)) continue;
      if (opts2.avoid && opts2.avoid(p)) continue;
      tree(p, rr(0.85, 1.35), rnd() < (opts2.conifer ?? 0.15)); i++;
    }
  };
  scatter(380, [[-40, 115], [60, 125], [172, 160], [172, 250], [60, 195], [-35, 150]], { conifer: 0.2 });        // wooded ravine north of the school
  scatter(45, [[72, -48], [160, -38], [160, 18], [78, 18]]);                                                    // lawn between the school and the track
  scatter(90, [[160, -36], [172, -36], [172, 160], [160, 160]]);                                                // buffer east of the track
  scatter(60, [[-110, 75], [-40, 100], [-40, 120], [-60, 150], [-120, 140]]);
  for (const pk of OSM.parks) scatter(170, pk, { conifer: 0.25 });
  [[30, -55], [42, -58], [36, -62], [-17, -30], [-12, -35], [-19, -36.5], [-66, 38], [-71, 33], [-64, 31], [-50, 36], [-52, 26], [-108, -60], [-102, -40]].forEach(p => tree(p, 0.95));
  for (const v of [12, 25, 38, 51, 64, 75]) tree([66.3, v], 0.6, false);
  for (const v of [37.5, 31, 24.5, 18, 12]) tree([-46.8, v], 0.7, false);
  tree([-17.5, 73.5], 1.25, true); tree([-38.5, 49], 1.1, true); tree([-40, 53], 0.9, true);

  // ---------------------------------------------------------------- assemble
  const root = new THREE.Group();
  root.name = 'IroquoisRidgeHighSchool';
  const flatMats = new Set(['grass', 'meadow', 'asphalt', 'road', 'concrete', 'paver', 'rubber', 'pink', 'track', 'field', 'field2', 'sand', 'yellow', 'paintWhite', 'water']);
  const smooth = new Set(['leaf1', 'leaf2', 'leaf3', 'leaf4', 'leaf5', 'pine', 'trunk']);
  const geom = (B, m) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.t, 2));
    if (!smooth.has(m)) { g.computeVertexNormals(); return g; }
    // soft shading for foliage: average face normals over vertices that share a position
    const p = B.p, acc = new Map(), key = i => `${Math.round(p[i] * 500)},${Math.round(p[i + 1] * 500)},${Math.round(p[i + 2] * 500)}`;
    for (let i = 0; i < p.length; i += 9) {
      const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (let k = 0; k < 9; k += 3) { const kk = key(i + k), a = acc.get(kk) || [0, 0, 0]; a[0] += n[0]; a[1] += n[1]; a[2] += n[2]; acc.set(kk, a); }
    }
    const nn = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; nn[i] = a[0] / l; nn[i + 1] = a[1] / l; nn[i + 2] = a[2] / l; }
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    return g;
  };
  let triangles = 0;
  const scene = new THREE.Group(); scene.name = 'static'; root.add(scene);
  for (const name of Object.keys(statics)) {
    const mesh = new THREE.Mesh(geom(statics[name], name), M[name]);
    mesh.name = name; mesh.castShadow = !flatMats.has(name); mesh.receiveShadow = true;
    scene.add(mesh); triangles += statics[name].p.length / 9;
  }
  const dummy = new THREE.Object3D(), instGroup = new THREE.Group(); instGroup.name = 'instances'; root.add(instGroup);
  for (const [name, list] of Object.entries(inst)) {
    if (!list.length) continue;
    for (const [m, B] of Object.entries(protos[name])) {
      const im = new THREE.InstancedMesh(geom(B, m), M[m], list.length);
      im.name = `${name}_${m}`;
      const col = new THREE.Color();
      list.forEach(([u, y, v, rot, s, c], i) => {
        dummy.position.set(u, y, -v); dummy.rotation.set(0, rot * Math.PI / 180, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        if (m === 'carPaint' && c !== null) im.setColorAt(i, col.setHex(c));
      });
      im.castShadow = !/Lo/.test(name); im.receiveShadow = true;
      instGroup.add(im); triangles += B.p.length / 9 * list.length;
    }
  }
  const counts = { trees: Object.entries(inst).filter(([n]) => n.startsWith('tree') || n.startsWith('pine')).reduce((s, [, l]) => s + l.length, 0), cars: Object.entries(inst).filter(([n]) => n.startsWith('car_')).reduce((s, [, l]) => s + l.length, 0), houses: Object.entries(inst).filter(([n]) => n.startsWith('house')).reduce((s, [, l]) => s + l.length, 0) };
  const ext = sections.flatMap(s => s.poly.map(S));
  const bounds = { u0: Math.min(...ext.map(p => p[0])), u1: Math.max(...ext.map(p => p[0])), v0: Math.min(...ext.map(p => p[1])), v1: Math.max(...ext.map(p => p[1])) };
  return { group: root, materials: M, triangles, counts, bounds, track: TC, rotunda: { u: S(RC)[0], v: S(RC)[1], r: RR * K, y: (CH - CT / 2) * K, h: CT * K } };
}
