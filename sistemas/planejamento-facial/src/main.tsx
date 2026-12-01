import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);

// funciona offline depois do primeiro acesso (só em produção)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// pede ao navegador para não apagar o banco local sob pressão de espaço
navigator.storage?.persist?.().catch(() => {});
