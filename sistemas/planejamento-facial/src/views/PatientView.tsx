import { useState } from 'react';
import { byIndex, deletePatient, deleteSession, get, put, uid, useLive } from '../db';
import type { Session } from '../types';
import { Empty, Field, Modal, Thumb, confirmDanger, go } from '../ui/common';
import { PatientForm } from './PatientForm';
import { age, fmtDate, today } from '../lib/format';

export function PatientView({ id }: { id: string }) {
  const patient = useLive(async () => (await get('patients', id)) ?? null, [id]);
  const sessions = useLive(() => byIndex('sessions', 'patientId', id), [id]);
  const photos = useLive(() => byIndex('photos', 'patientId', id), [id]);
  const [editing, setEditing] = useState(false);
  const [newSession, setNewSession] = useState(false);

  if (patient === undefined) return <div className="page" />;
  if (!patient)
    return (
      <div className="page">
        <Empty title="Paciente não encontrado">
          <a href="#/">Voltar</a>
        </Empty>
      </div>
    );

  const list = [...(sessions ?? [])].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const a = age(patient.birth);

  const createSession = async (s: Pick<Session, 'date' | 'title'>) => {
    const sid = uid();
    await put('sessions', { id: sid, patientId: id, date: s.date, title: s.title, createdAt: Date.now() });
    await put('patients', { ...patient, updatedAt: Date.now() });
    go(`/s/${sid}/fotos`);
  };

  return (
    <div className="page">
      <a href="#/" className="back">
        ← Pacientes
      </a>
      <div className="page-head">
        <div>
          <h1>
            {patient.name} {a !== null && <span className="muted">({a})</span>}
          </h1>
          <p className="muted">
            {[patient.phone, patient.email].filter(Boolean).join(' · ') || 'Sem contato cadastrado'}
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setEditing(true)}>
            Editar
          </button>
          <button type="button" className="btn primary" onClick={() => setNewSession(true)}>
            + Nova avaliação
          </button>
        </div>
      </div>

      <div className="cards-2">
        <div className="card">
          <h3>Queixa principal</h3>
          <p>{patient.complaint || <span className="muted">—</span>}</p>
          <h3>Histórico de saúde</h3>
          <p>{patient.history || <span className="muted">—</span>}</p>
        </div>
        <div className="card">
          <h3>LGPD e imagem</h3>
          <p className={patient.consentData ? 'ok-text' : 'warn-text'}>
            {patient.consentData ? `Consentimento de dados em ${fmtDate(patient.consentData)}` : 'Sem consentimento de dados registrado'}
          </p>
          <p className={patient.consentImage ? 'ok-text' : 'warn-text'}>
            {patient.consentImage ? `Uso de imagem autorizado em ${fmtDate(patient.consentImage)}` : 'Sem autorização de uso de imagem'}
          </p>
        </div>
      </div>

      <h2 className="section-title">Avaliações</h2>
      {list.length === 0 && (
        <Empty title="Nenhuma avaliação">
          <p>Crie a primeira avaliação para tirar as fotos e montar o planejamento.</p>
        </Empty>
      )}
      <div className="session-list">
        {list.map((s) => {
          const ph = (photos ?? []).filter((p) => p.sessionId === s.id);
          const front = ph.find((p) => p.pose === 'frontal') ?? ph[0];
          return (
            <div key={s.id} className="session-card">
              <a href={`#/s/${s.id}/fotos`} className="session-link">
                <Thumb photo={front} className="session-thumb" />
                <div>
                  <b>{s.title || 'Avaliação'}</b>
                  <small className="muted">
                    {fmtDate(s.date)} · {ph.length} foto{ph.length === 1 ? '' : 's'}
                  </small>
                </div>
              </a>
              <button
                type="button"
                className="icon-btn danger"
                title="Excluir avaliação"
                onClick={() => {
                  if (confirmDanger(`Excluir a avaliação de ${fmtDate(s.date)} com fotos, plano e simulações?`)) deleteSession(s.id);
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>

      <div className="danger-zone">
        <button
          type="button"
          className="btn danger"
          onClick={async () => {
            if (confirmDanger(`Excluir ${patient.name} e todas as avaliações, fotos e planos? Não dá para desfazer.`)) {
              await deletePatient(id);
              go('/');
            }
          }}
        >
          Excluir paciente
        </button>
      </div>

      {editing && (
        <PatientForm
          initial={patient}
          onCancel={() => setEditing(false)}
          onSave={async (p) => {
            await put('patients', { ...patient, ...p, updatedAt: Date.now() });
            setEditing(false);
          }}
        />
      )}
      {newSession && <NewSession first={list.length === 0} onCancel={() => setNewSession(false)} onSave={createSession} />}
    </div>
  );
}

function NewSession({ first, onSave, onCancel }: { first: boolean; onSave: (s: { date: string; title: string }) => void; onCancel: () => void }) {
  const [date, setDate] = useState(today());
  const [title, setTitle] = useState(first ? 'Avaliação inicial' : 'Retorno');
  return (
    <Modal title="Nova avaliação" onClose={onCancel}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ date, title: title.trim() || 'Avaliação' });
        }}
      >
        <div className="row">
          <Field label="Data">
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Título">
            <input value={title} onChange={(e) => setTitle(e.target.value)} list="session-titles" />
            <datalist id="session-titles">
              <option value="Avaliação inicial" />
              <option value="Retorno" />
              <option value="Pós-procedimento (15 dias)" />
              <option value="Controle (6 meses)" />
            </datalist>
          </Field>
        </div>
        <div className="form-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn primary">
            Criar e tirar fotos
          </button>
        </div>
      </form>
    </Modal>
  );
}
