import { useMemo, useState } from 'react';
import { put } from '../db';
import type { Photo, PoseId } from '../types';
import { useSession } from '../views/SessionView';
import { Handle, Line, Stage } from '../ui/Stage';
import { MeasureList, Seg } from '../ui/common';
import { MissingPhoto, useLandmarks, usePhotoPoints } from './shared';
import { SMILE_POINTS, defaultSmilePoints, smileAnalysis, smileFrame } from '../analysis/smile';
import { photoScale } from '../analysis/facial';
import { useObjectURL } from '../lib/image';
import { dist, mid } from '../analysis/geometry';
import { parseNum } from '../lib/format';

const GROUP_COLOR: Record<string, string> = {
  Referências: '#ff8fa3',
  'Incisivos centrais': '#ffd27a',
  'Larguras aparentes': '#8ab4ff',
  'Plano incisal': '#7bd88f',
  'Corredor bucal': '#b48cff',
};

export function SorrisoTab() {
  const d = useSession();
  const options = (['sorriso-close', 'sorriso'] as PoseId[]).filter((p) => d.photo(p));
  const [pose, setPose] = useState<PoseId>(options[0] ?? 'sorriso');
  if (!options.length)
    return (
      <div className="tab-pad">
        <MissingPhoto d={d} poses={['sorriso', 'sorriso-close']} what="A análise do sorriso usa a foto de sorriso amplo (com os olhos, para a linha bipupilar) ou o sorriso aproximado." />
      </div>
    );
  const photo = d.photo(pose) ?? d.photo(options[0])!;
  return (
    <div className="tab-pad">
      {options.length > 1 && (
        <div className="tab-bar">
          <Seg value={pose} onChange={setPose} options={options.map((p) => ({ v: p, label: p === 'sorriso' ? 'Sorriso (rosto)' : 'Sorriso aproximado' }))} />
        </div>
      )}
      <Smile key={photo.id} photo={photo} />
    </div>
  );
}

function Smile({ photo }: { photo: Photo }) {
  const url = useObjectURL(photo.blob);
  const lm = useLandmarks(photo);
  const [sel, setSel] = useState<string>('mid');
  const handles = usePhotoPoints(photo, () => defaultSmilePoints(photo.w, photo.h, lm));
  const [centralMM, setCentralMM] = useState(photo.calib?.mm ?? 0);
  const frame = useMemo(() => smileFrame(lm), [lm]);
  const ready = SMILE_POINTS.every((p) => handles.pts[p.key]);

  const scale = useMemo(() => {
    if (centralMM > 0 && ready) {
      const w = Math.abs(frame.to(handles.pts.mid).x - frame.to(handles.pts.p1211).x);
      if (w > 2) return { mmPerPx: centralMM / w, source: 'manual' as const };
    }
    return lm ? photoScale(lm) : null;
  }, [centralMM, ready, handles.pts, frame, lm]);

  const res = useMemo(() => (ready ? smileAnalysis(handles.pts, frame, scale) : null), [ready, handles.pts, frame, scale]);

  const saveMM = (mm: number) => {
    setCentralMM(mm);
    const calib = mm > 0 ? { a: handles.pts.mid, b: handles.pts.p1211, mm } : undefined;
    photo.calib = calib;
    put('photos', { ...photo, calib }, true);
  };

  const groups = [...new Set(SMILE_POINTS.map((p) => p.group))];
  const untouched = !SMILE_POINTS.some((p) => photo.points?.[p.key]);
  // enquadra a boca ao abrir
  const focus = useMemo(() => {
    if (!ready) return null;
    const ps = ['cR', 'cL', 'z11', 'lb', 'dR', 'dL'].map((k) => handles.pts[k]);
    const xs = ps.map((p) => p.x);
    const ys = ps.map((p) => p.y);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    const fw = Math.max(...xs) - x0;
    const fh = Math.max(...ys) - y0;
    return { x: x0 - fw * 0.25, y: y0 - fh * 0.6, w: fw * 1.5, h: fh * 2.2 };
  }, [ready]); // eslint-disable-line
  return (
    <div className="split">
      <Stage w={photo.w} h={photo.h} src={url} label="Análise do sorriso" focus={focus}>
        {(k) => {
          if (!ready) return null;
          const p = handles.pts;
          const F = frame;
          const yTop = Math.min(F.to(p.z11).y, F.to(p.z21).y, F.to(p.dR).y) - dist(p.mid, p.z11) * 0.6;
          const yBot = Math.max(F.to(p.lb).y, F.to(p.mid).y) + dist(p.mid, p.z11) * 0.5;
          const V = (pt: typeof p.mid, color: string, dash = true) => (
            <Line a={F.from({ x: F.to(pt).x, y: yTop })} b={F.from({ x: F.to(pt).x, y: yBot })} k={k} color={color} dash={dash} />
          );
          const bip = lm ? (
            <Line a={lm.p(468)} b={lm.p(473)} k={k} color="#8ab4ff" opacity={0.6} />
          ) : null;
          return (
            <>
              {bip}
              {V(p.fm, '#ff8fa3', false)}
              {V(p.mid, '#ffd27a')}
              {['d13', 'p1312', 'p1211', 'p2122', 'p2223', 'd23'].map((key) => (
                <g key={key}>{V(p[key], '#8ab4ff')}</g>
              ))}
              <Line a={p.c13} b={p.c23} k={k} color="#7bd88f" />
              <path
                d={`M${p.lbR.x} ${p.lbR.y} Q ${2 * p.lb.x - (p.lbR.x + p.lbL.x) / 2} ${2 * p.lb.y - (p.lbR.y + p.lbL.y) / 2} ${p.lbL.x} ${p.lbL.y}`}
                stroke="#ff8fa3"
                strokeWidth={1.4 * k}
                fill="none"
                strokeDasharray={`${5 * k} ${4 * k}`}
                pointerEvents="none"
              />
              <path
                d={`M${p.c13.x} ${p.c13.y} Q ${2 * mid(p.i11, p.i21).x - (p.c13.x + p.c23.x) / 2} ${2 * mid(p.i11, p.i21).y - (p.c13.y + p.c23.y) / 2} ${p.c23.x} ${p.c23.y}`}
                stroke="#ffd27a"
                strokeWidth={1.4 * k}
                fill="none"
                pointerEvents="none"
              />
              <Line a={p.cR} b={p.dR} k={k} color="#b48cff" />
              <Line a={p.cL} b={p.dL} k={k} color="#b48cff" />
              <Line a={p.z11} b={p.i11} k={k} color="#ffd27a" opacity={0.6} />
              <Line a={p.z21} b={p.i21} k={k} color="#ffd27a" opacity={0.6} />
              {SMILE_POINTS.map((sp) => (
                <Handle
                  key={sp.key}
                  p={p[sp.key]}
                  k={k}
                  size={4}
                  color={GROUP_COLOR[sp.group]}
                  label={sel === sp.key ? sp.label : undefined}
                  selected={sel === sp.key}
                  onSelect={() => setSel(sp.key)}
                  onChange={(q) => handles.set(sp.key, q)}
                  onDone={() => handles.commit([sp.key])}
                />
              ))}
            </>
          );
        }}
      </Stage>
      <aside className="side">
        <div className="note">
          Ajuste os pontos sobre os dentes (toque para ver o nome; use o zoom). Os pontos começam numa posição média e precisam ser conferidos.
        </div>
        {groups.map((g) => (
          <div key={g} className="point-group">
            <small style={{ color: GROUP_COLOR[g] }}>{g}</small>
            <div className="point-list">
              {SMILE_POINTS.filter((p) => p.group === g).map((p) => (
                <button key={p.key} type="button" className={`chip ${sel === p.key ? 'on' : ''}`} title={p.label} onClick={() => setSel(p.key)}>
                  {p.short}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="calib">
          <b>Escala</b>
          <p className="muted small">
            {lm && !centralMM ? 'Estimada pela íris (≈ 11,7 mm). ' : ''}Para mais precisão, informe a largura real do incisivo central 11 (paquímetro ou
            modelo).
          </p>
          <label className="inline">
            <input type="number" inputMode="decimal" min="0" step="0.1" value={centralMM || ''} placeholder="ex.: 8,6" onChange={(e) => saveMM(parseNum(e.target.value))} />{' '}
            mm (largura do 11)
          </label>
        </div>
        {untouched && <div className="note warn">Os números abaixo ainda usam a posição inicial dos pontos. Ajuste os pontos sobre os dentes para valerem.</div>}
        {res && <MeasureList measures={res.measures} />}
        <button type="button" className="btn small" onClick={() => handles.reset(SMILE_POINTS.map((p) => p.key))}>
          Voltar pontos à posição inicial
        </button>
      </aside>
    </div>
  );
}
