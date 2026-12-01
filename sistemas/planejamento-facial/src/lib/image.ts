import { useEffect, useState } from 'react';
import type { Img } from '../analysis/skin';

const MAX_SIDE = 2048;

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function canvasToBlob(c: HTMLCanvasElement, type = 'image/jpeg', q = 0.92): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao gerar imagem'))), type, q));
}

/** Lê a foto (respeitando a orientação EXIF), reduz para no máx. 2048 px e gera a miniatura. */
export async function importPhoto(file: Blob): Promise<{ blob: Blob; thumb: Blob; w: number; h: number }> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const s = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * s);
  const h = Math.round(bmp.height * s);
  const c = canvas(w, h);
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, w, h);
  const ts = 360 / Math.max(w, h);
  const t = canvas(Math.round(w * ts), Math.round(h * ts));
  const tg = t.getContext('2d')!;
  tg.imageSmoothingQuality = 'high';
  tg.drawImage(c, 0, 0, t.width, t.height);
  bmp.close();
  return { blob: await canvasToBlob(c), thumb: await canvasToBlob(t, 'image/jpeg', 0.85), w, h };
}

export async function blobToImg(blob: Blob): Promise<Img> {
  const bmp = await createImageBitmap(blob);
  const c = canvas(bmp.width, bmp.height);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  bmp.close();
  const d = g.getImageData(0, 0, c.width, c.height);
  return { data: d.data, width: d.width, height: d.height };
}

export function useObjectURL(blob?: Blob | null): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) {
      setUrl(undefined);
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function useImg(blob?: Blob | null): Img | undefined {
  const [img, setImg] = useState<Img>();
  useEffect(() => {
    let alive = true;
    setImg(undefined);
    if (blob) blobToImg(blob).then((i) => alive && setImg(i));
    return () => {
      alive = false;
    };
  }, [blob]);
  return img;
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function imgToCanvas(img: Img | { data: Uint8ClampedArray; width: number; height: number }): HTMLCanvasElement {
  const c = canvas(img.width, img.height);
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  return c;
}

export { canvas as makeCanvas };
