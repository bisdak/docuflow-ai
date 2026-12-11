import { Link, NavLink } from 'react-router';

type NavigationItem = {
  label: string;
  to: string;
  page: 'documents' | 'upload' | 'metrics';
};

const navigationItems: NavigationItem[] = [
  { label: 'Documents', page: 'documents', to: '/documents' },
  { label: 'Upload', page: 'upload', to: '/upload' },
  { label: 'Metrics', page: 'metrics', to: '/metrics' },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <Link className="brand" to="/documents" aria-label="DocuFlow AI home">
        <span className="brand-mark" aria-hidden="true">
          D
        </span>
        <span>
          <strong>DocuFlow</strong>
          <small>DOCUMENT INTELLIGENCE</small>
        </span>
      </Link>
      <p className="nav-caption">WORKSPACE</p>
      <nav aria-label="Primary navigation">
        {navigationItems.map(({ label, page, to }) => (
          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
            key={page}
            to={to}
          >
            <span className={`nav-dot nav-dot-${page}`} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-note">
        <span className="sidebar-note-dot" aria-hidden="true" />
        <span>All systems operational</span>
      </div>
    </aside>
  );
}
