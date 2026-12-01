import { type ReactNode, createContext, useContext } from 'react';
import { byIndex, get, useLive } from '../db';
import type { Patient, Photo, PoseId, Session } from '../types';
import { Empty } from '../ui/common';
import { age, fmtDate } from '../lib/format';
import { FotosTab } from '../tabs/Fotos';
import { ExpressoesTab } from '../tabs/Expressoes';
import { MedidasTab } from '../tabs/Medidas';
import { PeleTab } from '../tabs/Pele';
import { SorrisoTab } from '../tabs/Sorriso';
import { PlanoTab } from '../tabs/Plano';
import { SimulacaoTab } from '../tabs/Simulacao';
import { CompararTab } from '../tabs/Comparar';
import { RelatorioTab } from '../tabs/Relatorio';

export interface SessionData {
  session: Session;
  patient: Patient;
  photos: Photo[]; // desta avaliação
  allPhotos: Photo[]; // de todas as avaliações do paciente
  sessions: Session[];
  photo: (pose: PoseId) => Photo | undefined;
}

const Ctx = createContext<SessionData | null>(null);
export const useSession = () => useContext(Ctx)!;

const I = (d: string) => (
  <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export const TABS: { id: string; label: string; icon: ReactNode }[] = [
  { id: 'fotos', label: 'Fotos', icon: I('M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z') },
  { id: 'expressoes', label: 'Expressões', icon: I('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5s1.2 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01') },
  { id: 'medidas', label: 'Medidas', icon: I('M3 7h18v10H3zM7 7v4M11 7v6M15 7v4M19 7v6') },
  { id: 'pele', label: 'Pele', icon: I('M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z') },
  { id: 'sorriso', label: 'Sorriso', icon: I('M4 10c2 6 14 6 16 0M7 11.5v2M10 12.5v2.5M14 12.5v2.5M17 11.5v2') },
  { id: 'plano', label: 'Planejamento', icon: I('M12 3c-4 0-6.5 3-6.5 7.5C5.5 16 9 21 12 21s6.5-5 6.5-10.5C18.5 6 16 3 12 3zM9 9h.01M15 9h.01M12 13h.01M9.5 16.5h.01M14.5 16.5h.01') },
  { id: 'simulacao', label: 'Simulação', icon: I('M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4') },
  { id: 'comparar', label: 'Comparar', icon: I('M12 3v18M4 5h5v14H4zM15 5h5v14h-5z') },
  { id: 'relatorio', label: 'Relatório', icon: I('M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4') },
];

export function SessionView({ id, tab }: { id: string; tab: string }) {
  const session = useLive(async () => (await get('sessions', id)) ?? null, [id]);
  const patient = useLive(async () => (session ? ((await get('patients', session.patientId)) ?? null) : null), [session?.patientId]);
  const photos = useLive(() => byIndex('photos', 'sessionId', id), [id]);
  const allPhotos = useLive(async () => (session ? byIndex('photos', 'patientId', session.patientId) : []), [session?.patientId]);
  const sessions = useLive(async () => (session ? byIndex('sessions', 'patientId', session.patientId) : []), [session?.patientId]);

  if (session === undefined || (session && (patient === undefined || !photos || !allPhotos || !sessions))) return <div className="page" />;
  if (!session || !patient)
    return (
      <div className="page">
        <Empty title="Avaliação não encontrada">
          <a href="#/">Voltar</a>
        </Empty>
      </div>
    );

  const latest = (pose: PoseId) =>
    photos!.filter((p) => p.pose === pose).sort((a, b) => b.createdAt - a.createdAt)[0];
  const data: SessionData = { session, patient, photos: photos!, allPhotos: allPhotos!, sessions: sessions!, photo: latest };
  const a = age(patient.birth, session.date);
  const Tab =
    {
      fotos: FotosTab,
      expressoes: ExpressoesTab,
      medidas: MedidasTab,
      pele: PeleTab,
      sorriso: SorrisoTab,
      plano: PlanoTab,
      simulacao: SimulacaoTab,
      comparar: CompararTab,
      relatorio: RelatorioTab,
    }[tab] ?? FotosTab;

  return (
    <Ctx.Provider value={data}>
      <div className="session">
        <div className="session-head no-print">
          <a href={`#/p/${patient.id}`} className="back">
            ← {patient.name}
          </a>
          <h1>
            {patient.name}
            {a !== null && <span> ({a})</span>}
          </h1>
          <div className="session-date">
            {session.title} · {fmtDate(session.date)}
          </div>
          <nav className="tabs" aria-label="Etapas da avaliação">
            {TABS.map((t) => (
              <a key={t.id} href={`#/s/${id}/${t.id}`} className={t.id === tab ? 'on' : ''} aria-current={t.id === tab ? 'page' : undefined}>
                {t.icon}
                <span>{t.label}</span>
              </a>
            ))}
          </nav>
        </div>
        <div className="session-body">
          <Tab key={tab} />
        </div>
      </div>
    </Ctx.Provider>
  );
}
