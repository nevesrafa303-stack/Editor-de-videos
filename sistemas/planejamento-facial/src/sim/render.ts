import type { Photo, Sim } from '../types';
import { blobToImg, makeCanvas } from '../lib/image';
import { renderWarp } from './liquify';
import { teethMask, whiten } from './whiten';
import { LIPS_INNER, Landmarks } from '../face/mesh';

/** Desenha uma simulação salva num canvas do tamanho da foto. */
export async function renderSimCanvas(photo: Photo, sim: Sim): Promise<HTMLCanvasElement> {
  const img = await blobToImg(photo.blob);
  let src = img;
  if (sim.whiten > 0 && photo.landmarks) {
    const m = teethMask(img, new Landmarks(photo.landmarks).poly(LIPS_INNER));
    src = { data: whiten(img, m, sim.whiten), width: img.width, height: img.height };
  }
  const out = new ImageData(img.width, img.height);
  renderWarp(src, { gw: sim.gw, gh: sim.gh, step: sim.step, d: sim.field }, out.data);
  const c = makeCanvas(img.width, img.height);
  c.getContext('2d')!.putImageData(out, 0, 0);
  return c;
}
