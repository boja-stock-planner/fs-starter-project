import { createRoot } from 'react-dom/client';
import { AppRouter } from './app/router.jsx';
import { isMockMode } from './dev/mockMode.jsx';
import './styles/index.css';

try {
  const savedTheme = localStorage.getItem('boja-theme');
  if (savedTheme === 'light' || savedTheme === 'dark')
    document.documentElement.dataset.theme = savedTheme;
} catch {
  /* The system theme remains available. */
}

async function startApp() {
  let banner = null;
  if (import.meta.env.DEV && isMockMode({ isDevelopment: import.meta.env.DEV, mockMode: import.meta.env.VITE_MOCK })) {
    const { startMock, MockBanner } = await import('./dev/mock.js');
    await startMock();
    banner = <MockBanner />;
  }
  createRoot(document.getElementById('root')).render(<>{banner}<AppRouter /></>);
}

startApp();
