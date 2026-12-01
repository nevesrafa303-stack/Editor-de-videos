// Copia o runtime WASM do MediaPipe e baixa o modelo de malha facial para public/,
// para o app funcionar 100% offline (nada é buscado em CDN durante o uso).
import { existsSync, mkdirSync, copyFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const wasmSrc = join(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const wasmDst = join(root, 'public/mediapipe');
const modelDst = join(root, 'public/models/face_landmarker.task');
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

mkdirSync(wasmDst, { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  copyFileSync(join(wasmSrc, f), join(wasmDst, f));
}

if (!existsSync(modelDst) || statSync(modelDst).size < 1_000_000) {
  mkdirSync(dirname(modelDst), { recursive: true });
  console.log('Baixando modelo face_landmarker.task…');
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`Falha ao baixar o modelo: HTTP ${res.status}`);
  writeFileSync(modelDst, Buffer.from(await res.arrayBuffer()));
}
console.log('Assets do MediaPipe prontos.');
