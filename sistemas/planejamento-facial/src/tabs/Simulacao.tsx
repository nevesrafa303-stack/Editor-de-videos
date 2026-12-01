import { useEffect, useMemo, useRef, useState } from 'react';
import { byIndex, del, put, uid, useLive } from '../db';
import type { Photo, Pt, Sim } from '../types';
import { useSession } from '../views/SessionView';
import { Stage, type StagePointer } from '../ui/Stage';
import { CompareSlider } from '../ui/Compare';
import { Seg, Slider, confirmDanger, useSettings } from '../ui/common';
import { MissingPhoto, PhotoPicker, useLandmarks } from './shared';
import { type Field, type Rect, type Tool, applyBrush, createField, fieldIsEmpty, renderWarp } from '../sim/liquify';
import { teethMask, whiten } from '../sim/whiten';
import { LIPS_INNER } from '../face/mesh';
import { canvasToBlob, download, makeCanvas, useImg, useObjectURL } from '../lib/image';
import type { Img } from '../analysis/skin';
import { POSE } from '../poses';
import { fmtDate } from '../lib/format';

export function SimulacaoTab() {
  const d = useSession();
  const [photoId, setPhotoId] = useState<string | undefined>((d.photo('frontal') ?? d.photo('sorriso') ?? d.photos[0])?.id);
  const photo = d.photos.find((p) => p.id === photoId);
  if (!d.photos.length || !photo)
    return (
      <div className="tab-pad">
        <MissingPhoto d={d} poses={['frontal']} what="A simulação é feita sobre uma foto da avaliação (frontal, perfil ou sorriso)." />
      </div>
    );
  return (
    <div className="tab-pad">
      <div className="tab-bar">
        <span className="muted">Foto:</span>
        <PhotoPicker photos={d.photos} value={photo.id} onChange={setPhotoId} />
      </div>
      <SimList key={photo.id} photo={photo} />
    </div>
  );
}

function SimList({ photo }: { photo: Photo }) {
  const sims = useLive(async () => (await byIndex('sims', 'sessionId', photo.sessionId)).filter((s) => s.photoId === photo.id).sort((a, b) => a.createdAt - b.createdAt), [photo.id]);
  const [cur, setCur] = useState<string | null>(null);
  const img = useImg(photo.blob);
  const creating = useRef(false);

  const create = async () => {
    if (creating.current) return;
    creating.current = true;
    const f = createField(photo.w, photo.h);
    const n = (sims?.length ?? 0) + 1;
    const s: Sim = { id: uid(), sessionId: photo.sessionId, patientId: photo.patientId, photoId: photo.id, name: `Simulação ${n}`, gw: f.gw, gh: f.gh, step: f.step, field: f.d, whiten: 0, createdAt: Date.now(), updatedAt: Date.now() };
    await put('sims', s);
    setCur(s.id);
    creating.current = false;
  };

  useEffect(() => {
    if (sims && !sims.length) create();
    else if (sims && (!cur || !sims.find((s) => s.id === cur))) setCur(sims[sims.length - 1].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sims]);

  const sim = sims?.find((s) => s.id === cur);
  return (
    <>
      <div className="sim-tabs">
        {sims?.map((s) => (
          <button key={s.id} type="button" className={`pill ${s.id === cur ? 'on' : ''}`} onClick={() => setCur(s.id)}>
            {s.name}
          </button>
        ))}
        <button type="button" className="pill add" onClick={create} title="Nova simulação">
          +
        </button>
      </div>
      {sim && img ? <SimEditor key={sim.id} photo={photo} sim={sim} img={img} /> : <div className="muted">Carregando…</div>}
    </>
  );
}

const TOOLS: { v: Tool; label: string; title: string }[] = [
  { v: 'push', label: 'Empurrar', title: 'Arraste para mover o contorno (mento, mandíbula, ponta do nariz, lábio)' },
  { v: 'grow', label: 'Aumentar', title: 'Pressione/arraste para dar volume (lábios, malar, mento)' },
  { v: 'shrink', label: 'Diminuir', title: 'Pressione/arraste para reduzir (giba, base nasal, papada)' },
  { v: 'restore', label: 'Restaurar', title: 'Volta ao original onde passar' },
];

function SimEditor({ photo, sim, img }: { photo: Photo; sim: Sim; img: Img }) {
  const d = useSession();
  const settings = useSettings();
  const lm = useLandmarks(photo);
  const url = useObjectURL(photo.blob);
  const field = useRef<Field>({ gw: sim.gw, gh: sim.gh, step: sim.step, d: sim.field.slice() });
  const [tool, setTool] = useState<Tool>('push');
  const [size, setSize] = useState(0.06);
  const [strength, setStrength] = useState(0.6);
  const [wh, setWh] = useState(sim.whiten);
  const [view, setView] = useState<'editar' | 'lado' | 'deslizar'>('editar');
  const [name, setName] = useState(sim.name);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [version, setVersion] = useState(0);
  const undo = useRef<Float32Array[]>([]);
  const redo = useRef<Float32Array[]>([]);
  const last = useRef<Pt | null>(null);

  const canvas = useMemo(() => makeCanvas(img.width, img.height), [img]);
  const ctx = useMemo(() => canvas.getContext('2d')!, [canvas]);
  const out = useMemo(() => new ImageData(img.width, img.height), [img]);

  const mouth = useMemo(() => (lm ? lm.poly(LIPS_INNER) : null), [lm]);
  const tmask = useMemo(() => (mouth ? teethMask(img, mouth) : null), [img, mouth]);
  const hasTeeth = useMemo(() => !!tmask && tmask.some((v) => v > 0.3), [tmask]);
  const src = useMemo<Img>(() => (tmask && wh > 0 ? { data: whiten(img, tmask, wh), width: img.width, height: img.height } : img), [img, tmask, wh]);

  const draw = (rect?: Rect) => {
    renderWarp(src, field.current, out.data, rect);
    if (rect) {
      const x = Math.max(0, Math.floor(rect.x0));
      const y = Math.max(0, Math.floor(rect.y0));
      ctx.putImageData(out, 0, 0, x, y, Math.min(img.width, Math.ceil(rect.x1)) - x, Math.min(img.height, Math.ceil(rect.y1)) - y);
    } else ctx.putImageData(out, 0, 0);
  };

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // salvar com atraso
  const saveT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = (patch: Partial<Sim> = {}) => {
    clearTimeout(saveT.current);
    saveT.current = setTimeout(() => {
      put('sims', { ...sim, name, whiten: wh, field: field.current.d.slice(), updatedAt: Date.now(), ...patch }, true);
    }, 400);
  };
  useEffect(() => save(), [wh, name]); // eslint-disable-line

  // tamanho do pincel relativo à largura do rosto (ou da foto)
  const faceW = lm ? Math.hypot(lm.p(454).x - lm.p(234).x, lm.p(454).y - lm.p(234).y) : img.width * 0.5;
  const radius = Math.max(6, size * faceW * 2.2);

  const onPointer = (ev: StagePointer) => {
    setCursor(ev.p);
    if (ev.type === 'down') {
      undo.current.push(field.current.d.slice());
      if (undo.current.length > 25) undo.current.shift();
      redo.current = [];
      last.current = ev.p;
      if (tool !== 'push') draw(applyBrush(field.current, tool, ev.p, radius, strength));
    } else if (ev.type === 'move' && last.current) {
      const delta = { x: ev.p.x - last.current.x, y: ev.p.y - last.current.y };
      if (Math.hypot(delta.x, delta.y) < 0.5) return;
      draw(applyBrush(field.current, tool, tool === 'push' ? last.current : ev.p, radius, strength, delta));
      last.current = ev.p;
    } else if (ev.type === 'up' && last.current) {
      last.current = null;
      save();
      setVersion((v) => v + 1);
    }
  };

  const restoreField = (f: Float32Array) => {
    field.current.d.set(f);
    draw();
    save();
    setVersion((v) => v + 1);
  };

  const snapshot = useMemo(() => (view === 'editar' ? '' : canvas.toDataURL('image/jpeg', 0.92)), [view, version, src]); // eslint-disable-line

  const exportJpg = async () => {
    const pad = Math.round(img.width * 0.03);
    const top = Math.round(img.width * 0.09);
    const foot = Math.round(img.width * 0.07);
    const c = makeCanvas(img.width * 2 + pad * 3, img.height + top + foot);
    const g = c.getContext('2d')!;
    g.fillStyle = '#0d0e12';
    g.fillRect(0, 0, c.width, c.height);
    const bmp = await createImageBitmap(photo.blob);
    g.drawImage(bmp, pad, top);
    bmp.close();
    g.drawImage(canvas, pad * 2 + img.width, top);
    g.fillStyle = '#ece8e3';
    g.font = `600 ${Math.round(top * 0.38)}px system-ui, sans-serif`;
    g.fillText('Antes', pad, top * 0.68);
    g.fillText('Simulação', pad * 2 + img.width, top * 0.68);
    g.font = `${Math.round(foot * 0.32)}px system-ui, sans-serif`;
    g.fillStyle = '#9a9aa6';
    g.fillText(`Simulação meramente ilustrativa; o resultado real varia de pessoa para pessoa. ${settings.professional}${settings.registry ? ' · ' + settings.registry : ''}`, pad, img.height + top + foot * 0.6);
    download(await canvasToBlob(c, 'image/jpeg', 0.92), `simulacao-${d.patient.name.split(' ')[0].toLowerCase()}-${d.session.date}.jpg`);
  };

  const edited = !fieldIsEmpty(field.current) || wh > 0;
  void version;

  return (
    <div className="split">
      <div className="sim-main">
        <div className="sim-toolbar">
          <Seg value={view} onChange={setView} options={[{ v: 'editar', label: 'Editar' }, { v: 'lado', label: 'Lado a lado' }, { v: 'deslizar', label: 'Antes / depois' }]} />
        </div>
        {view === 'editar' && (
          <Stage
            w={img.width}
            h={img.height}
            canvas={canvas}
            onPointer={onPointer}
            cursor="none"
            label="Simulação"
            toolbar={
              <>
                <button type="button" className="icon-btn" title="Desfazer" disabled={!undo.current.length} onClick={() => {
                  const f = undo.current.pop();
                  if (f) {
                    redo.current.push(field.current.d.slice());
                    restoreField(f);
                  }
                }}>
                  ↶
                </button>
                <button type="button" className="icon-btn" title="Refazer" disabled={!redo.current.length} onClick={() => {
                  const f = redo.current.pop();
                  if (f) {
                    undo.current.push(field.current.d.slice());
                    restoreField(f);
                  }
                }}>
                  ↷
                </button>
              </>
            }
          >
            {(k) =>
              cursor ? (
                <g pointerEvents="none">
                  <circle cx={cursor.x} cy={cursor.y} r={radius} fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={1.2 * k} />
                  <circle cx={cursor.x} cy={cursor.y} r={radius} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={1.2 * k} strokeDasharray={`${4 * k} ${4 * k}`} />
                </g>
              ) : null
            }
          </Stage>
        )}
        {view === 'lado' && (
          <div className="side-by-side">
            <figure>
              <img src={url} alt="Antes" />
              <figcaption>Antes</figcaption>
            </figure>
            <figure>
              <img src={snapshot} alt="Simulação" />
              <figcaption>Simulação</figcaption>
            </figure>
          </div>
        )}
        {view === 'deslizar' && (
          <div className="compare-wrap">
            <CompareSlider w={img.width} h={img.height} before={<img src={url} alt="Antes" />} after={<img src={snapshot} alt="Simulação" />} labels={['Antes', 'Simulação']} />
          </div>
        )}
      </div>
      <aside className="side">
        <label className="field">
          <span>Nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="tool-grid">
          {TOOLS.map((t) => (
            <button key={t.v} type="button" title={t.title} className={`btn ${tool === t.v ? 'primary' : ''}`} onClick={() => {
              setTool(t.v);
              setView('editar');
            }}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="muted small">{TOOLS.find((t) => t.v === tool)?.title}.</p>
        <Slider label="Tamanho do pincel" value={size} min={0.015} max={0.2} step={0.005} onChange={setSize} fmt={(v) => `${Math.round(v * 100)}`} />
        <Slider label="Intensidade" value={strength} min={0.1} max={1} step={0.05} onChange={setStrength} fmt={(v) => `${Math.round(v * 100)}%`} />
        {hasTeeth ? (
          <Slider label="Clareamento dental" value={wh} min={0} max={1} step={0.05} onChange={setWh} fmt={(v) => (v ? `${Math.round(v * 100)}%` : 'desligado')} />
        ) : (
          <p className="muted small">Clareamento: disponível em fotos com os dentes à mostra (sorriso).</p>
        )}
        <div className="row-btns">
          <button type="button" className="btn" disabled={!edited} onClick={() => {
            undo.current.push(field.current.d.slice());
            restoreField(new Float32Array(field.current.d.length));
            setWh(0);
          }}>
            Recomeçar
          </button>
          <button type="button" className="btn primary" disabled={!edited} onClick={exportJpg}>
            Exportar antes/depois
          </button>
        </div>
        <button type="button" className="btn danger small" onClick={async () => {
          if (confirmDanger(`Excluir "${name}"?`)) await del('sims', sim.id);
        }}>
          Excluir simulação
        </button>
        <div className="note">
          Simulação <b>meramente ilustrativa</b> para alinhar expectativa com a paciente: o resultado real depende de anatomia, produto, técnica e resposta
          individual. Foto: {POSE[photo.pose].label} · {fmtDate(d.session.date)}.
        </div>
      </aside>
    </div>
  );
}
