import { useEffect, useMemo, useRef, useState } from 'react';
import { get, put, uid, useLive } from '../db';
import type { DentalItem, Mark, MarkKind, Photo, Plan, Product, Pt } from '../types';
import { useSession } from '../views/SessionView';
import { Handle, Stage, type StagePointer } from '../ui/Stage';
import { Field, Seg, useSettings } from '../ui/common';
import { MissingPhoto, PhotoPicker, useLandmarks } from './shared';
import { CATEGORY_COLOR, CATEGORY_LABEL } from '../plan/catalog';
import { midlineOf, regionAt, regionLabel } from '../plan/regions';
import { UNIT_LABEL, summarize } from '../plan/summary';
import { useObjectURL } from '../lib/image';
import { dist, mid, reflect } from '../analysis/geometry';
import { money, nf, parseMoney, parseNum } from '../lib/format';
import type { Landmarks } from '../face/mesh';

type Tool = 'selecionar' | MarkKind;

const DEFAULT_QTY: Record<Product['category'], number> = {
  toxina: 4,
  acido: 0.5,
  bioestimulador: 1,
  fio: 1,
  skinbooster: 1,
  outro: 1,
};

export function emptyPlan(sessionId: string, patientId: string): Plan {
  return { sessionId, patientId, marks: [], dental: [], discount: 0, notes: '', updatedAt: Date.now() };
}

export function qtyText(m: Mark, p?: Product) {
  if (!p) return nf(m.qty, 1);
  const d = p.unit === 'U' || p.unit === 'fio' ? 0 : m.qty % 1 === 0 ? 0 : 1;
  return `${nf(m.qty, d)}${p.unit === 'U' ? 'U' : p.unit === 'ml' ? 'ml' : ''}`;
}

/** Desenha as marcações (também usado no relatório). */
export function MarksLayer({ marks, products, k, sel, onSelect, onMove, showLabels = true }: {
  marks: Mark[];
  products: Product[];
  k: number;
  sel?: string | null;
  onSelect?: (id: string) => void;
  onMove?: (id: string, patch: Partial<Mark>, done?: boolean) => void;
  showLabels?: boolean;
}) {
  const pm = new Map(products.map((p) => [p.id, p]));
  return (
    <>
      <defs>
        {Object.entries(CATEGORY_COLOR).map(([c, color]) => (
          <marker key={c} id={`arrow-${c}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={color} />
          </marker>
        ))}
      </defs>
      {marks.map((m) => {
        const p = pm.get(m.productId);
        const color = p ? CATEGORY_COLOR[p.category] : '#fff';
        const on = sel === m.id;
        const label = showLabels ? qtyText(m, p) : '';
        const lp = m.kind === 'vetor' && m.b ? mid(m.a, m.b) : m.a;
        const lr = m.kind === 'area' ? (m.r ?? 20) : 7 * k;
        return (
          <g key={m.id} className={`mark ${on ? 'on' : ''}`}>
            {m.kind === 'area' && (
              <circle cx={m.a.x} cy={m.a.y} r={m.r ?? 20} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={(on ? 2.2 : 1.4) * k} strokeDasharray={`${5 * k} ${3 * k}`} pointerEvents="none" />
            )}
            {m.kind === 'vetor' && m.b && (
              <line x1={m.a.x} y1={m.a.y} x2={m.b.x} y2={m.b.y} stroke={color} strokeWidth={(on ? 3.4 : 2.6) * k} markerEnd={`url(#arrow-${p?.category ?? 'outro'})`} pointerEvents="none" />
            )}
            {label && (
              <text x={lp.x + lr + 4 * k} y={lp.y + 4 * k} fontSize={11.5 * k} fill={color} className="svg-tag" style={{ strokeWidth: 3 * k }} pointerEvents="none">
                {label}
              </text>
            )}
            {m.kind === 'ponto' ? (
              <Handle p={m.a} k={k} size={on ? 6 : 4.8} color={color} selected={on} onSelect={onSelect ? () => onSelect(m.id) : undefined} onChange={onMove ? (a) => onMove(m.id, { a }) : undefined} onDone={onMove ? () => onMove(m.id, {}, true) : undefined} />
            ) : (
              <>
                <Handle p={m.a} k={k} size={on ? 5 : 3.6} color={color} selected={on} onSelect={onSelect ? () => onSelect(m.id) : undefined} onChange={onMove ? (a) => onMove(m.id, m.kind === 'vetor' && m.b ? { a, b: { x: m.b.x + a.x - m.a.x, y: m.b.y + a.y - m.a.y } } : { a }) : undefined} onDone={onMove ? () => onMove(m.id, {}, true) : undefined} />
                {on && onMove && m.kind === 'vetor' && m.b && <Handle p={m.b} k={k} size={4} color="#fff" onChange={(b) => onMove(m.id, { b })} onDone={() => onMove(m.id, {}, true)} />}
                {on && onMove && m.kind === 'area' && <Handle p={{ x: m.a.x + (m.r ?? 20), y: m.a.y }} k={k} size={4} color="#fff" onChange={(q) => onMove(m.id, { r: Math.max(6, dist(q, m.a)) })} onDone={() => onMove(m.id, {}, true)} />}
              </>
            )}
          </g>
        );
      })}
    </>
  );
}

export function PlanoTab() {
  const d = useSession();
  const stored = useLive(async () => (await get('plans', d.session.id)) ?? null, [d.session.id]);
  if (stored === undefined && !d.photos.length) return <div className="tab-pad"><MissingPhoto d={d} poses={['frontal']} what="O planejamento é desenhado sobre a foto frontal (ou outra que você escolher)." /></div>;
  if (stored === undefined) return <div className="tab-pad" />;
  return <PlanEditor initial={stored ?? emptyPlan(d.session.id, d.patient.id)} />;
}

function PlanEditor({ initial }: { initial: Plan }) {
  const d = useSession();
  const settings = useSettings();
  const [plan, setPlan] = useState<Plan>(initial);
  const photo: Photo | undefined = d.photos.find((p) => p.id === plan.photoId) ?? d.photo('frontal') ?? d.photos[0];
  const lm = useLandmarks(photo);
  const url = useObjectURL(photo?.blob);
  const [tool, setTool] = useState<Tool>('ponto');
  const [productId, setProductId] = useState(settings.products[0]?.id ?? '');
  const product = settings.products.find((p) => p.id === productId) ?? settings.products[0];
  const [qty, setQty] = useState(DEFAULT_QTY[product?.category ?? 'toxina']);
  const [stage, setStage] = useState(1);
  const [mirror, setMirror] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [draft, setDraft] = useState<Mark | null>(null);

  // grava com atraso curto (sem recarregar as outras telas a cada arraste)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(plan);
  latest.current = plan;
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => put('plans', { ...latest.current, updatedAt: Date.now() }, true), 350);
  }, [plan]);
  useEffect(() => () => {
    clearTimeout(timer.current);
    put('plans', { ...latest.current, updatedAt: Date.now() }, true);
  }, []);

  // troca de produto já ajusta a quantidade padrão no mesmo clique (sem esperar outro render)
  const chooseProduct = (id: string) => {
    setProductId(id);
    const np = settings.products.find((p) => p.id === id);
    if (np) setQty(DEFAULT_QTY[np.category]);
  };

  const update = (fn: (p: Plan) => Plan) => setPlan((p) => fn(p));
  const marks = plan.marks;
  const selected = marks.find((m) => m.id === sel) ?? null;

  const regionOf = (p: Pt, l: Landmarks | null) => regionLabel(regionAt(p, l));

  const addMark = (m: Omit<Mark, 'id' | 'region'>) => {
    const id = uid();
    const mk: Mark = { ...m, id, region: regionOf(m.a, lm) };
    const out = [mk];
    if (mirror && lm) {
      const [la, lb] = midlineOf(lm);
      const ra = reflect(m.a, la, lb);
      // não espelha se a marcação está praticamente na linha média
      if (dist(ra, m.a) > dist(lm.p(468), lm.p(473)) * 0.12) {
        const pid = uid();
        mk.pair = pid;
        out.push({ ...m, id: pid, pair: id, a: ra, b: m.b ? reflect(m.b, la, lb) : undefined, region: regionOf(ra, lm) });
      }
    }
    update((p) => ({ ...p, marks: [...p.marks, ...out] }));
    setSel(id);
  };

  const patchMark = (id: string, patch: Partial<Mark>, withPair = true) => {
    update((p) => {
      const m = p.marks.find((x) => x.id === id);
      if (!m) return p;
      const nm: Mark = { ...m, ...patch };
      if (patch.a) nm.region = regionOf(nm.a, lm);
      let pairPatch: Partial<Mark> | null = null;
      if (withPair && m.pair && lm) {
        const [la, lb] = midlineOf(lm);
        pairPatch = {};
        if (patch.a) pairPatch.a = reflect(nm.a, la, lb);
        if (patch.b && nm.b) pairPatch.b = reflect(nm.b, la, lb);
        for (const k of ['qty', 'productId', 'stage', 'r', 'note'] as const) if (k in patch) (pairPatch as Record<string, unknown>)[k] = patch[k];
      }
      return {
        ...p,
        marks: p.marks.map((x) => {
          if (x.id === id) return nm;
          if (pairPatch && x.id === m.pair) {
            const pm = { ...x, ...pairPatch };
            if (pairPatch.a) pm.region = regionOf(pm.a, lm);
            return pm;
          }
          return x;
        }),
      };
    });
  };

  const removeMark = (id: string, withPair = true) => {
    update((p) => {
      const m = p.marks.find((x) => x.id === id);
      return {
        ...p,
        marks: p.marks.filter((x) => x.id !== id && !(withPair && m?.pair && x.id === m.pair)).map((x) => (x.pair === id ? { ...x, pair: undefined } : x)),
      };
    });
    setSel(null);
  };

  const onPointer = (ev: StagePointer) => {
    if (tool === 'selecionar') {
      if (ev.type === 'down') setSel(null);
      return;
    }
    if (!product) return;
    if (tool === 'ponto') {
      if (ev.type === 'down') addMark({ kind: 'ponto', productId: product.id, qty, a: ev.p, stage });
      return;
    }
    if (ev.type === 'down') {
      setDraft({ id: 'draft', kind: tool, productId: product.id, qty, a: ev.p, b: ev.p, r: 1, stage, region: '' });
    } else if (ev.type === 'move' && draft) {
      setDraft({ ...draft, b: ev.p, r: dist(draft.a, ev.p) });
    } else if (ev.type === 'up' && draft) {
      const big = dist(draft.a, ev.p) > (photo ? photo.w * 0.012 : 8);
      if (big) addMark({ kind: draft.kind, productId: draft.productId, qty: draft.qty, a: draft.a, b: tool === 'vetor' ? ev.p : undefined, r: tool === 'area' ? dist(draft.a, ev.p) : undefined, stage });
      setDraft(null);
    }
  };

  const sum = useMemo(() => summarize(plan.marks, plan.dental, settings.products, settings.dentalProcs, plan.discount), [plan, settings]);

  if (!photo) return <div className="tab-pad"><MissingPhoto d={d} poses={['frontal']} what="O planejamento é desenhado sobre a foto frontal." /></div>;

  const step = (p?: Product) => (p?.unit === 'U' || p?.unit === 'fio' || p?.unit === 'frasco' || p?.unit === 'sessão' ? 1 : 0.1);

  return (
    <div className="tab-pad">
      <div className="plan-toolbar">
        <Seg
          value={tool}
          onChange={setTool}
          options={[
            { v: 'selecionar', label: 'Selecionar' },
            { v: 'ponto', label: '• Ponto' },
            { v: 'vetor', label: '→ Vetor' },
            { v: 'area', label: '◯ Área' },
          ]}
        />
        <select value={product?.id} onChange={(e) => chooseProduct(e.target.value)} aria-label="Produto">
          {Object.entries(CATEGORY_LABEL).map(([cat, label]) => {
            const ps = settings.products.filter((p) => p.category === cat);
            return ps.length ? (
              <optgroup key={cat} label={label}>
                {ps.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            ) : null;
          })}
        </select>
        <label className="inline">
          <input type="number" inputMode="decimal" min={0} step={step(product)} value={qty} onChange={(e) => setQty(parseNum(e.target.value))} aria-label="Quantidade" />
          {product ? UNIT_LABEL[product.unit] : ''}
        </label>
        <label className="inline">
          Etapa
          <select value={stage} onChange={(e) => setStage(Number(e.target.value))}>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="chip">
          <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} disabled={!lm} />
          Espelhar no outro lado
        </label>
        <PhotoPicker photos={d.photos} value={photo.id} onChange={(id) => update((p) => ({ ...p, photoId: id }))} />
      </div>
      <div className="split">
        <Stage w={photo.w} h={photo.h} src={url} onPointer={onPointer} cursor={tool === 'selecionar' ? 'default' : 'crosshair'} label="Planejamento sobre a foto">
          {(k) => (
            <>
              <MarksLayer
                marks={draft ? [...marks, draft] : marks}
                products={settings.products}
                k={k}
                sel={sel}
                onSelect={(id) => {
                  setSel(id);
                }}
                onMove={(id, patch) => {
                  if (Object.keys(patch).length) patchMark(id, patch);
                }}
              />
            </>
          )}
        </Stage>
        <aside className="side">
          {selected ? (
            <MarkEditor
              mark={selected}
              products={settings.products}
              onChange={(patch, withPair) => patchMark(selected.id, patch, withPair)}
              onDelete={(withPair) => removeMark(selected.id, withPair)}
              onClose={() => setSel(null)}
            />
          ) : (
            <p className="muted small">
              Toque na foto para marcar <b>pontos</b> de aplicação; arraste para desenhar <b>vetores</b> (direção de sustentação) ou <b>áreas</b>. A região é nomeada pela
              malha facial e o lado oposto é marcado junto quando "Espelhar" está ligado.
            </p>
          )}

          <h3 className="side-title">Resumo do plano</h3>
          {sum.products.length === 0 && sum.dental.length === 0 && <p className="muted small">Nenhum item ainda.</p>}
          {sum.products.length > 0 && (
            <table className="sum">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Total</th>
                  <th>Emb.</th>
                  <th>Valor</th>
                </tr>
              </thead>
              <tbody>
                {sum.products.map((l) => (
                  <tr key={l.product.id}>
                    <td>
                      <i className="sw" style={{ background: CATEGORY_COLOR[l.product.category] }} />
                      {l.product.name}
                      <small className="muted"> · {l.points} marc.</small>
                    </td>
                    <td>
                      {nf(l.qty, l.product.unit === 'U' ? 0 : 1)} {UNIT_LABEL[l.product.unit]}
                    </td>
                    <td>{l.packs}</td>
                    <td>{money(l.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <DentalEditor
            items={plan.dental}
            onChange={(dental) => update((p) => ({ ...p, dental }))}
          />
          <div className="totals">
            {sum.byStage.length > 1 &&
              sum.byStage.map((s) => (
                <div key={s.stage}>
                  <span>Etapa {s.stage}</span>
                  <span>{money(s.value)}</span>
                </div>
              ))}
            <div>
              <span>Subtotal</span>
              <span>{money(sum.subtotal)}</span>
            </div>
            <div>
              <span>Desconto</span>
              <input className="money" inputMode="decimal" defaultValue={plan.discount ? (plan.discount / 100).toFixed(2).replace('.', ',') : ''} placeholder="0,00" onBlur={(e) => update((p) => ({ ...p, discount: parseMoney(e.target.value) }))} />
            </div>
            <div className="grand">
              <span>Total</span>
              <span>{money(sum.total)}</span>
            </div>
          </div>
          {settings.products.every((p) => !p.price) && <p className="muted small">Cadastre os valores dos produtos em Configurações para o total aparecer.</p>}
          <Field label="Observações do plano">
            <textarea rows={3} value={plan.notes ?? ''} onChange={(e) => update((p) => ({ ...p, notes: e.target.value }))} placeholder="Ordem das sessões, intervalo entre etapas, cuidados…" />
          </Field>
        </aside>
      </div>
    </div>
  );
}

function MarkEditor({ mark, products, onChange, onDelete, onClose }: { mark: Mark; products: Product[]; onChange: (p: Partial<Mark>, withPair: boolean) => void; onDelete: (withPair: boolean) => void; onClose: () => void }) {
  const [both, setBoth] = useState(true);
  const p = products.find((x) => x.id === mark.productId);
  return (
    <div className="mark-editor">
      <div className="mark-editor-head">
        <b>{mark.kind === 'ponto' ? 'Ponto' : mark.kind === 'vetor' ? 'Vetor' : 'Área'}</b>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
          ×
        </button>
      </div>
      <Field label="Região">
        <input value={mark.region} onChange={(e) => onChange({ region: e.target.value }, false)} />
      </Field>
      <div className="row">
        <Field label="Produto">
          <select value={mark.productId} onChange={(e) => onChange({ productId: e.target.value }, both)}>
            {products.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="row">
        <Field label={`Quantidade (${p ? UNIT_LABEL[p.unit] : ''})`}>
          <input type="number" inputMode="decimal" min={0} step={p?.unit === 'ml' ? 0.1 : 1} value={mark.qty} onChange={(e) => onChange({ qty: parseNum(e.target.value) }, both)} />
        </Field>
        <Field label="Etapa">
          <select value={mark.stage} onChange={(e) => onChange({ stage: Number(e.target.value) }, both)}>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Nota (técnica, plano, agulha/cânula…)">
        <input value={mark.note ?? ''} onChange={(e) => onChange({ note: e.target.value }, false)} />
      </Field>
      {mark.pair && (
        <label className="check">
          <input type="checkbox" checked={both} onChange={(e) => setBoth(e.target.checked)} />
          <span>Alterar o ponto espelhado junto</span>
        </label>
      )}
      <button type="button" className="btn danger small" onClick={() => onDelete(both)}>
        Excluir {mark.pair && both ? 'os dois lados' : ''}
      </button>
    </div>
  );
}

function DentalEditor({ items, onChange }: { items: DentalItem[]; onChange: (d: DentalItem[]) => void }) {
  const settings = useSettings();
  const pm = new Map(settings.dentalProcs.map((p) => [p.id, p]));
  const [procId, setProcId] = useState(settings.dentalProcs[0]?.id ?? '');
  const set = (id: string, patch: Partial<DentalItem>) => onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  return (
    <div className="dental">
      <h3 className="side-title">Odontologia</h3>
      {items.map((i) => {
        const p = pm.get(i.procId);
        return (
          <div key={i.id} className="dental-row">
            <div className="dental-name">
              <b>{p?.name ?? 'Procedimento'}</b>
              <button type="button" className="icon-btn danger" aria-label="Remover" onClick={() => onChange(items.filter((x) => x.id !== i.id))}>
                ×
              </button>
            </div>
            <div className="row">
              <Field label="Dentes / região">
                <input value={i.teeth} placeholder="ex.: 13 a 23" onChange={(e) => set(i.id, { teeth: e.target.value })} />
              </Field>
              <Field label={`Qtd. (${p?.unit ?? ''})`}>
                <input type="number" min={1} step={1} value={i.qty} onChange={(e) => set(i.id, { qty: Math.max(0, parseNum(e.target.value)) })} />
              </Field>
              <Field label="Etapa">
                <select value={i.stage} onChange={(e) => set(i.id, { stage: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="muted small">{money((p?.price ?? 0) * i.qty)}</div>
          </div>
        );
      })}
      <div className="dental-add">
        <select value={procId} onChange={(e) => setProcId(e.target.value)} aria-label="Procedimento odontológico">
          {settings.dentalProcs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn small"
          onClick={() => procId && onChange([...items, { id: uid(), procId, teeth: '', qty: 1, stage: 1 }])}
        >
          + Adicionar
        </button>
      </div>
    </div>
  );
}
