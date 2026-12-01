import { useRef, useState } from 'react';
import { clearAll, getSettings, put, uid } from '../db';
import type { DentalProc, Product, Settings } from '../types';
import { Field, Modal, confirmDanger, useSettings } from '../ui/common';
import { CATEGORY_LABEL } from '../plan/catalog';
import { money, parseMoney, parseNum, today } from '../lib/format';
import { exportBackup, importBackup } from '../backup';
import { download, importPhoto } from '../lib/image';

const ACCENTS = ['#c9a27e', '#d4a5a5', '#8fb8a8', '#9db4e0', '#c8a878', '#e0b0d5'];

export function ConfigView() {
  // o App só renderiza depois de carregar as configurações, então o valor inicial já é o salvo
  const current = useSettings();
  const [s, setS] = useState<Settings>(current);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = (n: Settings) => {
    setS(n);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => put('settings', n), 300);
  };
  const set = (k: keyof Settings) => (e: { target: { value: string } }) => save({ ...s, [k]: e.target.value });

  const setProduct = (id: string, patch: Partial<Product>) => save({ ...s, products: s.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const setProc = (id: string, patch: Partial<DentalProc>) => save({ ...s, dentalProcs: s.dentalProcs.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  const [backup, setBackup] = useState<'export' | 'import' | null>(null);

  return (
    <div className="page config">
      <h1>Configurações</h1>

      <section className="card">
        <h2>Profissional e clínica</h2>
        <p className="muted small">Aparece no topo do sistema, no relatório e nas imagens exportadas.</p>
        <div className="row">
          <Field label="Nome">
            <input value={s.professional} onChange={set('professional')} />
          </Field>
          <Field label="Registro (CRO / CRM)">
            <input value={s.registry} onChange={set('registry')} placeholder="ex.: CRO-SC 00000" />
          </Field>
        </div>
        <div className="row">
          <Field label="Clínica">
            <input value={s.clinic} onChange={set('clinic')} />
          </Field>
          <Field label="Cidade">
            <input value={s.city} onChange={set('city')} />
          </Field>
          <Field label="Telefone">
            <input value={s.phone} onChange={set('phone')} />
          </Field>
        </div>
        <div className="row">
          <Field label="Cor de destaque">
            <div className="accents">
              {ACCENTS.map((c) => (
                <button key={c} type="button" className={`accent ${s.accent === c ? 'on' : ''}`} style={{ background: c }} onClick={() => save({ ...s, accent: c })} aria-label={`Cor ${c}`} />
              ))}
              <input type="color" value={s.accent} onChange={set('accent')} aria-label="Outra cor" />
            </div>
          </Field>
          <Field label="Logo (para o relatório)">
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const { blob } = await importPhoto(f);
                save({ ...s, logo: blob });
              }}
            />
          </Field>
        </div>
      </section>

      <section className="card">
        <h2>Produtos de harmonização</h2>
        <p className="muted small">
          Valor = preço cobrado da paciente por embalagem (ex.: frasco de 100 U, seringa de 1 ml). O plano soma as quantidades e arredonda para embalagens
          inteiras em cada etapa.
        </p>
        <div className="table-scroll">
          <table className="edit-table">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Tipo</th>
                <th>Unidade</th>
                <th>Embalagem</th>
                <th>Valor (R$)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {s.products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <input value={p.name} onChange={(e) => setProduct(p.id, { name: e.target.value })} />
                  </td>
                  <td>
                    <select value={p.category} onChange={(e) => setProduct(p.id, { category: e.target.value as Product['category'] })}>
                      {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select value={p.unit} onChange={(e) => setProduct(p.id, { unit: e.target.value as Product['unit'] })}>
                      {['U', 'ml', 'fio', 'frasco', 'sessão'].map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input type="number" inputMode="decimal" min={0} step="0.1" value={p.pack} onChange={(e) => setProduct(p.id, { pack: parseNum(e.target.value) })} className="num" />
                  </td>
                  <td>
                    <MoneyInput cents={p.price} onChange={(c) => setProduct(p.id, { price: c })} />
                  </td>
                  <td>
                    <button type="button" className="icon-btn danger" aria-label="Remover" onClick={() => confirmDanger(`Remover "${p.name}" do catálogo?`) && save({ ...s, products: s.products.filter((x) => x.id !== p.id) })}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn small" onClick={() => save({ ...s, products: [...s.products, { id: uid(), name: 'Novo produto', category: 'acido', unit: 'ml', pack: 1, price: 0 }] })}>
          + Produto
        </button>
      </section>

      <section className="card">
        <h2>Procedimentos odontológicos</h2>
        <div className="table-scroll">
          <table className="edit-table">
            <thead>
              <tr>
                <th>Procedimento</th>
                <th>Cobrança por</th>
                <th>Valor (R$)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {s.dentalProcs.map((p) => (
                <tr key={p.id}>
                  <td>
                    <input value={p.name} onChange={(e) => setProc(p.id, { name: e.target.value })} />
                  </td>
                  <td>
                    <select value={p.unit} onChange={(e) => setProc(p.id, { unit: e.target.value as DentalProc['unit'] })}>
                      {['dente', 'arcada', 'sessão', 'procedimento'].map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <MoneyInput cents={p.price} onChange={(c) => setProc(p.id, { price: c })} />
                  </td>
                  <td>
                    <button type="button" className="icon-btn danger" aria-label="Remover" onClick={() => confirmDanger(`Remover "${p.name}"?`) && save({ ...s, dentalProcs: s.dentalProcs.filter((x) => x.id !== p.id) })}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn small" onClick={() => save({ ...s, dentalProcs: [...s.dentalProcs, { id: uid(), name: 'Novo procedimento', unit: 'dente', price: 0 }] })}>
          + Procedimento
        </button>
      </section>

      <section className="card">
        <h2>Backup e privacidade</h2>
        <p className="muted small">
          Tudo fica guardado só neste aparelho (no navegador). Se o navegador for limpo ou o aparelho trocado, os dados somem — por isso faça backup com
          frequência. O arquivo de backup sai <b>criptografado com a senha</b> que você escolher; sem ela, ninguém abre.
        </p>
        <div className="row-btns">
          <button type="button" className="btn primary" onClick={() => setBackup('export')}>
            Fazer backup
          </button>
          <button type="button" className="btn" onClick={() => setBackup('import')}>
            Restaurar backup
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={async () => {
              if (confirmDanger('Apagar TODOS os pacientes, fotos, planos e configurações deste aparelho? Faça um backup antes.') && confirmDanger('Tem certeza? Não dá para desfazer.')) {
                await clearAll();
                location.hash = '/';
              }
            }}
          >
            Apagar todos os dados
          </button>
        </div>
      </section>
      {backup && <BackupModal mode={backup} onClose={() => setBackup(null)} onRestored={() => getSettings().then(setS)} />}
    </div>
  );
}

function MoneyInput({ cents, onChange }: { cents: number; onChange: (c: number) => void }) {
  const [v, setV] = useState(cents ? (cents / 100).toFixed(2).replace('.', ',') : '');
  return (
    <input
      className="num"
      inputMode="decimal"
      value={v}
      placeholder="0,00"
      title={money(cents)}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => {
        const c = parseMoney(v);
        onChange(c);
        setV(c ? (c / 100).toFixed(2).replace('.', ',') : '');
      }}
    />
  );
}

function BackupModal({ mode, onClose, onRestored }: { mode: 'export' | 'import'; onClose: () => void; onRestored: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setMsg('');
    if (mode === 'export') {
      if (pw.length < 8) return setMsg('Use uma senha com pelo menos 8 caracteres.');
      if (pw !== pw2) return setMsg('As senhas não conferem.');
    }
    setBusy(true);
    try {
      if (mode === 'export') {
        const blob = await exportBackup(pw);
        download(blob, `backup-planejamento-${today()}.pfbk`);
        setMsg('Backup gerado. Guarde o arquivo e a senha em lugares separados.');
      } else {
        if (!file) return setMsg('Escolha o arquivo de backup.');
        const r = await importBackup(file, pw);
        setMsg(`Restaurado: ${r.patients} paciente(s), ${r.photos} foto(s).`);
        onRestored();
      }
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={mode === 'export' ? 'Fazer backup criptografado' : 'Restaurar backup'} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        {mode === 'import' && (
          <Field label="Arquivo (.pfbk)">
            <input type="file" accept=".pfbk,application/octet-stream" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Field>
        )}
        <Field label="Senha">
          <input type="password" autoComplete={mode === 'export' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        {mode === 'export' && (
          <Field label="Repita a senha">
            <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </Field>
        )}
        {mode === 'import' && <p className="muted small">Pacientes e fotos do backup são somados aos deste aparelho (registros iguais são atualizados).</p>}
        {msg && <div className="note">{msg}</div>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Fechar
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Aguarde…' : mode === 'export' ? 'Gerar arquivo' : 'Restaurar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
