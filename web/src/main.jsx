import { createRoot } from 'react-dom/client';
import { AppRouter } from './app/router.jsx';
import './styles/index.css';

try {
  const savedTheme = localStorage.getItem('boja-theme');
  if (savedTheme === 'light' || savedTheme === 'dark')
    document.documentElement.dataset.theme = savedTheme;
} catch {
  /* The system theme remains available. */
}

createRoot(document.getElementById('root')).render(<AppRouter />);
