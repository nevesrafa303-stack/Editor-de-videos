import { useEffect, useMemo, useState } from 'react';
import { put } from '../db';
import type { Photo, SkinScores } from '../types';
import { useSession } from '../views/SessionView';
import { Stage } from '../ui/Stage';
import { Seg, Slider } from '../ui/common';
import { MissingPhoto, previousPhoto } from './shared';
import { BROW_L, BROW_R, EYE_L, EYE_R, FACE_OVAL, LIPS_OUTER, Landmarks, NOSE_BASE } from '../face/mesh';
import { type Img, type SkinKey, type SkinMaps, SKIN_COLOR, SKIN_LABEL, SKIN_VERSION, analyzeSkin, renderMap } from '../analysis/skin';
import { makeCanvas, useObjectURL } from '../lib/image';
import { nf } from '../lib/format';
import type { Pt } from '../types';

const FACE_W = 400;

interface Run {
  scores: SkinScores;
  maps: SkinMaps;
  base: Img;
  crop: { x: number; y: number; w: number; h: number };
}

function scalePoly(pts: Pt[], k: number): Pt[] {
  const c = pts.reduce((a, p) => ({ x: a.x + p.x / pts.length, y: a.y + p.y / pts.length }), { x: 0, y: 0 });
  return pts.map((p) => ({ x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }));
}

export async function runSkin(photo: Photo): Promise<Run | null> {
  if (!photo.landmarks) return null;
  const lm = new Landmarks(photo.landmarks);
  const oval = lm.poly(FACE_OVAL);
  const xs = oval.map((p) => p.x);
  const ys = oval.map((p) => p.y);
  const x0 = Math.max(0, Math.min(...xs));
  const y0 = Math.max(0, Math.min(...ys));
  const x1 = Math.min(photo.w, Math.max(...xs));
  const y1 = Math.min(photo.h, Math.max(...ys));
  const s = FACE_W / (x1 - x0);
  const cw = Math.round((x1 - x0) * s);
  const ch = Math.round((y1 - y0) * s);
  const bmp = await createImageBitmap(photo.blob);
  const c = makeCanvas(cw, ch);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, x0, y0, x1 - x0, y1 - y0, 0, 0, cw, ch);
  bmp.close();
  const id = g.getImageData(0, 0, cw, ch);
  // máscara de pele
  const m = makeCanvas(cw, ch);
  const mg = m.getContext('2d', { willReadFrequently: true })!;
  const path = (pts: Pt[]) => {
    mg.beginPath();
    pts.forEach((p, i) => (i ? mg.lineTo((p.x - x0) * s, (p.y - y0) * s) : mg.moveTo((p.x - x0) * s, (p.y - y0) * s)));
    mg.closePath();
    mg.fill();
  };
  mg.fillStyle = '#fff';
  path(scalePoly(oval, 0.93));
  mg.fillStyle = '#000';
  path(scalePoly(lm.poly(EYE_R), 1.8));
  path(scalePoly(lm.poly(EYE_L), 1.8));
  path(scalePoly(lm.poly(BROW_R), 1.45));
  path(scalePoly(lm.poly(BROW_L), 1.45));
  path(scalePoly(lm.poly(LIPS_OUTER), 1.12));
  path(scalePoly(lm.poly(NOSE_BASE), 1.15));
  const md = mg.getImageData(0, 0, cw, ch).data;
  const mask = new Uint8Array(cw * ch);
  for (let i = 0; i < mask.length; i++) mask[i] = md[i * 4] > 128 ? 1 : 0;
  const base: Img = { data: id.data, width: cw, height: ch };
  const { scores, maps } = analyzeSkin(base, mask);
  return { scores, maps, base, crop: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

type Mode = 'foto' | 'mapa' | SkinKey;
const KEYS: SkinKey[] = ['manchas', 'vermelhidao', 'textura', 'poros', 'rugas'];

export function PeleTab() {
  const d = useSession();
  const photo = d.photo('frontal');
  if (!photo)
    return (
      <div className="tab-pad">
        <MissingPhoto d={d} poses={['frontal']} what="A análise de pele usa a foto frontal neutra, sem maquiagem, com luz difusa." />
      </div>
    );
  if (!photo.landmarks) return <div className="tab-pad"><div className="alert">Rosto não encontrado na foto frontal.</div></div>;
  return <Skin key={photo.id} photo={photo} />;
}

function Skin({ photo }: { photo: Photo }) {
  const d = useSession();
  const url = useObjectURL(photo.blob);
  const [run, setRun] = useState<Run | null>(null);
  const [mode, setMode] = useState<Mode>('mapa');
  const [opacity, setOpacity] = useState(0.85);
  const [prev, setPrev] = useState<{ scores: SkinScores; date: string } | null>(null);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      const r = await runSkin(photo);
      if (!alive || !r) return;
      setRun(r);
      if (!photo.skin || photo.skin.version !== SKIN_VERSION || JSON.stringify(photo.skin) !== JSON.stringify(r.scores)) {
        photo.skin = r.scores;
        put('photos', { ...photo, skin: r.scores }, true);
      }
      const p = previousPhoto(d, 'frontal');
      if (p) {
        let sc = p.photo.skin;
        if (!sc || sc.version !== SKIN_VERSION) {
          const pr = await runSkin(p.photo);
          sc = pr?.scores;
          if (sc) {
            p.photo.skin = sc;
            put('photos', { ...p.photo, skin: sc }, true);
          }
        }
        if (alive && sc) setPrev({ scores: sc, date: p.date });
      }
    }, 30);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo.id]);

  const overlay = useMemo(() => {
    if (!run || mode === 'foto') return null;
    const rgba = renderMap(run.maps, mode === 'mapa' ? 'todos' : mode, mode === 'mapa' ? run.base : undefined);
    const c = makeCanvas(run.maps.w, run.maps.h);
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(rgba), run.maps.w, run.maps.h), 0, 0);
    return c.toDataURL('image/png');
  }, [run, mode]);

  const layer =
    run && overlay ? (
      <img
        src={overlay}
        alt=""
        className="stage-overlay"
        style={{
          left: `${(run.crop.x / photo.w) * 100}%`,
          top: `${(run.crop.y / photo.h) * 100}%`,
          width: `${(run.crop.w / photo.w) * 100}%`,
          height: `${(run.crop.h / photo.h) * 100}%`,
          opacity,
        }}
      />
    ) : null;

  return (
    <div className="tab-pad">
      <div className="tab-bar">
        <Seg
          value={mode}
          onChange={setMode}
          options={[
            { v: 'foto', label: 'Foto' },
            { v: 'mapa', label: 'Mapa' },
            ...KEYS.map((k) => ({ v: k, label: SKIN_LABEL[k] })),
          ]}
        />
      </div>
      <div className="split">
        <Stage w={photo.w} h={photo.h} src={url} layers={layer} label="Análise de pele" />
        <aside className="side">
          {!run ? (
            <div className="muted">Analisando a pele…</div>
          ) : (
            <>
              <div className="skin-cards">
                <SkinCard label="Índice geral" value={run.scores.geral} prev={prev?.scores.geral} big />
                {KEYS.map((k) => (
                  <SkinCard
                    key={k}
                    label={SKIN_LABEL[k]}
                    value={run.scores[k]}
                    prev={prev?.scores[k]}
                    color={`rgb(${SKIN_COLOR[k].join(',')})`}
                    onClick={() => setMode(k)}
                    on={mode === k}
                  />
                ))}
              </div>
              {prev && <p className="muted small">Setas comparam com a avaliação de {prev.date} (menor = melhor).</p>}
              <Slider label="Opacidade do mapa" value={opacity} min={0.2} max={1} step={0.05} onChange={setOpacity} fmt={(v) => `${Math.round(v * 100)}%`} />
              <div className="note">
                Índices de 0 a 10 (quanto maior, mais intenso). São <b>indicativos</b>: dependem da luz, da câmera e da distância. Use para mostrar à
                paciente onde estão as alterações e para acompanhar a evolução com fotos feitas do mesmo jeito — não substituem o exame clínico.
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function SkinCard({ label, value, prev, color, big, onClick, on }: { label: string; value: number; prev?: number; color?: string; big?: boolean; onClick?: () => void; on?: boolean }) {
  const delta = prev !== undefined ? value - prev : null;
  return (
    <button type="button" className={`skin-card ${big ? 'big' : ''} ${on ? 'on' : ''}`} onClick={onClick} disabled={!onClick}>
      <div className="skin-top">
        <span>{label}</span>
        {delta !== null && Math.abs(delta) >= 0.05 && (
          <span className={delta < 0 ? 'ok-text' : 'warn-text'}>
            {delta < 0 ? '↘' : '↗'} {nf(Math.abs(delta), 1)}
          </span>
        )}
      </div>
      <div className="skin-val">{nf(value, 1)}</div>
      <div className="bar">
        <i style={{ width: `${Math.min(100, value * 10)}%`, background: color ?? 'var(--accent)' }} />
        {prev !== undefined && <b style={{ left: `${Math.min(100, prev * 10)}%` }} title="avaliação anterior" />}
      </div>
    </button>
  );
}

