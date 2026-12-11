import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { documentApi } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import type { Document } from '../types/document';

export function DocumentDetailsPage() {
  const { id } = useParams();
  const [document, setDocument] = useState<Document | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'not-found' | 'error'>(
    'loading',
  );

  useEffect(() => {
    let isCurrent = true;
    void documentApi
      .getDocument(id ?? '')
      .then((loadedDocument) => {
        if (!isCurrent) return;
        setDocument(loadedDocument);
        setLoadState(loadedDocument ? 'loaded' : 'not-found');
      })
      .catch(() => {
        if (!isCurrent) return;
        setLoadState('error');
      });

    return () => {
      isCurrent = false;
    };
  }, [id]);

  if (loadState === 'loading') {
    return (
      <div className="table-state loading-state" role="status" aria-live="polite">
        <span className="loading-spinner" aria-hidden="true" />
        <strong>Loading document</strong>
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <section className="content-card route-message" role="alert">
        <h1>Could not load document.</h1>
        <p>Please return to the documents list and try again.</p>
        <Link className="back-link" to="/documents">
          Back to documents
        </Link>
      </section>
    );
  }

  if (loadState === 'not-found' || !document) {
    return (
      <section className="content-card route-message">
        <h1>Document not found</h1>
        <p>The requested document is not in the local mock data.</p>
        <Link className="back-link" to="/documents">
          Back to documents
        </Link>
      </section>
    );
  }

  return (
    <>
      <Link className="back-link" to="/documents">
        ← Back to documents
      </Link>
      <section className="page-heading detail-page-heading">
        <div>
          <p className="eyebrow">DOCUMENT DETAILS</p>
          <h1>{document.filename}</h1>
          <p className="page-description">
            Uploaded {new Date(document.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="detail-heading-actions">
          <StatusBadge status={document.status} />
          <Link
            className="primary-button review-action-link"
            to={`/documents/${document.id}/review`}
          >
            Review fields
          </Link>
        </div>
      </section>

      <section className="content-card detail-card" aria-labelledby="details-heading">
        <div className="card-heading">
          <div>
            <h2 id="details-heading">File information</h2>
            <p>Metadata from the API response.</p>
          </div>
        </div>
        <dl className="document-metadata">
          <div>
            <dt>Document ID</dt>
            <dd>{document.id}</dd>
          </div>
          <div>
            <dt>File type</dt>
            <dd>{document.mimeType}</dd>
          </div>
          <div>
            <dt>File size</dt>
            <dd>{document.sizeBytes.toLocaleString()} bytes</dd>
          </div>
          <div>
            <dt>Extracted fields</dt>
            <dd>{document.extractedFields.length}</dd>
          </div>
        </dl>
      </section>

      <section className="content-card detail-card" aria-labelledby="fields-heading">
        <div className="card-heading">
          <div>
            <h2 id="fields-heading">Extracted fields</h2>
            <p>Evidence-backed values will appear here after processing.</p>
          </div>
        </div>
        <div className="detail-empty-state">
          {document.extractedFields.length === 0
            ? 'No fields extracted in this mock record.'
            : `${document.extractedFields.length} fields extracted.`}
        </div>
      </section>
    </>
  );
}
