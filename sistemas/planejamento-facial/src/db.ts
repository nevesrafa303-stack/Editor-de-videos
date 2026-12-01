// Banco local (IndexedDB). Nada sai do aparelho: fotos e prontuário ficam no navegador
// de quem usa. Backup é exportado em arquivo criptografado (ver backup.ts).
import { useEffect, useState } from 'react';
import type { Patient, Photo, Plan, Session, Settings, Sim } from './types';
import { defaultSettings } from './plan/catalog';

const DB_NAME = 'planejamento-facial';
const DB_VERSION = 1;

export type StoreName = 'patients' | 'sessions' | 'photos' | 'plans' | 'sims' | 'settings';
type Row = {
  patients: Patient;
  sessions: Session;
  photos: Photo;
  plans: Plan;
  sims: Sim;
  settings: Settings;
};

let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('patients', { keyPath: 'id' });
      db.createObjectStore('sessions', { keyPath: 'id' }).createIndex('patientId', 'patientId');
      const ph = db.createObjectStore('photos', { keyPath: 'id' });
      ph.createIndex('sessionId', 'sessionId');
      ph.createIndex('patientId', 'patientId');
      db.createObjectStore('plans', { keyPath: 'sessionId' }).createIndex('patientId', 'patientId');
      const sm = db.createObjectStore('sims', { keyPath: 'id' });
      sm.createIndex('sessionId', 'sessionId');
      sm.createIndex('patientId', 'patientId');
      db.createObjectStore('settings', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const listeners = new Set<() => void>();
function changed() {
  for (const l of listeners) l();
}
/** Avisa as telas que o banco mudou (depois de gravações em lote com `silent`). */
export const notifyChange = changed;

export async function get<S extends StoreName>(store: S, key: string): Promise<Row[S] | undefined> {
  const db = await open();
  return wrap(db.transaction(store).objectStore(store).get(key)) as Promise<Row[S] | undefined>;
}

export async function all<S extends StoreName>(store: S): Promise<Row[S][]> {
  const db = await open();
  return wrap(db.transaction(store).objectStore(store).getAll()) as Promise<Row[S][]>;
}

export async function byIndex<S extends StoreName>(store: S, index: string, key: string): Promise<Row[S][]> {
  const db = await open();
  return wrap(db.transaction(store).objectStore(store).index(index).getAll(key)) as Promise<Row[S][]>;
}

export async function put<S extends StoreName>(store: S, value: Row[S], silent = false): Promise<void> {
  const db = await open();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(value);
  await done(tx);
  if (!silent) changed();
}

export async function del(store: StoreName, key: string): Promise<void> {
  const db = await open();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).delete(key);
  await done(tx);
  changed();
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Apaga o paciente e tudo que é dele (avaliações, fotos, planos, simulações). */
export async function deletePatient(id: string): Promise<void> {
  const db = await open();
  const stores: StoreName[] = ['patients', 'sessions', 'photos', 'plans', 'sims'];
  const tx = db.transaction(stores, 'readwrite');
  tx.objectStore('patients').delete(id);
  for (const s of ['sessions', 'photos', 'plans', 'sims'] as const) {
    const st = tx.objectStore(s);
    const req = st.index('patientId').getAllKeys(id);
    req.onsuccess = () => req.result.forEach((k) => st.delete(k));
  }
  await done(tx);
  changed();
}

export async function deleteSession(id: string): Promise<void> {
  const db = await open();
  const tx = db.transaction(['sessions', 'photos', 'plans', 'sims'], 'readwrite');
  tx.objectStore('sessions').delete(id);
  tx.objectStore('plans').delete(id);
  for (const s of ['photos', 'sims'] as const) {
    const st = tx.objectStore(s);
    const req = st.index('sessionId').getAllKeys(id);
    req.onsuccess = () => req.result.forEach((k) => st.delete(k));
  }
  await done(tx);
  changed();
}

export async function clearAll(): Promise<void> {
  const db = await open();
  const stores: StoreName[] = ['patients', 'sessions', 'photos', 'plans', 'sims', 'settings'];
  const tx = db.transaction(stores, 'readwrite');
  for (const s of stores) tx.objectStore(s).clear();
  await done(tx);
  changed();
}

export async function getSettings(): Promise<Settings> {
  const s = await get('settings', 'settings');
  const d = defaultSettings();
  if (!s) return d;
  return { ...d, ...s, products: s.products ?? d.products, dentalProcs: s.dentalProcs ?? d.dentalProcs };
}

/** Consulta reativa: refaz a leitura sempre que o banco muda. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let alive = true;
    const run = () =>
      query().then(
        (v) => alive && setValue(() => v),
        (e) => console.error(e),
      );
    run();
    listeners.add(run);
    return () => {
      alive = false;
      listeners.delete(run);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

export function uid(): string {
  return crypto.randomUUID();
}
