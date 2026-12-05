// Iroquois Ridge High School (Oakville, Ontario) - procedural 3D model.
// Footprints traced from aerial imagery in a building-aligned frame:
//   u = metres along the long axis of the building (roughly east-north-east)
//   v = metres across it (roughly north-north-west)
// World space: x = u, y = up, z = -v. True north is 25.2 degrees clockwise from +v.
// Heights are estimates from shadow lengths, not surveyed values.

export function buildSchool(THREE) {
  const TAU = Math.PI * 2, UP = [0, 1, 0], DOWN = [0, -1, 0];
  let seed = 20261205;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();

  // ---------------------------------------------------------------- materials
  const M = {};
  const mat = (name, color, r = 0.9, m = 0) => { M[name] = new THREE.MeshStandardMaterial({ name, color, roughness: r, metalness: m, side: THREE.DoubleSide }); };
  mat('brick', 0x9b4b38); mat('stone', 0xd3ccbc); mat('cream', 0xe6e1d2); mat('coping', 0xdedad0);
  mat('roof', 0xb9b3a5); mat('roofWhite', 0xf4f4f0, 0.6); mat('glass', 0x35506b, 0.15, 0.35); mat('skyglass', 0x7fa9c6, 0.1, 0.4);
  mat('frame', 0x2b3037, 0.6); mat('door', 0x8a8f96, 0.7, 0.2); mat('vent', 0xe9e7e1, 0.7); mat('unit', 0xc9ccd0, 0.6, 0.2); mat('solar', 0x1b2c52, 0.25, 0.5);
  mat('fascia', 0xcfc6b4); mat('soffit', 0xe9e4d8); mat('metal', 0xb8bcc2, 0.4, 0.7);
  mat('flagRed', 0xd52b1e, 0.8); mat('white', 0xf5f5f2, 0.8);
  mat('grass', 0x6a9a47); mat('field', 0x5c9440); mat('field2', 0x538a3a); mat('earth', 0x5b4a3a);
  mat('asphalt', 0x55585d); mat('road', 0x4a4d52); mat('concrete', 0xc4c0b6); mat('paver', 0xc9b8a2);
  mat('rubber', 0x202125); mat('pink', 0xe58aa2, 0.8); mat('track', 0xb7543c); mat('yellow', 0xe9c53a, 0.7); mat('sand', 0xd8c7a3);
  mat('trunk', 0x6b5340); mat('leaf1', 0x4f8a3c); mat('leaf2', 0x6ea348); mat('leaf3', 0x86a851); mat('pine', 0x2f5f3a);
  mat('portable', 0xd0d6da); mat('portableRoof', 0x9fb1ba, 0.5, 0.3); mat('shed', 0x9a6a4a);
  mat('houseWall', 0xc9b79f); mat('houseWall2', 0xa9654f); mat('houseRoof', 0x5d5a5c); mat('houseRoof2', 0x6f5446);
  mat('bus', 0xf2b61b, 0.6); mat('carGlass', 0x1e252d, 0.2, 0.5); mat('tyre', 0x18191b);
  mat('carWhite', 0xeeeeee, 0.4, 0.3); mat('carBlack', 0x1c1d20, 0.4, 0.3); mat('carGrey', 0x6d7278, 0.4, 0.3);
  mat('carSilver', 0xb4b9bf, 0.4, 0.4); mat('carRed', 0xa32b25, 0.4, 0.3); mat('carBlue', 0x2b4f8c, 0.4, 0.3);
  mat('wood', 0x8b6b4a); mat('umbrella', 0x2c2f34);

  // ------------------------------------------------------------ mesh builders
  const buf = {};
  const P = (u, y, v) => [u, y, -v];
  function tri(m, a, b, c, hint) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-10) return; // skip degenerate triangles
    if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = c; c = t; }
    (buf[m] || (buf[m] = [])).push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }
  const quad = (m, a, b, c, d, hint) => { tri(m, a, b, c, hint); tri(m, a, c, d, hint); };
  function flat(m, pts, y, holes = []) {
    const V2 = p => new THREE.Vector2(p[0], p[1]);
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
      quad(m, P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y0 + h, b[1]), P(a[0], y0 + h, a[1]), [(a[0] + b[0]) / 2 - u, 0, -((a[1] + b[1]) / 2 - v)]);
    }
    quad(o.top || m, P(k[0][0], y0 + h, k[0][1]), P(k[1][0], y0 + h, k[1][1]), P(k[2][0], y0 + h, k[2][1]), P(k[3][0], y0 + h, k[3][1]), UP);
    if (o.bottom) quad(o.bottom === true ? m : o.bottom, P(k[0][0], y0, k[0][1]), P(k[1][0], y0, k[1][1]), P(k[2][0], y0, k[2][1]), P(k[3][0], y0, k[3][1]), DOWN);
  }
  function cyl(m, u, v, y0, r0, r1, h, seg = 12, o = {}) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, am = (a0 + a1) / 2;
      const p = (a, r, y) => P(u + r * Math.cos(a), y, v + r * Math.sin(a));
      quad(m, p(a0, r0, y0), p(a1, r0, y0), p(a1, r1, y0 + h), p(a0, r1, y0 + h), [Math.cos(am), 0.0001, -Math.sin(am)]);
      if (r1 > 0.001) tri(o.top || m, P(u, y0 + h, v), p(a0, r1, y0 + h), p(a1, r1, y0 + h), UP);
      if (o.bottom) tri(o.bottom === true ? m : o.bottom, P(u, y0, v), p(a0, r0, y0), p(a1, r0, y0), DOWN);
    }
  }
  const disc = (m, u, v, y, r, seg = 32) => { for (let i = 0; i < seg; i++) { const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU; tri(m, P(u, y, v), P(u + r * Math.cos(a0), y, v + r * Math.sin(a0)), P(u + r * Math.cos(a1), y, v + r * Math.sin(a1)), UP); } };
  function ribbon(m, A, B, y, closed = true) { // flat strip between two outlines with equal point counts
    const n = A.length, last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) { const j = (i + 1) % n; quad(m, P(A[i][0], y, A[i][1]), P(A[j][0], y, A[j][1]), P(B[j][0], y, B[j][1]), P(B[i][0], y, B[i][1]), UP); }
  }
  function strip(m, pts, width, y, off = 0) { // road-like strip along a polyline
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      L.push([pts[i][0] + nx * (off + width / 2), pts[i][1] + ny * (off + width / 2)]);
      R.push([pts[i][0] + nx * (off - width / 2), pts[i][1] + ny * (off - width / 2)]);
    }
    ribbon(m, L, R, y, false);
  }
  const icoSrc = new THREE.IcosahedronGeometry(1, 1).attributes.position.array;
  function blob(m, u, y, v, rx, ry) {
    for (let i = 0; i < icoSrc.length; i += 9) {
      const q = k => [u + icoSrc[i + k] * rx, y + icoSrc[i + k + 1] * ry, -v + icoSrc[i + k + 2] * rx];
      tri(m, q(0), q(3), q(6), [icoSrc[i] + icoSrc[i + 3] + icoSrc[i + 6], icoSrc[i + 1] + icoSrc[i + 4] + icoSrc[i + 7], icoSrc[i + 2] + icoSrc[i + 5] + icoSrc[i + 8]]);
    }
  }

  // ------------------------------------------------------------ the building
  // name, roof height (m), footprint polygon (u, v)
  const sections = [
    { name: 'W',   h: 5.0,  g: true, poly: [[-33.8, 59.6], [-21.6, 59.6], [-12.4, 68.9], [-12.4, 46.2], [-16.6, 46.2], [-16.6, 4.7], [-33.8, 4.7]] },
    { name: 'N1',  h: 5.2,  g: true, poly: [[-12.4, 76.7], [62.3, 76.7], [62.3, 39.3], [48.0, 39.3], [48.0, 46.2], [40.4, 46.2], [40.4, 60.0], [-12.4, 60.0]] },
    { name: 'N2',  h: 6.6,  poly: [[-12.4, 60.0], [40.4, 60.0], [40.4, 46.2], [-12.4, 46.2]] },
    { name: 'M',   h: 7.8,  g: true, poly: [[-16.6, 46.2], [48.0, 46.2], [48.0, 39.3], [62.3, 39.3], [62.3, 4.7], [-16.6, 4.7]] },
    { name: 'R4C', h: 11.6, clere: 'bays', poly: [[-16.6, 10.2], [-4.4, 10.2], [-4.4, 16.5], [40.8, 16.5], [40.8, 10.6], [52.9, 10.6], [52.9, 4.7], [-16.6, 4.7]] },
    { name: 'S',   h: 11.0, g: true, up: true, poly: [[-25.4, 4.7], [62.3, 4.7], [62.3, -23.7], [52.75, -23.7], [52.75, -25.6], [22.4, -25.6], [22.4, -17.9], [7.0, -17.9], [7.0, -25.9], [-15.9, -25.9], [-15.9, -24.4], [-25.4, -24.4]] },
    { name: 'G',   h: 14.4, clere: 'band', roof: 'roofWhite', poly: [[-11.9, 4.7], [48.6, 4.7], [48.6, -3.4], [-11.9, -3.4]] },
    { name: 'SB',  h: 7.6,  g: true, poly: [[-1.1, -25.9], [7.0, -25.9], [7.0, -17.9], [22.4, -17.9], [22.4, -25.6], [30.4, -25.6], [30.4, -36.1], [-1.1, -36.1]] },
  ];
  const doors = [
    { sec: 'S', p: [-25.4, -0.5], type: 'glass', w: 4.4 },   // main doors under the canopy
    { sec: 'W', p: [-29.6, 4.7], type: 'glass', w: 4.4 },
    { sec: 'SB', p: [14.6, -36.1], type: 'curtain', w: 13, h: 6.3 },
    { sec: 'S', p: [62.3, -10], type: 'glass', w: 3.6 },
    { sec: 'S', p: [40, -25.6], type: 'glass', w: 3.6 },
    { sec: 'M', p: [62.3, 22], type: 'glass', w: 3.6 },
    { sec: 'N1', p: [62.3, 58], type: 'glass', w: 3.0 },
    { sec: 'W', p: [-33.8, 30], type: 'glass', w: 3.6 },
    { sec: 'N1', p: [6, 76.7], type: 'rollup', w: 3.8 }, { sec: 'N1', p: [27, 76.7], type: 'rollup', w: 3.8 },
    { sec: 'N1', p: [44, 76.7], type: 'rollup', w: 3.8 }, { sec: 'N1', p: [55, 76.7], type: 'glass', w: 2.2 },
  ];
  const area2 = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  for (const s of sections) if (area2(s.poly) < 0) s.poly.reverse();
  function inPoly(u, v, p) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      if ((p[i][1] > v) !== (p[j][1] > v) && u < (p[j][0] - p[i][0]) * (v - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    }
    return c;
  }
  const neighbourH = (u, v, self) => { let h = 0; for (const s of sections) if (s !== self && s.h > h && inPoly(u, v, s.poly)) h = s.h; return h; };

  function wall(sec, A, B, n, base) {
    const H = sec.h, L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 0.05) return;
    const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], hint = [n[0], 0, -n[1]];
    const at = (t, off, y) => P(A[0] + d[0] * t + n[0] * off, y, A[1] + d[1] * t + n[1] * off);
    const band = (m, t0, t1, y0, y1, off = 0) => quad(m, at(t0, off, y0), at(t1, off, y0), at(t1, off, y1), at(t0, off, y1), hint);
    const ground = base < 0.01;
    if (ground) {
      const two = H > 6.2, brickTop = two ? 4.4 : H - 0.3;
      band('stone', 0, L, 0, 0.45, 0.05);
      band('brick', 0, L, 0.45, brickTop);
      if (two) { band('stone', 0, L, brickTop, brickTop + 0.35, 0.06); band('cream', 0, L, brickTop + 0.35, H - 0.3); }
    } else band('cream', 0, L, base, H - 0.3);
    band('coping', 0, L, H - 0.3, H, 0.08);
    quad('coping', at(0, 0.08, H), at(L, 0.08, H), at(L, -0.35, H), at(0, -0.35, H), UP);           // parapet cap
    quad('coping', at(0, -0.35, H - 0.45), at(L, -0.35, H - 0.45), at(L, -0.35, H), at(0, -0.35, H), [-n[0], 0, n[1]]); // inner face

    const win = (tc, w, sill, h) => {
      band('frame', tc - w / 2, tc + w / 2, sill, sill + h, 0.04);
      const pw = (w - 0.3) / 2;
      band('glass', tc - w / 2 + 0.1, tc - w / 2 + 0.1 + pw, sill + 0.1, sill + h - 0.1, 0.07);
      band('glass', tc + 0.05, tc + 0.05 + pw, sill + 0.1, sill + h - 0.1, 0.07);
      band('stone', tc - w / 2 - 0.1, tc + w / 2 + 0.1, sill - 0.16, sill, 0.09);
    };
    const reserved = [];
    if (ground) for (const dr of doors) {
      if (dr.sec !== sec.name) continue;
      const rx = dr.p[0] - A[0], ry = dr.p[1] - A[1], t = rx * d[0] + ry * d[1];
      if (Math.abs(rx * n[0] + ry * n[1]) > 0.4 || t < dr.w / 2 + 0.2 || t > L - dr.w / 2 - 0.2) continue;
      reserved.push([t - dr.w / 2 - 0.5, t + dr.w / 2 + 0.5]);
      if (dr.type === 'rollup') { band('frame', t - dr.w / 2 - 0.1, t + dr.w / 2 + 0.1, 0, 3.9, 0.04); band('door', t - dr.w / 2, t + dr.w / 2, 0, 3.8, 0.07); }
      else if (dr.type === 'glass') {
        band('frame', t - dr.w / 2, t + dr.w / 2, 0, 3.0, 0.04);
        const k = Math.max(2, Math.round(dr.w / 1.1)), pw = (dr.w - 0.1) / k;
        for (let i = 0; i < k; i++) { band('glass', t - dr.w / 2 + 0.1 + i * pw, t - dr.w / 2 + i * pw + pw, 0.15, 2.2, 0.07); band('glass', t - dr.w / 2 + 0.1 + i * pw, t - dr.w / 2 + i * pw + pw, 2.32, 2.9, 0.07); }
      } else { // curtain wall
        band('frame', t - dr.w / 2, t + dr.w / 2, 0, dr.h, 0.05);
        const cols = Math.round(dr.w / 1.45), cw = dr.w / cols, rows = [[0.15, 2.3], [2.45, 4.3], [4.45, dr.h - 0.15]];
        for (let i = 0; i < cols; i++) for (const r of rows) band('glass', t - dr.w / 2 + i * cw + 0.07, t - dr.w / 2 + (i + 1) * cw - 0.07, r[0], r[1], 0.09);
        // small entrance canopy
        quad('fascia', at(t - 4.5, 0.05, 3.1), at(t + 4.5, 0.05, 3.1), at(t + 4.5, 1.25, 3.1), at(t - 4.5, 1.25, 3.1), DOWN);
        quad('fascia', at(t - 4.5, 0.05, 3.4), at(t + 4.5, 0.05, 3.4), at(t + 4.5, 1.25, 3.4), at(t - 4.5, 1.25, 3.4), UP);
        quad('fascia', at(t - 4.5, 1.25, 3.1), at(t + 4.5, 1.25, 3.1), at(t + 4.5, 1.25, 3.4), at(t - 4.5, 1.25, 3.4), hint);
      }
    }
    const rows = [];
    const northService = sec.name === 'N1' && n[1] > 0.9;
    if (ground && sec.g && !northService) rows.push([0.95, 1.9]);
    if (ground && sec.up && H >= 9.5) rows.push([5.45, 1.8]);
    if (!ground && sec.clere === 'bays' && H - base >= 3) rows.push([base + 0.9, 1.7]);
    if (rows.length) {
      const bay = 3.6, count = Math.floor((L - 1.6) / bay), start = (L - count * bay) / 2;
      for (let i = 0; i < count; i++) {
        const tc = start + (i + 0.5) * bay;
        for (const r of rows) {
          if (r[0] < 3 && reserved.some(z => tc + 1.2 > z[0] && tc - 1.2 < z[1])) continue;
          win(tc, 2.3, r[0], r[1]);
        }
      }
    }
    if (!ground && sec.clere === 'band' && H - base >= 2.2 && L > 3) { // continuous clerestory glazing
      const y0 = base + 0.55, y1 = H - 0.75;
      band('frame', 0.4, L - 0.4, y0, y1, 0.04);
      const k = Math.max(1, Math.round((L - 0.9) / 1.6)), pw = (L - 0.9) / k;
      for (let i = 0; i < k; i++) band('glass', 0.45 + i * pw + 0.06, 0.45 + (i + 1) * pw - 0.06, y0 + 0.1, y1 - 0.1, 0.07);
    }
  }

  for (const s of sections) {
    const poly = s.poly, n = poly.length;
    flat(s.roof || 'roof', poly, s.h - 0.45);
    for (let i = 0; i < n; i++) {
      const A = poly[i], B = poly[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (L < 0.01) continue;
      const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], nrm = [d[1], -d[0]];
      const steps = Math.max(1, Math.round(L / 0.2));
      const pt = k => [A[0] + d[0] * (k / steps) * L, A[1] + d[1] * (k / steps) * L];
      const baseAt = k => { const t = (k + 0.5) / steps * L, h = neighbourH(A[0] + d[0] * t + nrm[0] * 0.15, A[1] + d[1] * t + nrm[1] * 0.15, s); return h >= s.h - 0.05 ? -1 : h; };
      let runStart = 0, runBase = baseAt(0);
      for (let k = 1; k <= steps; k++) {
        const b = k < steps ? baseAt(k) : null;
        if (b !== runBase) { if (runBase >= 0) wall(s, pt(runStart), pt(k), nrm, runBase); runStart = k; runBase = b; }
      }
      // parapet corner cap
      const Z = poly[(i + n - 1) % n], Lp = Math.hypot(A[0] - Z[0], A[1] - Z[1]), dp = [(A[0] - Z[0]) / Lp, (A[1] - Z[1]) / Lp], np = [dp[1], -dp[0]];
      if (neighbourH(A[0] + (nrm[0] + np[0]) * 0.15, A[1] + (nrm[1] + np[1]) * 0.15, s) < s.h - 0.05) {
        const c = (a, b) => P(A[0] + nrm[0] * a + np[0] * b, s.h, A[1] + nrm[1] * a + np[1] * b);
        quad('coping', c(0.08, 0.08), c(0.08, -0.35), c(-0.35, -0.35), c(-0.35, 0.08), UP);
      }
    }
    // roof vents
    const us = poly.map(p => p[0]), vs = poly.map(p => p[1]);
    const count = Math.round(Math.abs(area2(poly)) / 2 / 260);
    for (let k = 0, tries = 0; k < count && tries < 400; tries++) {
      const u = rr(Math.min(...us), Math.max(...us)), v = rr(Math.min(...vs), Math.max(...vs));
      if (![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(o => inPoly(u + o[0], v + o[1], poly)) || neighbourH(u, v, s) > s.h) continue;
      if (s.name === 'G' && u < 6) continue;
      cyl('vent', u, v, s.h - 0.45, 0.3, 0.3, 0.45, 8); k++;
    }
  }

  // roof equipment
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) box('solar', -10.2 + i * 1.6, -1.45 + j * 2.2, 13.95, 1.45, 2.05, 0.18, 0, { top: 'solar' });
  box('unit', 41.5, 37.6, 7.35, 4.6, 3.2, 1.7); box('unit', 41.5, 29, 7.35, 0.9, 16, 0.5);
  box('white', 14.5, 13.3, 11.15, 5.2, 2.8, 0.6, 0, { top: 'skyglass' });
  box('frame', -29.5, 41.3, 4.55, 1.5, 1.2, 1.0); box('shed', -19.8, 47.9, 4.55, 2.6, 2.2, 1.4); box('unit', 54.5, 35, 7.35, 1.2, 1.2, 1.0);
  // sloped skylight over the south block
  {
    const u0 = 7.4, u1 = 22.1, vT = -17.95, vB = -21.0, yT = 10.2, yB = 7.75;
    quad('skyglass', P(u0, yT, vT), P(u1, yT, vT), P(u1, yB, vB), P(u0, yB, vB), UP);
    for (let i = 0; i <= 12; i++) { const u = u0 + (u1 - u0) * i / 12; quad('frame', P(u - 0.06, yT + 0.03, vT), P(u + 0.06, yT + 0.03, vT), P(u + 0.06, yB + 0.03, vB), P(u - 0.06, yB + 0.03, vB), UP); }
    for (const u of [u0, u1]) tri('cream', P(u, 7.15, vT), P(u, yT, vT), P(u, 7.15, vB));
    quad('frame', P(u0, 7.15, vB), P(u1, 7.15, vB), P(u1, yB, vB), P(u0, yB, vB), [0, 0, 1]);
  }
  box('frame', 17.5, 78.6, 0, 7, 3.6, 3.3, 0, { top: 'roof' }); // loading dock shelter

  // ------------------------------------------------ entrance canopy + rotunda
  const CH = 3.6, CT = 0.75, RC = [-28.8, -31.4];
  box('fascia', -30.05, -0.2, CH - CT, 9.3, 9.8, CT, 0, { top: 'roof', bottom: 'soffit' });
  box('fascia', -31.55, -18.25, CH - CT, 6.3, 26.3, CT, 0, { top: 'roof', bottom: 'soffit' });
  cyl('fascia', RC[0], RC[1], CH - CT, 5.9, 5.9, CT, 48, { top: 'roof', bottom: 'soffit' });
  cyl('stone', RC[0], RC[1], CH - 0.12, 6.0, 6.0, 0.14, 48); cyl('stone', RC[0], RC[1], CH - CT - 0.02, 6.0, 6.0, 0.14, 48);
  const pier = (u, v) => { box('stone', u, v, 0, 1.1, 1.1, 0.6); box('brick', u, v, 0.6, 0.9, 0.9, CH - CT - 0.85); box('stone', u, v, CH - CT - 0.25, 1.05, 1.05, 0.25); };
  for (const v of [2.2, -4.3, -10.8, -17.3, -23.8]) pier(-33.95, v);
  for (const v of [-10.8, -17.3, -23.8]) pier(-29.15, v);
  for (const a of [185, 232, 279, 326, 13, 60]) pier(RC[0] + 5.0 * Math.cos(a * Math.PI / 180), RC[1] + 5.0 * Math.sin(a * Math.PI / 180));
  cyl('metal', RC[0], RC[1], 0, 0.1, 0.06, 13, 8);
  {
    const y0 = 11.4, y1 = 12.8, v = RC[1], u = RC[0] + 0.1;
    quad('flagRed', P(u, y0, v), P(u + 0.7, y0, v), P(u + 0.7, y1, v), P(u, y1, v));
    quad('white', P(u + 0.7, y0, v), P(u + 2.1, y0, v), P(u + 2.1, y1, v), P(u + 0.7, y1, v));
    quad('flagRed', P(u + 2.1, y0, v), P(u + 2.8, y0, v), P(u + 2.8, y1, v), P(u + 2.1, y1, v));
    for (const dv of [0.02, -0.02]) quad('flagRed', P(u + 1.4, y0 + 0.2, v + dv), P(u + 1.85, y0 + 0.7, v + dv), P(u + 1.4, y1 - 0.2, v + dv), P(u + 0.95, y0 + 0.7, v + dv));
  }

  // ------------------------------------------------------------------- site
  const G = { u0: -125, u1: 185, v0: -135, v1: 175 };
  box('earth', (G.u0 + G.u1) / 2, (G.v0 + G.v1) / 2, -2.5, G.u1 - G.u0, G.v1 - G.v0, 2.5, 0, { top: 'grass', bottom: true });
  const Y = { asphalt: 0.03, concrete: 0.06, paver: 0.07, rubber: 0.08, line: 0.1, paint: 0.12 };
  // parking and driveways
  flat('asphalt', [[-106, 28], [-100, 40], [-52, 63], [-36.6, 63], [-36.6, 6], [-37.6, 4.7], [-37.6, -38.6], [-46, -43], [-46, -70], [-82, -70], [-92, -58], [-106, -20]], Y.asphalt);
  flat('asphalt', [[-58, 57], [-34.5, 60.5], [-22, 60.5], [-13.2, 69.5], [-13.2, 77.5], [64, 77.5], [64, 119], [-8, 119], [-40, 101], [-58, 74]], Y.asphalt);
  flat('asphalt', [[-37, -50], [22, -50], [22, -65], [-35, -89], [-37, -89]], Y.asphalt);
  flat('asphalt', [[-46, -43], [50, -43], [58, -45.5], [65, -52], [67, -61], [60, -64.5], [56, -56], [48, -50], [-46, -50]], Y.asphalt);
  flat('asphalt', [[-46, -50], [-37.5, -50], [-37.5, -101], [-46, -104.5]], Y.asphalt);
  // streets
  const glen = [[-114.4, -135], [-60, -114], [58, -68.4], [99, -50], [135, -41], [185, -37]];
  const glenV = u => { for (let i = 0; i < glen.length - 1; i++) if (u <= glen[i + 1][0]) return glen[i][1] + (glen[i + 1][1] - glen[i][1]) * (u - glen[i][0]) / (glen[i + 1][0] - glen[i][0]); return glen[glen.length - 1][1]; };
  const gros = [[64, -70], [80, -105], [94, -135]];
  strip('road', glen, 13, 0.04); strip('yellow', glen, 0.22, Y.line);
  strip('concrete', glen, 1.7, Y.concrete, 9); strip('concrete', glen, 1.7, Y.concrete, -9);
  strip('road', gros, 10, 0.045); strip('yellow', gros, 0.22, Y.line); strip('concrete', gros, 1.6, Y.concrete, 7.2); strip('concrete', gros, 1.6, Y.concrete, -7.2);
  // paving around the building
  flat('paver', [[-37.5, 4.7], [-25, 4.7], [-25, -24.5], [-21.5, -27], [-21.5, -38.5], [-37.5, -38.5]], Y.paver);
  flat('paver', [[-50, 10], [-36.6, 10], [-36.6, 44], [-50, 44]], Y.paver);
  flat('concrete', [[62.3, 80], [70, 80], [70, 6], [77, -18], [73, -47], [58, -47], [62.3, -26]], Y.concrete);
  strip('concrete', [[72, -42], [66.5, -58]], 3.2, Y.concrete);
  strip('concrete', [[-21.5, -34], [-9, -40], [-6.5, -43]], 2.4, Y.concrete);
  // south plaza
  flat('rubber', [[-6.5, -25.9], [53, -25.6], [53, -34.9], [43.7, -41.5], [43.7, -43], [-3, -43], [-6.5, -38]], Y.rubber);
  rect('pink', 3.7, 19, -41.8, -40.9, Y.paint); rect('pink', 3.7, 19, -38.2, -37.3, Y.paint); rect('pink', 3.7, 4.6, -40.9, -38.2, Y.paint); rect('pink', 18.1, 19, -40.9, -38.2, Y.paint);
  {
    const el = (rx, ry) => Array.from({ length: 40 }, (_, i) => [39.6 + rx * Math.cos(i / 40 * TAU), -36.2 + ry * Math.sin(i / 40 * TAU)]);
    ribbon('pink', el(5.9, 5.3), el(4.8, 4.2), Y.paint);
    box('white', 39.6, -36.2, 0.08, 5.2, 1.7, 0.45, 35); box('white', 39.6, -36.2, 0.08, 5.2, 1.7, 0.45, 125);
    box('white', 8, -39.5, 0.08, 2.2, 1.2, 0.5); box('white', 15.5, -39.6, 0.08, 1.6, 1.4, 0.5);
    for (const p of [[23.6, -41], [32.2, -41], [23.6, -38.4], [32.2, -38.4]]) cyl('metal', p[0], p[1], 0, 0.09, 0.09, 2.8, 6);
    box('unit', 27.9, -39.7, 2.8, 9.7, 3.6, 0.18, 0, { bottom: true });
    box('white', 49.3, -29.9, 0, 3, 3, 2.6, 0, { top: 'roof' });
  }
  // west patio: tables with umbrellas
  for (const p of [[-41.5, 39.5], [-39, 33], [-39, 27], [-39, 21], [-41.3, 15.5]]) { cyl('wood', p[0], p[1], 0, 0.95, 0.95, 0.75, 8); cyl('metal', p[0], p[1], 0.75, 0.04, 0.04, 1.5, 5); cyl('umbrella', p[0], p[1], 2.1, 1.6, 0, 0.6, 8); }
  // drop-off island
  disc('grass', -68, 36, 0.14, 8.6); cyl('concrete', -68, 36, 0, 8.8, 8.8, 0.13, 32);
  // planters on the east walk
  for (const v of [12, 25, 38, 51, 64, 75]) box('concrete', 66.3, v, 0, 2.2, 5, 0.5, 0, { top: 'grass' });

  // running track and field
  const TC = [118.6, 69.1], LS = 82.8;
  const stadium = (R, n = 28) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pts.push([TC[0] + R * Math.cos(a), TC[1] + LS / 2 + R * Math.sin(a)]); }
    for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; pts.push([TC[0] + R * Math.cos(a), TC[1] - LS / 2 + R * Math.sin(a)]); }
    return pts;
  };
  ribbon('track', stadium(45), stadium(37.5), 0.05);
  for (let k = 0; k <= 6; k++) ribbon('white', stadium(37.5 + k * 1.25 + 0.05), stadium(37.5 + k * 1.25 - 0.05), 0.08);
  flat('field', stadium(37.4), 0.04);
  for (let i = 0; i < 22; i += 2) rect('field2', TC[0] - 29.7, TC[0] + 29.7, TC[1] - 50.3 + i * 4.572, TC[1] - 50.3 + (i + 1) * 4.572, 0.06);
  for (let i = 0; i <= 11; i++) rect('white', TC[0] - 29.7, TC[0] + 29.7, TC[1] - 50.3 + i * 9.144 - 0.07, TC[1] - 50.3 + i * 9.144 + 0.07, 0.085);
  for (const s of [-1, 1]) rect('white', TC[0] + s * 29.7 - 0.07, TC[0] + s * 29.7 + 0.07, TC[1] - 50.3, TC[1] + 50.3, 0.085);
  for (const s of [-1, 1]) {
    const v = TC[1] + s * 50.3;
    cyl('yellow', TC[0], v, 0, 0.13, 0.13, 3, 8); box('yellow', TC[0], v, 3, 5.7, 0.2, 0.2);
    cyl('yellow', TC[0] - 2.8, v, 3, 0.09, 0.09, 6, 6); cyl('yellow', TC[0] + 2.8, v, 3, 0.09, 0.09, 6, 6);
  }
  // baseball infield
  disc('sand', -97, 140, 0.05, 26, 40);

  // portables behind the school
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { box('portable', 33.3 + i * 10.7, 102.8 + j * 8.6, 0.3, 10, 7.4, 3, 0, { top: 'portableRoof' }); box('frame', 33.3 + i * 10.7 - 3, 102.8 + j * 8.6 - 3.72, 0.3, 1, 0.06, 2.1); }
  box('shed', 20, 112.5, 0, 4.6, 6, 2.8, 0, { top: 'houseRoof2' });
  box('portable', -28.5, 90.5, 0.3, 12, 7, 3, 25, { top: 'portableRoof' }); box('portable', -18.6, 95.2, 0.3, 12, 7, 3, 25, { top: 'portableRoof' });

  // houses across the streets
  function house(u, v, rot, w, d, wm, rm) {
    const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180), h = 5.4, rh = 2.8;
    const Lc = (du, dv, y) => P(u + du * c - dv * s, y, v + du * s + dv * c);
    box(wm, u, v, 0, w, d, h, rot);
    const o = 0.5;
    quad(rm, Lc(-w / 2 - o, -d / 2 - o, h - 0.1), Lc(w / 2 + o, -d / 2 - o, h - 0.1), Lc(w / 2 + o, 0, h + rh), Lc(-w / 2 - o, 0, h + rh), UP);
    quad(rm, Lc(-w / 2 - o, d / 2 + o, h - 0.1), Lc(w / 2 + o, d / 2 + o, h - 0.1), Lc(w / 2 + o, 0, h + rh), Lc(-w / 2 - o, 0, h + rh), UP);
    for (const sx of [-1, 1]) tri(wm, Lc(sx * w / 2, -d / 2, h), Lc(sx * w / 2, d / 2, h), Lc(sx * w / 2, 0, h + rh - 0.2));
  }
  [-84, -62, -40, -18, 4, 26].forEach((u, i) => house(u, glenV(u) - 26, 21, rr(11, 13.5), rr(9, 11), i % 2 ? 'houseWall' : 'houseWall2', i % 3 ? 'houseRoof' : 'houseRoof2'));
  [[112, -76], [134, -70], [156, -66], [176, -63]].forEach((p, i) => house(p[0], p[1], 10, rr(11, 13), rr(9, 11), i % 2 ? 'houseWall2' : 'houseWall', i % 2 ? 'houseRoof2' : 'houseRoof'));
  [[104, -112], [122, -122], [146, -108], [168, -100], [60, -112], [40, -122]].forEach((p, i) => house(p[0], p[1], rr(0, 30), rr(11, 13), rr(9, 11), i % 2 ? 'houseWall' : 'houseWall2', i % 2 ? 'houseRoof' : 'houseRoof2'));

  // trees
  const leaves = ['leaf1', 'leaf2', 'leaf3'];
  function tree(u, v, s = 1) {
    const th = rr(2.2, 3.2) * s, r = rr(2.3, 3.4) * s;
    cyl('trunk', u, v, 0, 0.22 * s, 0.16 * s, th + r * 0.4, 6);
    blob(leaves[Math.floor(rnd() * 3)], u, th + r * 0.85, v, r, r * rr(0.8, 1.05));
  }
  function pine(u, v, s = 1) {
    cyl('trunk', u, v, 0, 0.25 * s, 0.2 * s, 1.6 * s, 6);
    cyl('pine', u, v, 1.4 * s, 2.6 * s, 0, 4.2 * s, 8); cyl('pine', u, v, 3.6 * s, 2.0 * s, 0, 3.6 * s, 8); cyl('pine', u, v, 5.6 * s, 1.3 * s, 0, 3 * s, 8);
  }
  for (const u of [-106, -92, -78, -64, -26, -12, 2, 16, 30, 44]) tree(u, glenV(u) + 11.5);
  for (const u of [-100, -72, -50, -28, -6, 16, 38, 110, 140, 168]) tree(u, glenV(u) - 12.5);
  [[30, -55], [42, -58], [36, -62], [-17, -30], [-12, -35], [-19, -36.5], [-66, 38], [-71, 33], [-64, 31]].forEach(p => tree(p[0], p[1], 0.9));
  for (const v of [12, 25, 38, 51, 64, 75]) tree(66.3, v, 0.6);
  for (const v of [37.5, 31, 24.5, 18, 12]) tree(-46.8, v, 0.7);
  pine(-17.5, 73.5, 1.2); pine(-38.5, 49, 1.1); pine(-40, 53, 0.9);
  const scatter = (n, u0, u1, v0, v1, ok = () => true) => { for (let i = 0, t = 0; i < n && t < n * 20; t++) { const u = rr(u0, u1), v = rr(v0, v1); if (!ok(u, v)) continue; (rnd() < 0.2 ? pine : tree)(u, v, rr(0.8, 1.25)); i++; } };
  scatter(42, -6, 72, 123, 172);
  scatter(22, 166, 183, -12, 172);
  scatter(18, 76, 160, 158, 173);
  scatter(16, -123, -108, -128, 22);
  scatter(10, -122, -60, 60, 110, (u, v) => u < -62 - (v - 60) * 0.1);
  scatter(8, 70, 110, -45, -22, (u, v) => v < glenV(u) + 30 && v > glenV(u) + 12 && u > 76);

  // cars
  const carCols = ['carWhite', 'carBlack', 'carGrey', 'carSilver', 'carRed', 'carBlue', 'carWhite', 'carBlack', 'carGrey'];
  function car(u, v, rot) {
    const m = carCols[Math.floor(rnd() * carCols.length)], suv = rnd() < 0.4;
    box('tyre', u, v, 0.03, 4.0, 1.85, 0.35, rot);
    box(m, u, v, 0.3, 4.4, 1.8, suv ? 0.75 : 0.6, rot);
    const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180), o = suv ? -0.3 : -0.2;
    box('carGlass', u + o * c, v + o * s, suv ? 1.05 : 0.9, suv ? 2.9 : 2.3, 1.6, suv ? 0.6 : 0.5, rot, { top: m });
  }
  function carRow(a, b, occ = 0.72) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 2.75), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ang = Math.atan2(d[1], d[0]) * 180 / Math.PI + 90;
    for (let i = 0; i <= n; i++) {
      const lu = a[0] + d[0] * i * 2.75, lv = a[1] + d[1] * i * 2.75;
      quad('white', P(lu - d[0] * 0.06 - d[1] * 2.6, Y.line, lv - d[1] * 0.06 + d[0] * 2.6), P(lu + d[0] * 0.06 - d[1] * 2.6, Y.line, lv + d[1] * 0.06 + d[0] * 2.6), P(lu + d[0] * 0.06 + d[1] * 2.6, Y.line, lv + d[1] * 0.06 - d[0] * 2.6), P(lu - d[0] * 0.06 + d[1] * 2.6, Y.line, lv - d[1] * 0.06 - d[0] * 2.6), UP);
      if (i < n && rnd() < occ) car(lu + d[0] * 1.375, lv + d[1] * 1.375, ang + (rnd() < 0.5 ? 0 : 180));
    }
  }
  [[[-88, 11.5], [-62, 11.5]], [[-88, 6.1], [-62, 6.1]], [[-84, -6], [-50, -6]], [[-84, -11.4], [-50, -11.4]], [[-78, -25], [-50, -25]], [[-78, -30.4], [-50, -30.4]],
   [[-72, -44.6], [-50, -44.6]], [[-72, -50], [-50, -50]], [[-74, -64], [-50, -64]], [[-101.5, 18], [-101.5, -20]], [[-95, 39], [-58, 56.6]],
   [[-31, -53], [-31, -86]], [[-18.2, -54], [-18.2, -76]], [[-12.8, -54], [-12.8, -76]], [[-0.2, -54], [-0.2, -70]], [[5.2, -54], [5.2, -68]], [[18.6, -53], [18.6, -64]],
   [[-6, 109], [18, 109]], [[-30, 80], [-16, 80]]].forEach(r => carRow(r[0], r[1]));
  car(-52, -80, 20); car(40, -46.5, 0); car(-41.5, 20, 90);
  // school bus in the drop-off lane
  box('tyre', -40.2, -8, 0.03, 2.5, 9.2, 0.6); box('bus', -40.2, -8, 0.5, 2.5, 11, 2.5); box('carGlass', -40.2, -8.3, 1.75, 2.56, 9.6, 0.8); box('bus', -40.2, -8, 2.55, 2.5, 11, 0.5);
  // light poles
  for (const p of [[-69, -8.7], [-64, -27.7], [-75, 8.8], [-60, -47.3], [-24, -65], [-6, -62], [12, -60], [-20, 100], [50, 92]]) { cyl('metal', p[0], p[1], 0, 0.12, 0.08, 9, 6); box('frame', p[0], p[1], 8.9, 1.6, 0.35, 0.15); }

  // ---------------------------------------------------------------- assemble
  const root = new THREE.Group();
  root.name = 'IroquoisRidgeHighSchool';
  const noShadow = new Set(['grass', 'asphalt', 'road', 'concrete', 'paver', 'rubber', 'pink', 'track', 'field', 'field2', 'sand', 'yellow']);
  let triangles = 0;
  for (const name of Object.keys(buf)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(buf[name], 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, M[name]);
    mesh.name = name; mesh.castShadow = !noShadow.has(name); mesh.receiveShadow = true;
    root.add(mesh); triangles += buf[name].length / 9;
  }
  return { group: root, materials: M, triangles, rotunda: { u: RC[0], v: RC[1], r: 5.9, y: CH - CT / 2, h: CT } };
}
