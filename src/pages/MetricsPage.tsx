import { useEffect, useState } from 'react';
import { documentApi, type DocumentMetrics } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import type { DocumentStatus } from '../types/document';

const statuses: DocumentStatus[] = [
  'uploaded',
  'queued',
  'processing',
  'review_required',
  'approved',
  'rejected',
  'failed',
];

export function MetricsPage() {
  const [metrics, setMetrics] = useState<DocumentMetrics | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    void documentApi
      .getMetrics()
      .then((loadedMetrics) => {
        if (isCurrent) setMetrics(loadedMetrics);
      })
      .catch(() => {
        if (isCurrent) setHasError(true);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  return (
    <>
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1>Metrics</h1>
          <p className="page-description">A summary of the document collection from the API.</p>
        </div>
      </section>
      {hasError ? (
        <p className="table-state error-state" role="alert">
          Could not load document metrics.
        </p>
      ) : !metrics ? (
        <p className="table-state loading-state" role="status">
          Loading metrics…
        </p>
      ) : (
        <>
          <section className="metric-summary-grid" aria-label="Document metrics summary">
            <article className="content-card metric-card">
              <span>Total documents</span>
              <strong>{metrics.totalDocuments}</strong>
            </article>
            <article className="content-card metric-card">
              <span>Approved</span>
              <strong>{metrics.statusCounts.approved}</strong>
            </article>
            <article className="content-card metric-card">
              <span>Needs review</span>
              <strong>{metrics.statusCounts.review_required}</strong>
            </article>
          </section>
          <section className="content-card" aria-labelledby="status-breakdown-heading">
            <div className="card-heading">
              <div>
                <h2 id="status-breakdown-heading">Status breakdown</h2>
                <p>Counts are calculated by the API adapter.</p>
              </div>
            </div>
            <ul className="metrics-status-list">
              {statuses.map((status) => (
                <li key={status}>
                  <StatusBadge status={status} />
                  <span>{metrics.statusCounts[status]}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
