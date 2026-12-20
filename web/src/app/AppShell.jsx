import { AiQuestionProvider, useAiQuestion } from '../shared/ui/AiQuestionContext.jsx';
import { TanyaAiPanel } from '../features/tanya-ai/TanyaAiPanel.jsx';
import { AiProductionReview } from './AiProductionReview.jsx';
import { AppErrorBoundary } from './AppErrorBoundary.jsx';
import { LogoutButton } from '../features/auth/LogoutButton.jsx';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from '../shared/ui/Icon.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { PRIMARY_NAV, SECONDARY_NAV } from './navigation.js';

function NavigationLink({ entry, short = false }) {
  return (
    <NavLink to={entry.path} end={entry.path === '/'} aria-label={entry.label} onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}>
      <Icon name={entry.icon} />
      <span>{short ? entry.shortLabel : entry.label}</span>
    </NavLink>
  );
}

function AiProposalHost() {
  const context = useAiQuestion();
  if (!context?.proposal) return null;
  return (
    <AiProductionReview
      key={context.proposal.draftKey}
      proposal={context.proposal}
      onClose={context.clearProposal}
      onSaved={(produksi) => context.markProposalSaved(context.proposal.draftKey, produksi)}
    />
  );
}

export function AppShell() {
  const location = useLocation();
  return (
    <AiQuestionProvider><div className="shell">
      <div className="main">
        <header className="topbar">
          <div className="logo">
            <img className="logo-image" src="/boja.png" alt="Boja Bhumi" />
            <div><b>Stock Planner</b><span>Boja Factory</span></div>
          </div>
          <nav id="topNav" aria-label="Menu utama">
            {PRIMARY_NAV.map((entry) => (
              <NavigationLink key={entry.path} entry={entry} />
            ))}
          </nav>
          <ThemeToggle />
          <TanyaAiPanel />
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
        <main id="page" tabIndex={-1}>
          <AppErrorBoundary key={location.pathname}><Outlet /></AppErrorBoundary>
        </main>
      </div>
      <nav id="bottomNav" aria-label="Menu utama seluler">
        {PRIMARY_NAV.map((entry) => (
          <NavigationLink key={entry.path} entry={entry} short />
        ))}
      </nav>
    </div><AiProposalHost /></AiQuestionProvider>
  );
}
