import { useEffect, useMemo, useRef, useState } from 'react';
import { put } from '../db';
import type { Photo, PoseId, Pt } from '../types';
import { Landmarks } from '../face/mesh';
import { POSE } from '../poses';
import { Empty } from '../ui/common';
import { fmtDate } from '../lib/format';
import type { SessionData } from '../views/SessionView';

export function useLandmarks(photo?: Photo | null): Landmarks | null {
  return useMemo(() => (photo?.landmarks ? new Landmarks(photo.landmarks) : null), [photo?.landmarks]);
}

/**
 * Pontos editáveis de uma foto: começam nos valores salvos (ou nos padrões) e são
 * gravados na foto quando o arraste termina.
 */
export function usePhotoPoints(photo: Photo | undefined, defaults: () => Record<string, Pt>) {
  const [pts, setPts] = useState<Record<string, Pt>>({});
  const ref = useRef(pts);
  ref.current = pts;
  useEffect(() => {
    if (!photo) return;
    setPts({ ...defaults(), ...(photo.points ?? {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo?.id]);
  const set = (k: string, p: Pt) => setPts((o) => ({ ...o, [k]: p }));
  const commit = async (keys?: string[]) => {
    if (!photo) return;
    const saved = { ...(photo.points ?? {}) };
    for (const k of keys ?? Object.keys(ref.current)) saved[k] = ref.current[k];
    photo.points = saved;
    await put('photos', { ...photo, points: saved }, true);
  };
  const reset = async (keys: string[]) => {
    if (!photo) return;
    const d = defaults();
    const saved = { ...(photo.points ?? {}) };
    for (const k of keys) delete saved[k];
    photo.points = saved;
    setPts((o) => {
      const n = { ...o };
      for (const k of keys) n[k] = d[k];
      return n;
    });
    await put('photos', { ...photo, points: saved }, true);
  };
  return { pts, set, commit, reset };
}

export function MissingPhoto({ poses, d, what }: { poses: PoseId[]; d: SessionData; what: string }) {
  return (
    <Empty title={`Falta a foto ${poses.map((p) => `"${POSE[p].label}"`).join(' ou ')}`}>
      <p>{what}</p>
      <a className="btn primary" href={`#/s/${d.session.id}/fotos`}>
        Ir para Fotos
      </a>
    </Empty>
  );
}

/** Foto da mesma pose na avaliação anterior do paciente (para comparar números). */
export function previousPhoto(d: SessionData, pose: PoseId): { photo: Photo; date: string } | null {
  const before = d.sessions
    .filter((s) => s.id !== d.session.id && (s.date < d.session.date || (s.date === d.session.date && s.createdAt < d.session.createdAt)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  for (const s of before) {
    const ph = d.allPhotos.filter((p) => p.sessionId === s.id && p.pose === pose).sort((a, b) => b.createdAt - a.createdAt)[0];
    if (ph) return { photo: ph, date: fmtDate(s.date) };
  }
  return null;
}

export function PhotoPicker({ photos, value, onChange, filter }: { photos: Photo[]; value?: string; onChange: (id: string) => void; filter?: (p: Photo) => boolean }) {
  const list = photos.filter(filter ?? (() => true));
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} className="photo-picker">
      {list.map((p) => (
        <option key={p.id} value={p.id}>
          {POSE[p.pose].label}
        </option>
      ))}
    </select>
  );
}
