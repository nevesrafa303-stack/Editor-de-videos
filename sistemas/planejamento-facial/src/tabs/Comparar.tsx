import { useEffect, useMemo, useState } from 'react';
import { all, useLive } from '../db';
import type { Photo, Sim } from '../types';
import { useSession } from '../views/SessionView';
import { CompareSlider } from '../ui/Compare';
import { Seg, Slider } from '../ui/common';
import { MissingPhoto } from './shared';
import { POSE } from '../poses';
import { fmtDate } from '../lib/format';
import { LM, Landmarks } from '../face/mesh';
import { similarity } from '../analysis/geometry';
import { canvasToBlob, download, makeCanvas } from '../lib/image';
import { renderSimCanvas } from '../sim/render';

type Src = { key: string; label: string; photo: Photo; sim?: Sim; date: string };

async function sourceCanvas(s: Src): Promise<HTMLCanvasElement> {
  if (s.sim) return renderSimCanvas(s.photo, s.sim);
  const bmp = await createImageBitmap(s.photo.blob);
  const c = makeCanvas(bmp.width, bmp.height);
  c.getContext('2d')!.drawImage(bmp, 0, 0);
  bmp.close();
  return c;
}

export function CompararTab() {
  const d = useSession();
  const sims = useLive(async () => (await all('sims')).filter((s) => s.patientId === d.patient.id), [d.patient.id]);
  const dateOf = (sid: string) => d.sessions.find((s) => s.id === sid)?.date ?? '';

  const sources: Src[] = useMemo(() => {
    const ps = [...d.allPhotos].sort((a, b) => dateOf(b.sessionId).localeCompare(dateOf(a.sessionId)) || a.pose.localeCompare(b.pose));
    const out: Src[] = ps.map((p) => ({ key: p.id, label: `${fmtDate(dateOf(p.sessionId))} · ${POSE[p.pose].label}`, photo: p, date: dateOf(p.sessionId) }));
    for (const s of sims ?? []) {
      const p = d.allPhotos.find((x) => x.id === s.photoId);
      if (p) out.push({ key: `sim:${s.id}`, label: `${fmtDate(dateOf(p.sessionId))} · ${s.name} (${POSE[p.pose].label})`, photo: p, sim: s, date: dateOf(p.sessionId) });
    }
    return out;
  }, [d.allPhotos, sims]); // eslint-disable-line

  const defaults = useMemo(() => {
    const cur = d.photo('frontal') ?? d.photos[0];
    const older = sources.find((s) => !s.sim && cur && s.photo.pose === cur.pose && s.photo.sessionId !== d.session.id && s.date <= d.session.date);
    const sim = sources.find((s) => s.sim && s.photo.id === cur?.id);
    return { a: older?.key ?? (sim ? cur?.id : sources.find((s) => s.key !== cur?.id)?.key), b: sim && !older ? sim.key : cur?.id };
  }, [sources]); // eslint-disable-line

  const [aKey, setA] = useState<string | undefined>();
  const [bKey, setB] = useState<string | undefined>();
  const A = sources.find((s) => s.key === (aKey ?? defaults.a));
  const B = sources.find((s) => s.key === (bKey ?? defaults.b));
  const [view, setView] = useState<'deslizar' | 'lado' | 'sobrepor'>('deslizar');
  const [align, setAlign] = useState(true);
  const [opacity, setOpacity] = useState(0.5);
  const [imgs, setImgs] = useState<{ a: string; b: string; w: number; h: number } | null>(null);

  useEffect(() => {
    let alive = true;
    if (!A || !B) return;
    (async () => {
      const [ca, cb] = await Promise.all([sourceCanvas(A), sourceCanvas(B)]);
      const w = ca.width;
      const h = ca.height;
      const outB = makeCanvas(w, h);
      const g = outB.getContext('2d')!;
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      const la = A.photo.landmarks ? new Landmarks(A.photo.landmarks) : null;
      const lb = B.photo.landmarks ? new Landmarks(B.photo.landmarks) : null;
      if (align && la && lb) {
        // leva as pupilas de B exatamente sobre as pupilas de A
        const m = similarity(lb.p(LM.pupilR), lb.p(LM.pupilL), la.p(LM.pupilR), la.p(LM.pupilL));
        g.setTransform(...m);
        g.drawImage(cb, 0, 0);
        g.setTransform(1, 0, 0, 1, 0, 0);
      } else {
        const s = Math.min(w / cb.width, h / cb.height);
        g.drawImage(cb, (w - cb.width * s) / 2, (h - cb.height * s) / 2, cb.width * s, cb.height * s);
      }
      if (alive) setImgs({ a: ca.toDataURL('image/jpeg', 0.92), b: outB.toDataURL('image/jpeg', 0.92), w, h });
    })();
    return () => {
      alive = false;
    };
  }, [A?.key, B?.key, align]); // eslint-disable-line

  if (sources.length < 2)
    return (
      <div className="tab-pad">
        <MissingPhoto d={d} poses={['frontal']} what="Para comparar, é preciso ter duas fotos (por exemplo, a frontal de hoje e a da avaliação anterior) ou uma simulação." />
      </div>
    );

  const exportJpg = async () => {
    if (!imgs || !A || !B) return;
    const load = (src: string) => new Promise<HTMLImageElement>((res) => {
      const i = new Image();
      i.onload = () => res(i);
      i.src = src;
    });
    const [ia, ib] = await Promise.all([load(imgs.a), load(imgs.b)]);
    const pad = Math.round(imgs.w * 0.03);
    const top = Math.round(imgs.w * 0.09);
    const c = makeCanvas(imgs.w * 2 + pad * 3, imgs.h + top + pad);
    const g = c.getContext('2d')!;
    g.fillStyle = '#0d0e12';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(ia, pad, top);
    g.drawImage(ib, pad * 2 + imgs.w, top);
    g.fillStyle = '#ece8e3';
    g.font = `600 ${Math.round(top * 0.34)}px system-ui, sans-serif`;
    g.fillText(A.label, pad, top * 0.66);
    g.fillText(B.label, pad * 2 + imgs.w, top * 0.66);
    download(await canvasToBlob(c), `comparacao-${d.patient.name.split(' ')[0].toLowerCase()}.jpg`);
  };

  const select = (value: string | undefined, onChange: (v: string) => void, label: string) => (
    <label className="inline">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {sources.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="tab-pad">
      <div className="tab-bar wrap">
        {select(A?.key, setA, 'Antes')}
        {select(B?.key, setB, 'Depois')}
        <Seg value={view} onChange={setView} options={[{ v: 'deslizar', label: 'Deslizar' }, { v: 'lado', label: 'Lado a lado' }, { v: 'sobrepor', label: 'Sobrepor' }]} />
        <label className="chip">
          <input type="checkbox" checked={align} onChange={(e) => setAlign(e.target.checked)} />
          Alinhar pelas pupilas
        </label>
        <button type="button" className="btn small" onClick={exportJpg} disabled={!imgs}>
          Exportar JPG
        </button>
      </div>
      {imgs && A && B && (
        <div className="compare-wrap">
          {view === 'deslizar' && <CompareSlider w={imgs.w} h={imgs.h} before={<img src={imgs.a} alt="Antes" />} after={<img src={imgs.b} alt="Depois" />} labels={[fmtDate(A.date), B.sim ? 'Simulação' : fmtDate(B.date)]} />}
          {view === 'lado' && (
            <div className="side-by-side">
              <figure>
                <img src={imgs.a} alt="Antes" />
                <figcaption>{A.label}</figcaption>
              </figure>
              <figure>
                <img src={imgs.b} alt="Depois" />
                <figcaption>{B.label}</figcaption>
              </figure>
            </div>
          )}
          {view === 'sobrepor' && (
            <>
              <div className="overlay-view" style={{ aspectRatio: `${imgs.w} / ${imgs.h}`, maxWidth: `calc((100vh - 300px) * ${imgs.w / imgs.h})` }}>
                <img src={imgs.a} alt="Antes" />
                <img src={imgs.b} alt="Depois" style={{ opacity }} />
              </div>
              <Slider label="Transparência do depois" value={opacity} min={0} max={1} step={0.05} onChange={setOpacity} fmt={(v) => `${Math.round(v * 100)}%`} />
            </>
          )}
        </div>
      )}
      {align && A && B && (!A.photo.landmarks || !B.photo.landmarks) && <p className="muted small">Sem malha facial numa das fotos: alinhamento automático indisponível.</p>}
    </div>
  );
}
