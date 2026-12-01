import { useMemo, useState } from 'react';
import { put } from '../db';
import type { Photo, PoseId, Pt } from '../types';
import { useSession } from '../views/SessionView';
import { Handle, Line, Stage, Tag } from '../ui/Stage';
import { MeasureList, Seg } from '../ui/common';
import { MissingPhoto, previousPhoto, useLandmarks, usePhotoPoints } from './shared';
import { FRONTAL_HANDLES, frontalAnalysis, frontalKeypoints, photoScale } from '../analysis/facial';
import { PROFILE_POINTS, defaultProfilePoints, profileAnalysis } from '../analysis/profile';
import { Landmarks } from '../face/mesh';
import { useMeshPath } from '../face/useMesh';
import { useObjectURL } from '../lib/image';
import { dist, mid, sub, add, mul, len } from '../analysis/geometry';
import { nf, parseNum } from '../lib/format';

export function MedidasTab() {
  const d = useSession();
  const [view, setView] = useState<'frontal' | 'perfil-d' | 'perfil-e'>('frontal');
  return (
    <div className="tab-pad">
      <div className="tab-bar">
        <Seg
          value={view}
          onChange={setView}
          options={[
            { v: 'frontal', label: 'Frontal' },
            { v: 'perfil-d', label: 'Perfil direito' },
            { v: 'perfil-e', label: 'Perfil esquerdo' },
          ]}
        />
      </div>
      {view === 'frontal' ? (
        d.photo('frontal') ? (
          <Frontal key={d.photo('frontal')!.id} photo={d.photo('frontal')!} />
        ) : (
          <MissingPhoto d={d} poses={['frontal']} what="A análise frontal (terços, quintos, simetria, lábios, nariz) usa a foto frontal neutra." />
        )
      ) : d.photo(view) ? (
        <Profile key={d.photo(view)!.id} photo={d.photo(view)!} pose={view} />
      ) : (
        <MissingPhoto d={d} poses={[view]} what="A análise de perfil (ângulos nasofrontal, nasolabial, linha E, mento) usa a foto de perfil." />
      )}
    </div>
  );
}

function Frontal({ photo }: { photo: Photo }) {
  const d = useSession();
  const url = useObjectURL(photo.blob);
  const lm = useLandmarks(photo);
  const [show, setShow] = useState({ tercos: true, quintos: false, simetria: true, malha: false });
  const [sel, setSel] = useState<string | null>(null);
  const handles = usePhotoPoints(photo, () => {
    if (!lm) return {};
    const kp = frontalKeypoints(lm);
    return Object.fromEntries(FRONTAL_HANDLES.map((h) => [h.key, kp[h.key as keyof typeof kp]])) as Record<string, Pt>;
  });
  const mesh = useMeshPath(lm, show.malha);

  const res = useMemo(() => {
    if (!lm || !Object.keys(handles.pts).length) return null;
    const kp = frontalKeypoints(lm, handles.pts);
    const apart = dist(lm.p(13), lm.p(14)) > 0.25 * dist(lm.p(0), lm.p(13));
    return frontalAnalysis(kp, photoScale(lm, photo.calib), apart);
  }, [lm, handles.pts, photo.calib]);

  const prev = useMemo(() => {
    const p = previousPhoto(d, 'frontal');
    if (!p?.photo.landmarks) return null;
    const plm = new Landmarks(p.photo.landmarks);
    const r = frontalAnalysis(frontalKeypoints(plm, p.photo.points ?? {}), photoScale(plm, p.photo.calib));
    return { date: p.date, map: new Map(r.measures.filter((m) => m.num !== undefined).map((m) => [m.id, m.num!])) };
  }, [d]);

  if (!lm)
    return (
      <div className="alert">
        Não encontrei o rosto nesta foto. Refaça a foto frontal com o rosto inteiro, bem iluminado e de frente.
      </div>
    );

  const triUntouched = !photo.points?.tri;
  return (
    <div className="split">
      <Stage w={photo.w} h={photo.h} src={url} label="Foto frontal com medidas">
        {(k) => {
          if (!res) return null;
          const F = res.frame;
          const [x0, x1] = [res.fifths[0] - 40, res.fifths[5] + 40];
          const H = (y: number, color: string, label?: string) => (
            <g key={`${y}-${label}`}>
              <Line a={F.from({ x: x0, y })} b={F.from({ x: x1, y })} k={k} color={color} dash />
              {label && <Tag p={F.from({ x: x1 + 6 * k, y: y + 4 * k })} k={k} text={label} color={color} />}
            </g>
          );
          const t = res.thirds;
          const pc = (a: number, b: number) => `${Math.round(((b - a) / (t[3] - t[0])) * 100)}%`;
          return (
            <>
              {show.malha && <path d={mesh} stroke="var(--accent)" strokeOpacity={0.35} strokeWidth={0.6 * k} fill="none" pointerEvents="none" />}
              {show.tercos && (
                <>
                  {H(t[0], '#ffd27a')}
                  {H(t[1], '#ffd27a')}
                  {H(t[2], '#ffd27a')}
                  {H(t[3], '#ffd27a')}
                  <Tag p={F.from({ x: x0 - 6 * k, y: (t[0] + t[1]) / 2 })} k={k} text={pc(t[0], t[1])} color="#ffd27a" anchor="end" />
                  <Tag p={F.from({ x: x0 - 6 * k, y: (t[1] + t[2]) / 2 })} k={k} text={pc(t[1], t[2])} color="#ffd27a" anchor="end" />
                  <Tag p={F.from({ x: x0 - 6 * k, y: (t[2] + t[3]) / 2 })} k={k} text={pc(t[2], t[3])} color="#ffd27a" anchor="end" />
                </>
              )}
              {show.quintos &&
                res.fifths.map((x, i) => (
                  <Line key={i} a={F.from({ x, y: t[1] - 30 })} b={F.from({ x, y: t[2] + 10 })} k={k} color="#8ab4ff" dash />
                ))}
              {show.simetria && (
                <>
                  <Line a={F.from({ x: res.midX, y: t[0] })} b={F.from({ x: res.midX, y: t[3] + 20 })} k={k} color="#ff8fa3" width={1.6} />
                  <Line a={res.kp.pupilR} b={res.kp.pupilL} k={k} color="#8ab4ff" />
                  <Line a={res.kp.chR} b={res.kp.chL} k={k} color="#8ab4ff" opacity={0.7} />
                  <Line a={res.kp.exR} b={res.kp.enR} k={k} color="#7bd88f" />
                  <Line a={res.kp.exL} b={res.kp.enL} k={k} color="#7bd88f" />
                </>
              )}
              {FRONTAL_HANDLES.map((h) =>
                handles.pts[h.key] ? (
                  <Handle
                    key={h.key}
                    p={handles.pts[h.key]}
                    k={k}
                    size={5.5}
                    label={sel === h.key ? h.label : undefined}
                    color="#ffffff"
                    warn={h.needsAdjust && triUntouched}
                    selected={sel === h.key}
                    onSelect={() => setSel(h.key)}
                    onChange={(p) => handles.set(h.key, p)}
                    onDone={() => handles.commit([h.key])}
                  />
                ) : null,
              )}
            </>
          );
        }}
      </Stage>
      <aside className="side">
        <div className="toggles">
          {(
            [
              ['tercos', 'Terços'],
              ['quintos', 'Quintos'],
              ['simetria', 'Simetria'],
              ['malha', 'Malha 3D'],
            ] as const
          ).map(([k, l]) => (
            <label key={k} className="chip">
              <input type="checkbox" checked={show[k]} onChange={(e) => setShow((s) => ({ ...s, [k]: e.target.checked }))} />
              {l}
            </label>
          ))}
        </div>
        {triUntouched && (
          <div className="note warn">
            Arraste o ponto <b>amarelo</b> (tríquio) até a linha do cabelo — a malha não alcança a testa inteira e o terço superior depende dele.
          </div>
        )}
        <p className="muted small">
          Pontos brancos são arrastáveis (glabela, subnasal, lábios, estômio, mento). Escala:{' '}
          {res && photoScale(lm, photo.calib)?.source === 'iris' ? 'diâmetro da íris ≈ 11,7 mm (estimada)' : 'px'}.
          {prev && ` Comparando com ${prev.date}.`}
        </p>
        {res && <MeasureList measures={res.measures} compare={prev?.map} />}
        <button type="button" className="btn small" onClick={() => handles.reset(FRONTAL_HANDLES.map((h) => h.key))}>
          Voltar pontos ao automático
        </button>
      </aside>
    </div>
  );
}

function Profile({ photo, pose }: { photo: Photo; pose: PoseId }) {
  const url = useObjectURL(photo.blob);
  const lm = useLandmarks(photo);
  const facingRight = pose === 'perfil-d';
  const [sel, setSel] = useState<string | null>('G');
  const handles = usePhotoPoints(photo, () => defaultProfilePoints(photo.w, photo.h, facingRight, lm));
  const [calib, setCalib] = useState(
    photo.calib ?? { a: { x: photo.w * 0.15, y: photo.h * 0.92 }, b: { x: photo.w * 0.35, y: photo.h * 0.92 }, mm: 0 },
  );
  const saveCalib = (c = calib) => put('photos', { ...photo, calib: c }, true);

  const ready = PROFILE_POINTS.every((p) => handles.pts[p.key]);
  const scale = calib.mm > 0 ? photoScale(null, calib) : null;
  const res = useMemo(() => (ready ? profileAnalysis(handles.pts, scale) : null), [handles.pts, ready, scale?.mmPerPx]); // eslint-disable-line

  const ext = (a: Pt, b: Pt, t: number) => add(a, mul(sub(b, a), t));
  return (
    <div className="split">
      <Stage w={photo.w} h={photo.h} src={url} label="Foto de perfil com ângulos">
        {(k) => {
          if (!ready) return null;
          const p = handles.pts;
          const unit = (a: Pt, b: Pt) => {
            const v = sub(b, a);
            return mul(v, 1 / (len(v) || 1));
          };
          const fh = dist(p.N, p.Me);
          return (
            <>
              <Line a={p.G} b={p.N} k={k} color="#ffd27a" />
              <Line a={p.N} b={p.Prn} k={k} color="#ffd27a" />
              <Line a={p.N} b={ext(p.N, p.Ac, 1.15)} k={k} color="#ffd27a" dash opacity={0.6} />
              <Line a={p.Cm} b={p.Sn} k={k} color="#8ab4ff" />
              <Line a={p.Sn} b={p.Ls} k={k} color="#8ab4ff" />
              <Line a={ext(p.Prn, p.Pg, -0.15)} b={ext(p.Prn, p.Pg, 1.15)} k={k} color="#ff8fa3" />
              <Tag p={add(ext(p.Prn, p.Pg, 1.15), { x: 4 * k, y: 12 * k })} k={k} text="linha E" color="#ff8fa3" />
              <Line a={p.G} b={add(p.Pg, mul(unit(p.G, p.Pg), fh * 0.15))} k={k} color="#7bd88f" dash opacity={0.7} />
              <Line a={p.Me} b={p.C} k={k} color="#7bd88f" />
              <Line a={{ x: p.N.x, y: p.N.y - fh * 0.1 }} b={{ x: p.N.x, y: p.Me.y + fh * 0.1 }} k={k} color="#ffffff" dash opacity={0.35} />
              {PROFILE_POINTS.map((pp) => (
                <Handle
                  key={pp.key}
                  p={p[pp.key]}
                  k={k}
                  size={5}
                  label={sel === pp.key ? pp.label : pp.short}
                  selected={sel === pp.key}
                  onSelect={() => setSel(pp.key)}
                  onChange={(q) => handles.set(pp.key, q)}
                  onDone={() => handles.commit([pp.key])}
                />
              ))}
              <Line a={calib.a} b={calib.b} k={k} color="#5ee6d0" width={2} />
              <Tag p={add(mid(calib.a, calib.b), { x: 0, y: -10 * k })} k={k} text={calib.mm > 0 ? `${nf(calib.mm, 1)} mm` : 'régua'} color="#5ee6d0" anchor="middle" />
              <Handle p={calib.a} k={k} size={4.5} color="#5ee6d0" onChange={(q) => setCalib((c) => ({ ...c, a: q }))} onDone={() => saveCalib()} />
              <Handle p={calib.b} k={k} size={4.5} color="#5ee6d0" onChange={(q) => setCalib((c) => ({ ...c, b: q }))} onDone={() => saveCalib()} />
            </>
          );
        }}
      </Stage>
      <aside className="side">
        <div className="note">
          Posicione os pontos do perfil (toque num ponto para ver o nome). {lm ? 'Os pontos começaram na malha facial; confira um a um.' : 'A malha não pega perfil completo: os pontos começam num molde e precisam ser ajustados.'}
        </div>
        <div className="point-list">
          {PROFILE_POINTS.map((pp) => (
            <button key={pp.key} type="button" className={`chip ${sel === pp.key ? 'on' : ''}`} onClick={() => setSel(pp.key)}>
              {pp.short} · {pp.label}
            </button>
          ))}
        </div>
        <div className="calib">
          <b>Régua (verde-água)</b>
          <p className="muted small">Arraste as pontas sobre algo de tamanho conhecido na foto (régua, adesivo de referência) e informe a medida real.</p>
          <label className="inline">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.5"
              value={calib.mm || ''}
              placeholder="mm"
              onChange={(e) => {
                const c = { ...calib, mm: parseNum(e.target.value) };
                setCalib(c);
                saveCalib(c);
              }}
            />{' '}
            mm
          </label>
        </div>
        {res && <MeasureList measures={res.measures} />}
        <button type="button" className="btn small" onClick={() => handles.reset(PROFILE_POINTS.map((p) => p.key))}>
          Voltar pontos à posição inicial
        </button>
      </aside>
    </div>
  );
}
