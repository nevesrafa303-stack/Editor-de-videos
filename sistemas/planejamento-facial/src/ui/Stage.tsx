// "Palco": mostra a foto (ou um canvas) com uma camada SVG em coordenadas da imagem.
// Pontos arrastáveis, zoom e eventos de ponteiro já convertidos para px da imagem.
import { type ReactNode, type PointerEvent as RPE, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Pt } from '../types';

export interface StagePointer {
  type: 'down' | 'move' | 'up';
  p: Pt;
  e: RPE<SVGSVGElement>;
}

interface Props {
  w: number;
  h: number;
  src?: string;
  /** canvas a mostrar no lugar da imagem (simulação, mapas) */
  canvas?: HTMLCanvasElement | null;
  /** camadas HTML extras entre a imagem e o SVG (ocupam 100%) */
  layers?: ReactNode;
  children?: (k: number) => ReactNode;
  onPointer?: (ev: StagePointer) => void;
  cursor?: string;
  className?: string;
  toolbar?: ReactNode;
  label?: string;
  /** região (px da imagem) para enquadrar ao abrir, ex.: a boca na análise do sorriso */
  focus?: { x: number; y: number; w: number; h: number } | null;
}

export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number): Pt {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

export function Stage({ w, h, src, canvas, layers, children, onPointer, cursor, className, toolbar, label, focus }: Props) {
  const outer = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 600, h: 600 });
  const [zoom, setZoom] = useState(1);
  const dragging = useRef(false);

  useLayoutEffect(() => {
    const el = outer.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = holder.current;
    if (!el || !canvas) return;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    el.replaceChildren(canvas);
  }, [canvas]);

  const fit = Math.max(50, Math.min(box.w, (box.h * w) / h));
  const dw = fit * zoom;
  const dh = (dw * h) / w;
  const k = w / dw; // px da imagem por px da tela

  // enquadramento inicial
  const focused = useRef(false);
  useEffect(() => {
    if (!focus || focused.current || box.w < 100) return;
    focused.current = true;
    const s = fit / w; // px da tela por px da imagem com zoom 1
    const z = Math.max(1, Math.min(6, 0.85 * Math.min(box.w / (focus.w * s), box.h / (focus.h * s))));
    setZoom(z);
    requestAnimationFrame(() => {
      const el = outer.current;
      if (!el) return;
      const inner = el.firstElementChild as HTMLElement;
      const sx = inner.offsetLeft + (focus.x + focus.w / 2) * s * z - el.clientWidth / 2;
      const sy = inner.offsetTop + (focus.y + focus.h / 2) * s * z - el.clientHeight / 2;
      el.scrollTo({ left: Math.max(0, sx), top: Math.max(0, sy) });
    });
  }, [focus, box.w, box.h, fit, w]);

  const send = (type: StagePointer['type'], e: RPE<SVGSVGElement>) => {
    if (!onPointer) return;
    onPointer({ type, p: svgPoint(e.currentTarget, e.clientX, e.clientY), e });
  };

  return (
    <div className={`stage ${className ?? ''}`}>
      <div className="stage-scroll" ref={outer}>
        <div className="stage-inner" style={{ width: dw, height: dh }}>
          {src && !canvas && <img src={src} alt={label ?? ''} draggable={false} />}
          {canvas && <div ref={holder} className="stage-layer" />}
          {layers}
          <svg
            className="stage-svg"
            viewBox={`0 0 ${w} ${h}`}
            style={{ cursor }}
            onPointerDown={(e) => {
              if (e.button !== 0 && e.pointerType === 'mouse') return;
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              send('down', e);
            }}
            onPointerMove={(e) => send('move', e)}
            onPointerUp={(e) => {
              if (!dragging.current) return;
              dragging.current = false;
              send('up', e);
            }}
            onPointerCancel={(e) => {
              dragging.current = false;
              send('up', e);
            }}
          >
            {children?.(k)}
          </svg>
        </div>
      </div>
      <div className="stage-tools">
        {toolbar}
        <button type="button" className="icon-btn" title="Diminuir zoom" onClick={() => setZoom((z) => Math.max(1, z / 1.5))}>
          −
        </button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button type="button" className="icon-btn" title="Aumentar zoom" onClick={() => setZoom((z) => Math.min(6, z * 1.5))}>
          +
        </button>
      </div>
    </div>
  );
}

interface HandleProps {
  p: Pt;
  k: number;
  label?: string;
  color?: string;
  selected?: boolean;
  warn?: boolean;
  onChange?: (p: Pt) => void;
  onSelect?: () => void;
  onDone?: () => void;
  size?: number;
}

/** Ponto arrastável (toque ou mouse). */
export function Handle({ p, k, label, color = '#fff', selected, warn, onChange, onSelect, onDone, size = 7 }: HandleProps) {
  const off = useRef<Pt | null>(null);
  const r = size * k;
  return (
    <g className="handle">
      <circle
        cx={p.x}
        cy={p.y}
        r={r * 2.4}
        fill="transparent"
        style={{ cursor: onChange ? 'grab' : 'pointer', touchAction: 'none' }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect?.();
          if (!onChange) return;
          const svg = (e.currentTarget as SVGElement).ownerSVGElement!;
          const q = svgPoint(svg, e.clientX, e.clientY);
          off.current = { x: p.x - q.x, y: p.y - q.y };
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!off.current || !onChange) return;
          e.stopPropagation();
          const svg = (e.currentTarget as SVGElement).ownerSVGElement!;
          const q = svgPoint(svg, e.clientX, e.clientY);
          onChange({ x: q.x + off.current.x, y: q.y + off.current.y });
        }}
        onPointerUp={(e) => {
          if (!off.current) return;
          e.stopPropagation();
          off.current = null;
          onDone?.();
        }}
      />
      <circle
        cx={p.x}
        cy={p.y}
        r={selected ? r * 1.35 : r}
        fill={warn ? '#f3b25b' : color}
        stroke="#000"
        strokeOpacity={0.6}
        strokeWidth={1.2 * k}
        pointerEvents="none"
      />
      {selected && <circle cx={p.x} cy={p.y} r={r * 2.3} fill="none" stroke={color} strokeWidth={1.4 * k} pointerEvents="none" />}
      {label && (
        <text x={p.x + r * 1.8} y={p.y - r * 1.4} fontSize={12 * k} className="handle-label" pointerEvents="none">
          {label}
        </text>
      )}
    </g>
  );
}

export function Line({ a, b, k, color = '#fff', dash, width = 1.5, opacity = 0.9 }: { a: Pt; b: Pt; k: number; color?: string; dash?: boolean; width?: number; opacity?: number }) {
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      stroke={color}
      strokeWidth={width * k}
      strokeOpacity={opacity}
      strokeDasharray={dash ? `${6 * k} ${5 * k}` : undefined}
      pointerEvents="none"
    />
  );
}

export function Tag({ p, k, text, color = '#fff', anchor = 'start', bg = true }: { p: Pt; k: number; text: string; color?: string; anchor?: 'start' | 'middle' | 'end'; bg?: boolean }) {
  return (
    <text
      x={p.x}
      y={p.y}
      fontSize={12.5 * k}
      fill={color}
      textAnchor={anchor}
      className={bg ? 'svg-tag' : undefined}
      style={{ strokeWidth: 3.2 * k }}
      pointerEvents="none"
    >
      {text}
    </text>
  );
}
