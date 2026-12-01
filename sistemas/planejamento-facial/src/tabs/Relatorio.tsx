import { useEffect, useMemo, useState } from 'react';
import { byIndex, get, put, useLive } from '../db';
import type { Photo, Plan, PoseId, Sim } from '../types';
import { useSession } from '../views/SessionView';
import { useSettings } from '../ui/common';
import { useObjectURL } from '../lib/image';
import { age, fmtDate, money, nf } from '../lib/format';
import { POSE } from '../poses';
import { Landmarks } from '../face/mesh';
import { frontalAnalysis, frontalKeypoints, photoScale } from '../analysis/facial';
import { PROFILE_POINTS, profileAnalysis } from '../analysis/profile';
import { SMILE_POINTS, smileAnalysis, smileFrame } from '../analysis/smile';
import type { Measure } from '../analysis/measure';
import { MarksLayer, qtyText } from './Plano';
import { UNIT_LABEL, summarize } from '../plan/summary';
import { CATEGORY_COLOR } from '../plan/catalog';
import { SKIN_LABEL, type SkinKey } from '../analysis/skin';
import { renderSimCanvas } from '../sim/render';

const SECTIONS = [
  ['fotos', 'Fotos'],
  ['facial', 'Análise facial'],
  ['perfil', 'Perfil'],
  ['pele', 'Pele'],
  ['sorriso', 'Sorriso'],
  ['plano', 'Planejamento e valores'],
  ['sim', 'Simulações'],
] as const;
type SectionId = (typeof SECTIONS)[number][0];

export function RelatorioTab() {
  const d = useSession();
  const settings = useSettings();
  const plan = useLive(async () => (await get('plans', d.session.id)) ?? null, [d.session.id]);
  const sims = useLive(() => byIndex('sims', 'sessionId', d.session.id), [d.session.id]);
  const [on, setOn] = useState<Record<SectionId, boolean>>({ fotos: true, facial: true, perfil: true, pele: true, sorriso: true, plano: true, sim: true });
  const [notes, setNotes] = useState(d.session.notes ?? '');
  const logo = useObjectURL(settings.logo);

  useEffect(() => {
    const t = setTimeout(() => {
      if ((d.session.notes ?? '') !== notes) put('sessions', { ...d.session, notes }, true);
      d.session.notes = notes;
    }, 400);
    return () => clearTimeout(t);
  }, [notes]); // eslint-disable-line

  const frontal = d.photo('frontal');
  const facial = useMemo(() => {
    if (!frontal?.landmarks) return null;
    const lm = new Landmarks(frontal.landmarks);
    return frontalAnalysis(frontalKeypoints(lm, frontal.points ?? {}), photoScale(lm, frontal.calib)).measures;
  }, [frontal]);
  const profiles = (['perfil-d', 'perfil-e'] as PoseId[])
    .map((p) => d.photo(p))
    .filter((p): p is Photo => !!p && PROFILE_POINTS.every((k) => p.points?.[k.key]))
    .map((p) => ({ photo: p, measures: profileAnalysis(p.points!, p.calib?.mm ? photoScale(null, p.calib) : null).measures }));
  const smilePhoto = (['sorriso-close', 'sorriso'] as PoseId[]).map((p) => d.photo(p)).find((p) => p?.points?.mid);
  const smile = useMemo(() => {
    if (!smilePhoto || !SMILE_POINTS.every((k) => smilePhoto.points?.[k.key])) return null;
    const lm = smilePhoto.landmarks ? new Landmarks(smilePhoto.landmarks) : null;
    const frame = smileFrame(lm);
    let scale = lm ? photoScale(lm) : null;
    if (smilePhoto.calib?.mm) {
      const w = Math.abs(frame.to(smilePhoto.points!.mid).x - frame.to(smilePhoto.points!.p1211).x);
      if (w > 2) scale = { mmPerPx: smilePhoto.calib.mm / w, source: 'manual' };
    }
    return smileAnalysis(smilePhoto.points!, frame, scale).measures;
  }, [smilePhoto]);
  const sum = plan ? summarize(plan.marks, plan.dental, settings.products, settings.dentalProcs, plan.discount) : null;
  const planPhoto = plan ? (d.photos.find((p) => p.id === plan.photoId) ?? frontal) : undefined;
  const a = age(d.patient.birth, d.session.date);
  const skin = frontal?.skin;

  const avail: Record<SectionId, boolean> = {
    fotos: d.photos.length > 0,
    facial: !!facial,
    perfil: profiles.length > 0,
    pele: !!skin,
    sorriso: !!smile,
    plano: !!plan && (plan.marks.length > 0 || plan.dental.length > 0),
    sim: (sims?.length ?? 0) > 0,
  };
  const show = (s: SectionId) => on[s] && avail[s];

  return (
    <div className="tab-pad report-tab">
      <div className="report-controls no-print">
        <div className="toggles">
          {SECTIONS.map(([id, label]) => (
            <label key={id} className={`chip ${avail[id] ? '' : 'disabled'}`} title={avail[id] ? '' : 'Ainda sem dados nesta avaliação'}>
              <input type="checkbox" checked={on[id] && avail[id]} disabled={!avail[id]} onChange={(e) => setOn((o) => ({ ...o, [id]: e.target.checked }))} />
              {label}
            </label>
          ))}
        </div>
        <button type="button" className="btn primary" onClick={() => window.print()}>
          Imprimir / salvar PDF
        </button>
      </div>

      <article className="report">
        <header className="report-head">
          <div>
            {logo && <img src={logo} alt="" className="report-logo" />}
            <h1>Planejamento facial</h1>
            <p>
              {settings.professional}
              {settings.registry && ` · ${settings.registry}`}
              {settings.clinic && <br />}
              {settings.clinic}
              {settings.city && ` · ${settings.city}`}
              {settings.phone && ` · ${settings.phone}`}
            </p>
          </div>
          <div className="report-patient">
            <b>{d.patient.name}</b>
            {a !== null && <span>{a} anos</span>}
            <span>
              {d.session.title} · {fmtDate(d.session.date)}
            </span>
          </div>
        </header>

        {d.patient.complaint && (
          <section className="report-sec">
            <h2>Queixa principal</h2>
            <p>{d.patient.complaint}</p>
          </section>
        )}

        {show('fotos') && (
          <section className="report-sec">
            <h2>Fotos</h2>
            <div className="report-photos">
              {(['frontal', 'perfil-d', 'perfil-e', 'tq-d', 'tq-e', 'sorriso'] as PoseId[])
                .map((p) => d.photo(p))
                .filter((p): p is Photo => !!p)
                .map((p) => (
                  <ReportPhoto key={p.id} photo={p} caption={POSE[p.pose].label} />
                ))}
            </div>
          </section>
        )}

        {show('facial') && facial && (
          <section className="report-sec">
            <h2>Análise facial frontal</h2>
            <MeasureTable measures={facial} />
          </section>
        )}

        {show('perfil') &&
          profiles.map((p) => (
            <section key={p.photo.id} className="report-sec">
              <h2>Análise de perfil — {POSE[p.photo.pose].label.toLowerCase()}</h2>
              <MeasureTable measures={p.measures} />
            </section>
          ))}

        {show('pele') && skin && (
          <section className="report-sec">
            <h2>Pele (índices indicativos, 0 a 10)</h2>
            <div className="report-skin">
              {(['manchas', 'vermelhidao', 'textura', 'poros', 'rugas'] as SkinKey[]).map((k) => (
                <div key={k}>
                  <span>{SKIN_LABEL[k]}</span>
                  <b>{nf(skin[k], 1)}</b>
                </div>
              ))}
              <div>
                <span>Geral</span>
                <b>{nf(skin.geral, 1)}</b>
              </div>
            </div>
            <p className="report-fine">Índices obtidos de fotografia comum; dependem de luz e câmera. Servem para acompanhar a evolução, não são diagnóstico.</p>
          </section>
        )}

        {show('sorriso') && smile && (
          <section className="report-sec">
            <h2>Análise do sorriso</h2>
            <MeasureTable measures={smile} />
          </section>
        )}

        {show('plano') && plan && sum && (
          <section className="report-sec">
            <h2>Planejamento</h2>
            <div className="report-plan">
              {planPhoto && plan.marks.length > 0 && <PlanPhoto photo={planPhoto} plan={plan} />}
              <div>
                {plan.marks.length > 0 && (
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Região</th>
                        <th>Produto</th>
                        <th>Qtd.</th>
                        <th>Etapa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...plan.marks]
                        .sort((x, y) => x.stage - y.stage || x.region.localeCompare(y.region))
                        .map((m) => {
                          const p = settings.products.find((x) => x.id === m.productId);
                          return (
                            <tr key={m.id}>
                              <td>
                                <i className="sw" style={{ background: p ? CATEGORY_COLOR[p.category] : '#999' }} />
                                {m.region || '—'}
                                {m.kind === 'vetor' ? ' (vetor)' : m.kind === 'area' ? ' (área)' : ''}
                                {m.note && <small> · {m.note}</small>}
                              </td>
                              <td>{p?.name ?? '—'}</td>
                              <td>{qtyText(m, p)}</td>
                              <td>{m.stage}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
            <table className="report-table totals-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Quantidade</th>
                  <th>Valor</th>
                </tr>
              </thead>
              <tbody>
                {sum.products.map((l) => (
                  <tr key={l.product.id}>
                    <td>{l.product.name}</td>
                    <td>
                      {nf(l.qty, l.product.unit === 'U' ? 0 : 1)} {UNIT_LABEL[l.product.unit]} ({l.packs} emb.)
                    </td>
                    <td>{money(l.value)}</td>
                  </tr>
                ))}
                {sum.dental.map((l) => (
                  <tr key={l.item.id}>
                    <td>
                      {l.proc?.name ?? 'Procedimento'}
                      {l.item.teeth && ` — ${l.item.teeth}`}
                    </td>
                    <td>
                      {l.item.qty} {l.proc?.unit ?? ''} · etapa {l.item.stage}
                    </td>
                    <td>{money(l.value)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                {sum.discount > 0 && (
                  <tr>
                    <td colSpan={2}>Desconto</td>
                    <td>− {money(sum.discount)}</td>
                  </tr>
                )}
                <tr className="grand">
                  <td colSpan={2}>Total</td>
                  <td>{money(sum.total)}</td>
                </tr>
              </tfoot>
            </table>
            {sum.byStage.length > 1 && (
              <p className="report-fine">
                Por etapa: {sum.byStage.map((s) => `etapa ${s.stage} ${money(s.value)}`).join(' · ')}
              </p>
            )}
            {plan.notes && <p className="report-notes">{plan.notes}</p>}
          </section>
        )}

        {show('sim') && sims && (
          <section className="report-sec">
            <h2>Simulação</h2>
            {sims.map((s) => {
              const p = d.photos.find((x) => x.id === s.photoId);
              return p ? <SimPair key={s.id} photo={p} sim={s} /> : null;
            })}
            <p className="report-fine">Simulação meramente ilustrativa; o resultado real varia conforme anatomia, produto, técnica e resposta de cada pessoa.</p>
          </section>
        )}

        <section className="report-sec">
          <h2>Observações</h2>
          <textarea className="report-notes-input no-print" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Orientações, cuidados pré e pós, próximos passos…" />
          {notes && <p className="report-notes print-only">{notes}</p>}
        </section>

        <footer className="report-sign">
          <div>
            <span />
            {settings.professional}
            {settings.registry && <small>{settings.registry}</small>}
          </div>
          <div>
            <span />
            {d.patient.name}
            <small>Ciente do planejamento</small>
          </div>
        </footer>
        <p className="report-fine">
          Documento de planejamento individual, para uso da paciente e da profissional. Medidas obtidas de fotografia, com escala estimada; não substituem a
          avaliação clínica presencial.
        </p>
      </article>
    </div>
  );
}

function MeasureTable({ measures }: { measures: Measure[] }) {
  return (
    <table className="report-table">
      <tbody>
        {measures
          .filter((m) => m.group !== 'Qualidade da foto')
          .map((m) => (
            <tr key={m.id} className={m.status}>
              <td>
                <i className={`st ${m.status}`} />
                {m.label}
              </td>
              <td>{m.value}</td>
              <td className="ref">{m.ref}</td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}

function ReportPhoto({ photo, caption }: { photo: Photo; caption: string }) {
  const url = useObjectURL(photo.blob);
  return (
    <figure>
      {url && <img src={url} alt={caption} />}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function PlanPhoto({ photo, plan }: { photo: Photo; plan: Plan }) {
  const settings = useSettings();
  const url = useObjectURL(photo.blob);
  const k = photo.w / 330;
  return (
    <div className="report-planphoto">
      {url && <img src={url} alt="Mapa do planejamento" />}
      <svg viewBox={`0 0 ${photo.w} ${photo.h}`}>
        <MarksLayer marks={plan.marks} products={settings.products} k={k} />
      </svg>
    </div>
  );
}

function SimPair({ photo, sim }: { photo: Photo; sim: Sim }) {
  const url = useObjectURL(photo.blob);
  const [after, setAfter] = useState('');
  useEffect(() => {
    let alive = true;
    renderSimCanvas(photo, sim).then((c) => alive && setAfter(c.toDataURL('image/jpeg', 0.9)));
    return () => {
      alive = false;
    };
  }, [photo, sim]);
  return (
    <div className="report-sim">
      <figure>
        {url && <img src={url} alt="Antes" />}
        <figcaption>Antes</figcaption>
      </figure>
      <figure>
        {after && <img src={after} alt={sim.name} />}
        <figcaption>{sim.name}</figcaption>
      </figure>
    </div>
  );
}
