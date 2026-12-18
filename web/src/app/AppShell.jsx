import { TanyaAiPanel } from '../features/tanya-ai/TanyaAiPanel.jsx';
import { AppErrorBoundary } from './AppErrorBoundary.jsx';
import { LogoutButton } from '../features/auth/LogoutButton.jsx';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from '../shared/ui/Icon.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { PRIMARY_NAV, SECONDARY_NAV } from './navigation.js';

function NavigationLink({ entry, short = false }) {
  return (
    <NavLink to={entry.path} end={entry.path === '/'} aria-label={entry.label}>
      <Icon name={entry.icon} />
      <span>{short ? entry.shortLabel : entry.label}</span>
    </NavLink>
  );
}

export function AppShell() {
  const location = useLocation();
  const page = [...PRIMARY_NAV, ...SECONDARY_NAV].find((entry) => entry.path === location.pathname);
  return (
    <div className="shell">
      <aside className="side">
        <div className="logo">
          <img className="logo-image" src="/boja.png" alt="Boja Bhumi" />
          <div>
            <b>Stock Planner</b>
            <span>Boja Factory</span>
          </div>
        </div>
        <nav id="sideNav" aria-label="Semua menu">
          {PRIMARY_NAV.map((entry) => (
            <NavigationLink key={entry.path} entry={entry} />
          ))}
          <div className="sep" />
          {SECONDARY_NAV.map((entry) => (
            <NavigationLink key={entry.path} entry={entry} />
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="mobile-logo">
            <img className="logo-image" src="/boja.png" alt="Boja Bhumi" />
          </div>
          <div id="crumb">Boja Factory / {page?.label}</div>
          <nav id="topNav" aria-label="Menu utama">
            {PRIMARY_NAV.map((entry) => (
              <NavigationLink key={entry.path} entry={entry} />
            ))}
          </nav>
          <TanyaAiPanel />
          <ThemeToggle />
          <details className="account-menu">
            <summary aria-label="Menu akun">A</summary>
            <nav aria-label="Menu lainnya">
              {SECONDARY_NAV.map((entry) => (
                <NavigationLink key={entry.path} entry={entry} />
              ))}
              <LogoutButton />
            </nav>
          </details>
        </header>
        <main id="page">
          <AppErrorBoundary key={location.pathname}><Outlet /></AppErrorBoundary>
        </main>
      </div>
      <nav id="bottomNav" aria-label="Menu utama seluler">
        {PRIMARY_NAV.map((entry) => (
          <NavigationLink key={entry.path} entry={entry} short />
        ))}
      </nav>
    </div>
  );
}
