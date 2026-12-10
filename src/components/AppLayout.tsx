import type { ReactNode } from 'react';
import { Sidebar, type NavPage } from './Sidebar';

interface AppLayoutProps {
  activePage: NavPage;
  children: ReactNode;
}

export function AppLayout({ activePage, children }: AppLayoutProps) {
  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} />
      <div className="app-frame">
        <header className="topbar">
          <p>Document operations</p>
          <button className="profile-button" type="button" aria-label="Account menu">
            KM
          </button>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
