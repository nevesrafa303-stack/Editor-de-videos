import { useEffect, useState } from 'react';
import { getSettings, useLive } from './db';
import { SettingsCtx } from './ui/common';
import { Patients } from './views/Patients';
import { PatientView } from './views/PatientView';
import { SessionView } from './views/SessionView';
import { ConfigView } from './views/ConfigView';
import { defaultSettings } from './plan/catalog';

function useHash() {
  const [h, setH] = useState(location.hash);
  useEffect(() => {
    const on = () => setH(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return h.replace(/^#\/?/, '').split('/').filter(Boolean);
}

export default function App() {
  const loaded = useLive(getSettings, []);
  const settings = loaded ?? defaultSettings();
  const route = useHash();

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', settings.accent || '#c9a27e');
  }, [settings.accent]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route[0], route[1]]);

  let page;
  if (route[0] === 'p' && route[1]) page = <PatientView id={route[1]} />;
  else if (route[0] === 's' && route[1]) page = <SessionView id={route[1]} tab={route[2] ?? 'fotos'} />;
  else if (route[0] === 'config') page = <ConfigView />;
  else page = <Patients />;

  return (
    <SettingsCtx.Provider value={settings}>
      <header className="topbar no-print">
        <a href="#/" className="brand">
          <span className="brand-mark" aria-hidden>
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path d="M12 2.5c-4.2 0-7 3.4-7 8 0 5.6 3.7 11 7 11s7-5.4 7-11c0-4.6-2.8-8-7-8Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M12 3v18M6 9.5h12M7 15h10" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" opacity=".7" />
            </svg>
          </span>
          <span>
            <b>Planejamento Facial</b>
            <small>{settings.professional}</small>
          </span>
        </a>
        <nav>
          <a href="#/" className={!route[0] ? 'on' : ''}>
            Pacientes
          </a>
          <a href="#/config" className={route[0] === 'config' ? 'on' : ''}>
            Configurações
          </a>
        </nav>
      </header>
      <main>{loaded ? page : null}</main>
    </SettingsCtx.Provider>
  );
}
