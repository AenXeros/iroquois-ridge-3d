// Builds index.html (self-contained viewer) and iroquois-ridge-high-school.glb from src/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildSchool } from './school-model.js';
import { OSM } from './osm-data.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const strip = f => fs.readFileSync(path.join(here, f), 'utf8').replace(/^export /m, '');

// 1. viewer: inline the data and model code into the template
const html = fs.readFileSync(path.join(here, 'viewer.template.html'), 'utf8')
  .replace('/*__OSM__*/', () => strip('osm-data.js'))
  .replace('/*__MODEL__*/', () => strip('school-model.js'));
fs.writeFileSync(path.join(root, 'index.html'), html);

// 2. glb (geometry and colours; the viewer's Download button adds textures). GLTFExporter needs a FileReader.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(b => { this.result = b; this.onloadend && this.onloadend({ target: this }); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(b => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(b).toString('base64'); this.onloadend && this.onloadend({ target: this }); }); }
};
const t0 = Date.now();
const { group, triangles, counts } = buildSchool(THREE, OSM);
console.log(`model built in ${Date.now() - t0} ms: ${Math.round(triangles).toLocaleString()} triangles drawn, ${JSON.stringify(counts)}`);
new GLTFExporter().parse(group, glb => {
  const out = path.join(root, 'iroquois-ridge-high-school.glb');
  fs.writeFileSync(out, Buffer.from(glb));
  console.log(`index.html and ${path.basename(out)} written (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
}, err => { console.error(err); process.exit(1); }, { binary: true });
