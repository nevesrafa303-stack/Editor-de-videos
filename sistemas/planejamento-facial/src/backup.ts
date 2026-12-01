// Backup criptografado (AES-GCM 256, chave derivada da senha com PBKDF2-SHA256).
// O arquivo tem dados de saúde: sem a senha ele não abre.
import { all, notifyChange, put } from './db';
import type { StoreName } from './db';

const MAGIC = new TextEncoder().encode('PFBK1');
const ITER = 310_000;
const STORES: StoreName[] = ['settings', 'patients', 'sessions', 'photos', 'plans', 'sims'];

async function keyFrom(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITER },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

type Packed = { __blob?: number; __f32?: number; type?: string };

async function pack(): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  const enc = async (v: unknown): Promise<unknown> => {
    if (v instanceof Blob) {
      chunks.push(new Uint8Array(await v.arrayBuffer()));
      return { __blob: chunks.length - 1, type: v.type } satisfies Packed;
    }
    if (v instanceof Float32Array) {
      chunks.push(new Uint8Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)));
      return { __f32: chunks.length - 1 } satisfies Packed;
    }
    if (Array.isArray(v)) return Promise.all(v.map(enc));
    if (v && typeof v === 'object') {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) o[k] = await enc(x);
      return o;
    }
    return v;
  };
  const data: Record<string, unknown> = {};
  for (const s of STORES) data[s] = await enc(await all(s));
  const json = new TextEncoder().encode(JSON.stringify({ v: 1, at: Date.now(), data, sizes: [] as number[] }));
  const sizes = chunks.map((c) => c.byteLength);
  const head = new TextEncoder().encode(JSON.stringify(sizes));
  const total = 8 + json.byteLength + head.byteLength + sizes.reduce((a, b) => a + b, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, json.byteLength);
  dv.setUint32(4, head.byteLength);
  out.set(json, 8);
  out.set(head, 8 + json.byteLength);
  let off = 8 + json.byteLength + head.byteLength;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

export async function exportBackup(password: string): Promise<Blob> {
  const plain = await pack();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(password, salt);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain as BufferSource));
  return new Blob([MAGIC, salt, iv, cipher], { type: 'application/octet-stream' });
}

export async function importBackup(file: Blob, password: string): Promise<{ patients: number; photos: number }> {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.byteLength < 40 || !MAGIC.every((b, i) => buf[i] === b)) throw new Error('Arquivo não é um backup deste sistema.');
  const salt = buf.slice(5, 21);
  const iv = buf.slice(21, 33);
  const key = await keyFrom(password, salt);
  let plain: Uint8Array;
  try {
    plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, buf.slice(33)));
  } catch {
    throw new Error('Senha incorreta ou arquivo corrompido.');
  }
  const dv = new DataView(plain.buffer);
  const jl = dv.getUint32(0);
  const hl = dv.getUint32(4);
  const meta = JSON.parse(new TextDecoder().decode(plain.subarray(8, 8 + jl)));
  const sizes: number[] = JSON.parse(new TextDecoder().decode(plain.subarray(8 + jl, 8 + jl + hl)));
  const offsets: number[] = [];
  let off = 8 + jl + hl;
  for (const s of sizes) {
    offsets.push(off);
    off += s;
  }
  const dec = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(dec);
    if (v && typeof v === 'object') {
      const p = v as Packed;
      if (typeof p.__blob === 'number') {
        const b = plain.slice(offsets[p.__blob], offsets[p.__blob] + sizes[p.__blob]);
        return new Blob([b], { type: p.type ?? '' });
      }
      if (typeof p.__f32 === 'number') {
        const b = plain.slice(offsets[p.__f32], offsets[p.__f32] + sizes[p.__f32]);
        return new Float32Array(b.buffer);
      }
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) o[k] = dec(x);
      return o;
    }
    return v;
  };
  const data = dec(meta.data) as Record<string, unknown[]>;
  for (const s of STORES) {
    for (const row of data[s] ?? []) await put(s, row as never, true);
  }
  notifyChange();
  return { patients: data.patients?.length ?? 0, photos: data.photos?.length ?? 0 };
}
