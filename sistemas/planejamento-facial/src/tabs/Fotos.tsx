import { useEffect, useRef, useState } from 'react';
import { del, put, uid } from '../db';
import type { Photo, PoseId } from '../types';
import { POSES, POSE, type PoseInfo } from '../poses';
import { useSession } from '../views/SessionView';
import { Modal, Thumb, confirmDanger } from '../ui/common';
import { canvasToBlob, importPhoto, makeCanvas } from '../lib/image';
import { detectFace } from '../face/detector';
import { Landmarks, yawRatio } from '../face/mesh';

export async function savePhoto(file: Blob, pose: PoseId, sessionId: string, patientId: string): Promise<Photo> {
  const { blob, thumb, w, h } = await importPhoto(file);
  let landmarks: number[] | null = null;
  if (POSE[pose].detect) {
    try {
      landmarks = await detectFace(blob);
    } catch (e) {
      console.error('Falha na malha facial', e);
    }
  }
  const photo: Photo = { id: uid(), sessionId, patientId, pose, blob, thumb, w, h, createdAt: Date.now(), landmarks };
  await put('photos', photo);
  return photo;
}

export function photoWarnings(p: Photo): string[] {
  const out: string[] = [];
  const info = POSE[p.pose];
  if (info.detect && !p.landmarks && !info.profile && p.pose !== 'sorriso-close')
    out.push('Rosto não encontrado: as medidas automáticas não funcionam nesta foto.');
  if (p.landmarks && (p.pose === 'frontal' || p.pose === 'sorriso')) {
    const yaw = yawRatio(new Landmarks(p.landmarks));
    if (Math.abs(yaw) > 0.08) out.push('Rosto um pouco girado: a simetria pode ficar distorcida. Prefira olhar direto para a câmera.');
  }
  return out;
}

export function FotosTab() {
  const d = useSession();
  const [busy, setBusy] = useState<PoseId | null>(null);
  const [camera, setCamera] = useState<PoseInfo | null>(null);
  const [error, setError] = useState('');

  const handle = async (pose: PoseId, file?: Blob | null) => {
    if (!file) return;
    setBusy(pose);
    setError('');
    try {
      const old = d.photo(pose);
      await savePhoto(file, pose, d.session.id, d.patient.id);
      if (old) await del('photos', old.id);
    } catch (e) {
      setError(`Não foi possível abrir a foto (${(e as Error).message}).`);
    } finally {
      setBusy(null);
    }
  };

  const groups = ['Análise', 'Expressões', 'Odontologia'] as const;
  return (
    <div className="tab-pad">
      <div className="tab-intro">
        <p>
          Tire as fotos com <b>fundo neutro, luz frontal difusa e a mesma distância</b> em todas as avaliações — é isso que deixa as medidas, a pele e a
          comparação antes/depois confiáveis. As fotos ficam só neste aparelho.
        </p>
      </div>
      {error && <div className="alert">{error}</div>}
      {groups.map((g) => (
        <section key={g} className="pose-group">
          <h3>{g}</h3>
          <div className="pose-grid">
            {POSES.filter((p) => p.group === g).map((pose) => {
              const ph = d.photo(pose.id);
              const warns = ph ? photoWarnings(ph) : [];
              return (
                <div key={pose.id} className={`pose-slot ${ph ? 'has' : ''}`} data-pose={pose.id}>
                  <div className="pose-img">
                    {ph ? <Thumb photo={ph} alt={pose.label} /> : <PoseGhost pose={pose} />}
                    {busy === pose.id && <div className="busy">Analisando…</div>}
                  </div>
                  <div className="pose-info">
                    <b>{pose.label}</b>
                    <small className="muted">{pose.tip}</small>
                    {ph && pose.detect && ph.landmarks && <small className="ok-text">✓ malha facial detectada</small>}
                    {warns.map((w) => (
                      <small key={w} className="warn-text">
                        {w}
                      </small>
                    ))}
                  </div>
                  <div className="pose-actions">
                    <button type="button" className="btn small" onClick={() => setCamera(pose)} disabled={!!busy}>
                      Câmera
                    </button>
                    <label className={`btn small ${busy ? 'disabled' : ''}`}>
                      {ph ? 'Trocar' : 'Arquivo'}
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={!!busy}
                        onChange={(e) => {
                          handle(pose.id, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {ph && (
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Excluir foto"
                        onClick={() => confirmDanger(`Excluir a foto "${pose.label}"?`) && del('photos', ph.id)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      {camera && (
        <CameraModal
          pose={camera}
          onClose={() => setCamera(null)}
          onShot={(b) => {
            const p = camera.id;
            setCamera(null);
            handle(p, b);
          }}
        />
      )}
    </div>
  );
}

function PoseGhost({ pose }: { pose: PoseInfo }) {
  const side = pose.profile === 'left' ? -1 : 1;
  return (
    <svg viewBox="0 0 100 120" className="pose-ghost" aria-hidden>
      {pose.profile ? (
        <path
          transform={side < 0 ? 'translate(100,0) scale(-1,1)' : undefined}
          d="M38 18c18-6 34 6 34 26l-2 8 8 12-6 3 2 6-3 3 1 7c-2 6-10 6-16 5l-2 14H28l2-16c-10-8-14-24-10-40 3-14 8-24 18-28z"
        />
      ) : (
        <>
          <ellipse cx="50" cy="56" rx="27" ry="36" />
          <path d="M23 56h54M50 20v72" strokeDasharray="3 3" />
        </>
      )}
    </svg>
  );
}

/** Câmera ao vivo com guia de enquadramento (oval + linha dos olhos). */
function CameraModal({ pose, onClose, onShot }: { pose: PoseInfo; onClose: () => void; onShot: (b: Blob) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('environment');
  const [err, setErr] = useState('');
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let alive = true;
    setErr('');
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false })
      .then((s) => {
        if (!alive) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
      })
      .catch(() => setErr('Não foi possível abrir a câmera. Confira a permissão do navegador ou use "Arquivo".'));
    if (!navigator.mediaDevices) setErr('Câmera indisponível neste navegador. Use "Arquivo".');
    return () => {
      alive = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  const shoot = async () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = makeCanvas(v.videoWidth, v.videoHeight);
    c.getContext('2d')!.drawImage(v, 0, 0);
    onShot(await canvasToBlob(c, 'image/jpeg', 0.95));
  };

  const shootTimed = () => {
    let n = 3;
    setTimer(n);
    const t = setInterval(() => {
      n -= 1;
      setTimer(n);
      if (n <= 0) {
        clearInterval(t);
        shoot();
      }
    }, 1000);
  };

  return (
    <Modal title={`Câmera — ${pose.label}`} onClose={onClose} wide>
      <div className="camera">
        {err ? (
          <div className="alert">{err}</div>
        ) : (
          <div className="camera-view">
            <video ref={video} playsInline muted className={facing === 'user' ? 'mirror' : ''} />
            <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" className="camera-guide" aria-hidden>
              {pose.profile ? (
                <>
                  <line x1="50" y1="5" x2="50" y2="95" />
                  <line x1="20" y1="42" x2="80" y2="42" />
                </>
              ) : (
                <>
                  <ellipse cx="50" cy="50" rx="21" ry="30" />
                  <line x1="22" y1="42" x2="78" y2="42" />
                  <line x1="50" y1="14" x2="50" y2="86" />
                </>
              )}
            </svg>
            {timer > 0 && <div className="countdown">{timer}</div>}
          </div>
        )}
        <p className="muted">{pose.tip} Alinhe os olhos na linha horizontal e o nariz na vertical.</p>
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}>
            Trocar câmera
          </button>
          <button type="button" className="btn" onClick={shootTimed} disabled={!!err || timer > 0}>
            3 s
          </button>
          <button type="button" className="btn primary" onClick={shoot} disabled={!!err || timer > 0}>
            Fotografar
          </button>
        </div>
      </div>
    </Modal>
  );
}
