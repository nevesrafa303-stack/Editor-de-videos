import { useState } from 'react';
import type { Patient } from '../types';
import { Field, Modal } from '../ui/common';
import { today } from '../lib/format';

type Data = Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>;

export function PatientForm({ initial, onSave, onCancel }: { initial?: Patient; onSave: (p: Data) => void; onCancel: () => void }) {
  const [p, setP] = useState<Data>({
    name: initial?.name ?? '',
    birth: initial?.birth ?? '',
    sex: initial?.sex ?? '',
    phone: initial?.phone ?? '',
    email: initial?.email ?? '',
    complaint: initial?.complaint ?? '',
    history: initial?.history ?? '',
    notes: initial?.notes ?? '',
    consentData: initial?.consentData ?? '',
    consentImage: initial?.consentImage ?? '',
  });
  const set = (k: keyof Data) => (e: { target: { value: string } }) => setP((o) => ({ ...o, [k]: e.target.value }));
  const toggle = (k: 'consentData' | 'consentImage') => (e: { target: { checked: boolean } }) =>
    setP((o) => ({ ...o, [k]: e.target.checked ? o[k] || today() : '' }));

  return (
    <Modal title={initial ? 'Editar paciente' : 'Novo paciente'} onClose={onCancel}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!p.name.trim()) return;
          onSave({ ...p, name: p.name.trim() });
        }}
      >
        <Field label="Nome completo">
          <input required autoFocus value={p.name} onChange={set('name')} autoComplete="off" />
        </Field>
        <div className="row">
          <Field label="Nascimento">
            <input type="date" value={p.birth} onChange={set('birth')} />
          </Field>
          <Field label="Sexo">
            <select value={p.sex} onChange={set('sex')}>
              <option value="">—</option>
              <option value="F">Feminino</option>
              <option value="M">Masculino</option>
            </select>
          </Field>
        </div>
        <div className="row">
          <Field label="Telefone / WhatsApp">
            <input type="tel" value={p.phone} onChange={set('phone')} autoComplete="off" />
          </Field>
          <Field label="E-mail">
            <input type="email" value={p.email} onChange={set('email')} autoComplete="off" />
          </Field>
        </div>
        <Field label="Queixa principal" hint="O que incomoda a paciente, nas palavras dela.">
          <textarea rows={2} value={p.complaint} onChange={set('complaint')} />
        </Field>
        <Field label="Histórico de saúde" hint="Alergias, medicamentos, procedimentos anteriores, gestação…">
          <textarea rows={2} value={p.history} onChange={set('history')} />
        </Field>
        <div className="consents">
          <label className="check">
            <input type="checkbox" checked={!!p.consentData} onChange={toggle('consentData')} />
            <span>
              Consentimento para tratamento dos dados de saúde (LGPD){p.consentData ? ` — ${p.consentData.split('-').reverse().join('/')}` : ''}
            </span>
          </label>
          <label className="check">
            <input type="checkbox" checked={!!p.consentImage} onChange={toggle('consentImage')} />
            <span>
              Autorização de uso de imagem (fotos clínicas){p.consentImage ? ` — ${p.consentImage.split('-').reverse().join('/')}` : ''}
            </span>
          </label>
        </div>
        <div className="form-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn primary">
            Salvar
          </button>
        </div>
      </form>
    </Modal>
  );
}
