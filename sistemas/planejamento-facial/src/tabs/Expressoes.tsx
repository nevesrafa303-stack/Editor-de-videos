import { useState } from 'react';
import type { PoseId } from '../types';
import { POSES, POSE } from '../poses';
import { useSession } from '../views/SessionView';
import { useObjectURL } from '../lib/image';
import { Seg } from '../ui/common';
import { MissingPhoto } from './shared';

const EXPR: PoseId[] = ['frontal', 'sorriso', 'testa', 'franzir', 'olhos', 'bico'];

const DICA: Partial<Record<PoseId, string>> = {
  testa: 'Rugas horizontais da testa: músculo frontal. Observe a altura e o formato da sobrancelha ao elevar.',
  franzir: 'Linhas da glabela: corrugadores e prócero. Note o padrão (U, V, ômega, convergente).',
  olhos: 'Pés de galinha: orbicular dos olhos. Veja se as linhas descem para a bochecha.',
  bico: 'Código de barras (orbicular da boca) e mento em "casca de laranja" (mentual).',
  sorriso: 'Linha do sorriso, exposição gengival, sulcos e assimetrias dinâmicas.',
  frontal: 'Repouso: referência para comparar cada expressão.',
};

export function ExpressoesTab() {
  const d = useSession();
  const avail = EXPR.filter((p) => d.photo(p));
  const [cur, setCur] = useState<PoseId>(avail.find((p) => p !== 'frontal') ?? 'frontal');
  const [mode, setMode] = useState<'lado' | 'unica'>('lado');
  if (!avail.length) return <div className="tab-pad"><MissingPhoto d={d} poses={['frontal']} what="Tire a foto neutra e as expressões (elevar sobrancelhas, franzir, apertar os olhos, bico, sorriso)." /></div>;
  const missing = POSES.filter((p) => p.group === 'Expressões' && !d.photo(p.id));
  return (
    <div className="tab-pad">
      <div className="tab-bar">
        <Seg value={cur} onChange={setCur} options={avail.map((p) => ({ v: p, label: p === 'frontal' ? 'Neutra' : POSE[p].label }))} />
        <Seg small value={mode} onChange={setMode} options={[{ v: 'lado', label: 'Lado a lado com a neutra' }, { v: 'unica', label: 'Só a expressão' }]} />
      </div>
      <p className="muted">{DICA[cur]}</p>
      <div className={`expr-view ${mode === 'lado' && cur !== 'frontal' && d.photo('frontal') ? 'two' : ''}`}>
        {mode === 'lado' && cur !== 'frontal' && d.photo('frontal') && <ExprImg pose="frontal" />}
        <ExprImg pose={cur} />
      </div>
      {missing.length > 0 && (
        <p className="muted small">
          Ainda faltam: {missing.map((m) => m.label).join(', ')}. <a href={`#/s/${d.session.id}/fotos`}>Tirar em Fotos</a>
        </p>
      )}
    </div>
  );
}

function ExprImg({ pose }: { pose: PoseId }) {
  const d = useSession();
  const url = useObjectURL(d.photo(pose)?.blob);
  return (
    <figure>
      {url && <img src={url} alt={POSE[pose].label} />}
      <figcaption>{pose === 'frontal' ? 'Neutra' : POSE[pose].label}</figcaption>
    </figure>
  );
}
