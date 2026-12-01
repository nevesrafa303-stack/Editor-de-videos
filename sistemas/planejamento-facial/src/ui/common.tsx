import { type ReactNode, createContext, useContext, useEffect, useRef } from 'react';
import type { Measure } from '../analysis/measure';
import type { Photo, Settings } from '../types';
import { useObjectURL } from '../lib/image';
import { defaultSettings } from '../plan/catalog';

export const SettingsCtx = createContext<Settings>(defaultSettings());
export const useSettings = () => useContext(SettingsCtx);

export function go(path: string) {
  location.hash = path;
}

export function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className={`modal ${wide ? 'wide' : ''}`} onCancel={onClose} onClose={onClose}>
      <div className="modal-head">
        <h2>{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
          ×
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Thumb({ photo, className, alt }: { photo?: Photo | null; className?: string; alt?: string }) {
  const url = useObjectURL(photo?.thumb);
  if (!url) return <div className={`thumb empty ${className ?? ''}`} />;
  return <img className={`thumb ${className ?? ''}`} src={url} alt={alt ?? ''} />;
}

const STATUS_LABEL = { ok: 'dentro da referência', atencao: 'fora da referência', info: 'informativo' };

export function MeasureList({ measures, compare }: { measures: Measure[]; compare?: Map<string, number> }) {
  const groups = [...new Set(measures.map((m) => m.group))];
  return (
    <div className="measures">
      {groups.map((g) => (
        <section key={g}>
          <h4>{g}</h4>
          {measures
            .filter((m) => m.group === g)
            .map((m) => {
              const prev = compare?.get(m.id);
              return (
                <div key={m.id} className={`measure ${m.status}`}>
                  <div className="measure-top">
                    <span className="dot" title={STATUS_LABEL[m.status]} />
                    <span className="measure-label">{m.label}</span>
                  </div>
                  <div className="measure-value">
                    {m.value}
                    {prev !== undefined && m.num !== undefined && Number.isFinite(prev) && (
                      <span className="prev"> antes: {Math.abs(prev) < 3 ? prev.toFixed(2).replace('.', ',') : prev.toFixed(0)}</span>
                    )}
                  </div>
                  {m.ref && <div className="measure-ref">Referência: {m.ref}</div>}
                  {m.hint && <div className="measure-hint">{m.hint}</div>}
                </div>
              );
            })}
        </section>
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, small }: { value: T; options: { v: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; small?: boolean }) {
  return (
    <div className={`seg ${small ? 'small' : ''}`} role="tablist">
      {options.map((o) => (
        <button key={o.v} type="button" role="tab" aria-selected={value === o.v} className={value === o.v ? 'on' : ''} title={o.title} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <label className="slider">
      <span>
        {label} <b>{fmt ? fmt(value) : value}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function confirmDanger(msg: string): boolean {
  return window.confirm(msg);
}
