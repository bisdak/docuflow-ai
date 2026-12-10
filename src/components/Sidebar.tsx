export type NavPage = 'overview' | 'documents' | 'upload' | 'metrics';

interface SidebarProps {
  activePage: NavPage;
}

const navigationItems: { label: string; page: NavPage; href: string }[] = [
  { label: 'Overview', page: 'overview', href: '/' },
  { label: 'Documents', page: 'documents', href: '/documents' },
  { label: 'Upload', page: 'upload', href: '/upload' },
  { label: 'Metrics', page: 'metrics', href: '/metrics' },
];

export function Sidebar({ activePage }: SidebarProps) {
  return (
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="DocuFlow AI home">
        <span className="brand-mark" aria-hidden="true">
          D
        </span>
        <span>
          <strong>DocuFlow</strong>
          <small>DOCUMENT INTELLIGENCE</small>
        </span>
      </a>
      <p className="nav-caption">WORKSPACE</p>
      <nav aria-label="Primary navigation">
        {navigationItems.map(({ label, page, href }) => (
          <a
            aria-current={activePage === page ? 'page' : undefined}
            className={`nav-link${activePage === page ? ' is-active' : ''}`}
            href={href}
            key={page}
          >
            <span className={`nav-dot nav-dot-${page}`} aria-hidden="true" />
            {label}
          </a>
        ))}
      </nav>
      <div className="sidebar-note">
        <span className="sidebar-note-dot" aria-hidden="true" />
        <span>All systems operational</span>
      </div>
    </aside>
  );
}
