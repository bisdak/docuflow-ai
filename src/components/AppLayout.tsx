import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';

export function AppLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-frame">
        <header className="topbar">
          <p>Document operations</p>
          <button className="profile-button" type="button" aria-label="Account menu">
            KM
          </button>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
