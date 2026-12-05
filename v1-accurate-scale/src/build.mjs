// Builds index.html (self-contained viewer) and iroquois-ridge-high-school.glb from src/school-model.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildSchool } from './school-model.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');

// 1. viewer: inline the model code into the template
const model = fs.readFileSync(path.join(here, 'school-model.js'), 'utf8').replace('export function buildSchool', 'function buildSchool');
const html = fs.readFileSync(path.join(here, 'viewer.template.html'), 'utf8').replace('/*__MODEL__*/', () => model);
fs.writeFileSync(path.join(root, 'index.html'), html);

// 2. glb: GLTFExporter needs a FileReader, which Node does not have
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(b => { this.result = b; this.onloadend && this.onloadend({ target: this }); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(b => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(b).toString('base64'); this.onloadend && this.onloadend({ target: this }); }); }
};
const { group, triangles } = buildSchool(THREE);
new GLTFExporter().parse(group, glb => {
  const out = path.join(root, 'iroquois-ridge-high-school.glb');
  fs.writeFileSync(out, Buffer.from(glb));
  console.log(`index.html written; ${path.basename(out)} written: ${(fs.statSync(out).size / 1e6).toFixed(2)} MB, ${triangles} triangles, ${group.children.length} meshes`);
}, err => { console.error(err); process.exit(1); }, { binary: true });
