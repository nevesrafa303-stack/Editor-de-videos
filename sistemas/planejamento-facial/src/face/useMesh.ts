import { useEffect, useMemo, useState } from 'react';
import type { Landmarks } from './mesh';

let cache: { start: number; end: number }[] | null = null;

/** Caminho SVG da malha (tesselação) — carregado sob demanda. */
export function useMeshPath(lm: Landmarks | null, on: boolean): string {
  const [conn, setConn] = useState(cache);
  useEffect(() => {
    if (!on || conn) return;
    import('@mediapipe/tasks-vision').then((m) => {
      cache = m.FaceLandmarker.FACE_LANDMARKS_TESSELATION;
      setConn(cache);
    });
  }, [on, conn]);
  return useMemo(() => {
    if (!on || !conn || !lm) return '';
    let d = '';
    for (const c of conn) {
      const a = lm.p(c.start);
      const b = lm.p(c.end);
      d += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    }
    return d;
  }, [on, conn, lm]);
}
