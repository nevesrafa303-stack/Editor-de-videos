import { useMemo, useState } from 'react';
import { all, put, uid, useLive } from '../db';
import type { Patient, Photo } from '../types';
import { Empty, Thumb, go } from '../ui/common';
import { PatientForm } from './PatientForm';
import { age, fmtDate } from '../lib/format';

export function Patients() {
  const patients = useLive(() => all('patients'), []);
  const sessions = useLive(() => all('sessions'), []);
  const photos = useLive(async () => {
    // só a frontal mais recente de cada paciente (para o avatar)
    const ps = await all('photos');
    const m = new Map<string, Photo>();
    for (const p of ps) {
      if (p.pose !== 'frontal') continue;
      const cur = m.get(p.patientId);
      if (!cur || cur.createdAt < p.createdAt) m.set(p.patientId, p);
    }
    return m;
  }, []);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);

  const list = useMemo(() => {
    const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const t = norm(q.trim());
    return (patients ?? [])
      .filter((p) => !t || norm(p.name).includes(t) || (p.phone ?? '').replace(/\D/g, '').includes(t.replace(/\D/g, '') || '§'))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [patients, q]);

  const lastSession = (pid: string) =>
    (sessions ?? []).filter((s) => s.patientId === pid).sort((a, b) => b.date.localeCompare(a.date))[0];

  const create = async (p: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = Date.now();
    const id = uid();
    await put('patients', { ...p, id, createdAt: now, updatedAt: now });
    setAdding(false);
    go(`/p/${id}`);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Pacientes</h1>
          <p className="muted">Os dados ficam só neste aparelho. Faça backup em Configurações.</p>
        </div>
        <button type="button" className="btn primary" onClick={() => setAdding(true)}>
          + Novo paciente
        </button>
      </div>
      <input className="search" type="search" placeholder="Buscar por nome ou telefone" value={q} onChange={(e) => setQ(e.target.value)} />
      {patients && list.length === 0 && (
        <Empty title={q ? 'Nenhum paciente encontrado' : 'Nenhum paciente ainda'}>
          {!q && <p>Cadastre o primeiro paciente para começar a avaliação: fotos, medidas, pele, sorriso, plano e simulação.</p>}
        </Empty>
      )}
      <div className="patient-grid">
        {list.map((p) => {
          const s = lastSession(p.id);
          const a = age(p.birth);
          return (
            <a key={p.id} href={`#/p/${p.id}`} className="patient-card">
              <Thumb photo={photos?.get(p.id)} className="avatar" />
              <div>
                <b>
                  {p.name}
                  {a !== null && <span className="muted"> ({a})</span>}
                </b>
                <small className="muted">{s ? `Última avaliação: ${fmtDate(s.date)}` : 'Sem avaliação'}</small>
                {p.complaint && <small className="complaint">{p.complaint}</small>}
              </div>
            </a>
          );
        })}
      </div>
      {adding && <PatientForm onCancel={() => setAdding(false)} onSave={create} />}
    </div>
  );
}
