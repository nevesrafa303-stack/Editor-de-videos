// Detecção da malha facial no próprio aparelho (MediaPipe, WASM). Modelo e runtime são
// servidos pelo próprio app (public/models, public/mediapipe): nenhuma foto sai do navegador.
import type { FaceLandmarker as FL } from '@mediapipe/tasks-vision';

let landmarker: Promise<FL> | null = null;

async function create(): Promise<FL> {
  const { FilesetResolver, FaceLandmarker } = await import('@mediapipe/tasks-vision');
  const base = new URL('./', document.baseURI).href;
  const fileset = await FilesetResolver.forVisionTasks(base + 'mediapipe');
  const opts = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: base + 'models/face_landmarker.task', delegate },
    runningMode: 'IMAGE' as const,
    numFaces: 1,
    minFaceDetectionConfidence: 0.3,
    minFacePresenceConfidence: 0.3,
  });
  try {
    return await FaceLandmarker.createFromOptions(fileset, opts('GPU'));
  } catch {
    return await FaceLandmarker.createFromOptions(fileset, opts('CPU'));
  }
}

export function getLandmarker(): Promise<FL> {
  if (!landmarker) {
    landmarker = create().catch((e) => {
      landmarker = null;
      throw e;
    });
  }
  return landmarker;
}

/** Retorna os 478 pontos (x, y, z) em pixels da imagem, ou null se não achar rosto. */
export async function detectFace(source: Blob | ImageBitmap): Promise<number[] | null> {
  const bmp = source instanceof Blob ? await createImageBitmap(source) : source;
  try {
    const fl = await getLandmarker();
    const res = fl.detect(bmp);
    const pts = res.faceLandmarks?.[0];
    if (!pts) return null;
    const out: number[] = new Array(pts.length * 3);
    pts.forEach((p, i) => {
      out[i * 3] = p.x * bmp.width;
      out[i * 3 + 1] = p.y * bmp.height;
      out[i * 3 + 2] = p.z * bmp.width;
    });
    return out;
  } finally {
    if (source instanceof Blob) bmp.close();
  }
}
