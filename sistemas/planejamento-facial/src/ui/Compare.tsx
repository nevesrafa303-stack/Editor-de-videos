import { type ReactNode, useRef, useState } from 'react';

/** Antes/depois com barra deslizante (toque e arraste em qualquer ponto). */
export function CompareSlider({ before, after, w, h, labels = ['Antes', 'Depois'] }: { before: ReactNode; after: ReactNode; w: number; h: number; labels?: [string, string] }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const move = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={box}
      className="compare"
      style={{ aspectRatio: `${w} / ${h}`, maxWidth: `calc((100vh - 250px) * ${w / h})` }}
      onPointerDown={(e) => {
        drag.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e.clientX);
      }}
      onPointerMove={(e) => drag.current && move(e.clientX)}
      onPointerUp={() => (drag.current = false)}
      onPointerCancel={() => (drag.current = false)}
    >
      <div className="compare-layer">{before}</div>
      <div className="compare-layer" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
        {after}
      </div>
      <div className="compare-bar" style={{ left: `${pos}%` }}>
        <span />
      </div>
      <span className="compare-label left">{labels[0]}</span>
      <span className="compare-label right">{labels[1]}</span>
      <input
        className="sr-only"
        type="range"
        min={0}
        max={100}
        value={Math.round(pos)}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Posição da comparação"
      />
    </div>
  );
}
