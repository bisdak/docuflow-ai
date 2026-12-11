import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="content-card route-message">
      <p className="eyebrow">PAGE NOT FOUND</p>
      <h1>We couldn’t find that page.</h1>
      <p>Check the address or return to your documents.</p>
      <Link className="back-link" to="/documents">
        Go to documents
      </Link>
    </section>
  );
}
