import { useEffect, useState } from 'react';
import './App.css';
import { AppLayout } from './components/AppLayout';
import { DocumentTable } from './components/DocumentTable';
import { UploadForm } from './components/UploadForm';
import { loadMockDocuments } from './data/mockDocuments';
import type { Document, DocumentStatus } from './types/document';

const statusOptions: { value: DocumentStatus; label: string }[] = [
  { value: 'uploaded', label: 'Uploaded' },
  { value: 'queued', label: 'Queued' },
  { value: 'processing', label: 'Processing' },
  { value: 'review_required', label: 'Review required' },
  { value: 'approved', label: 'Approved' },
  { value: 'failed', label: 'Failed' },
];

function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'success' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'all'>('all');
  const [uploadMessage, setUploadMessage] = useState('');

  function handleRetry() {
    setLoadState('loading');
    setLoadError('');
    void loadMockDocuments()
      .then((loadedDocuments) => {
        setDocuments(loadedDocuments);
        setLoadState('success');
      })
      .catch(() => {
        setLoadError('Could not load documents. Please try again.');
        setLoadState('error');
      });
  }

  useEffect(() => {
    let isCurrent = true;
    void loadMockDocuments()
      .then((loadedDocuments) => {
        if (!isCurrent) return;
        setDocuments(loadedDocuments);
        setLoadState('success');
      })
      .catch(() => {
        if (!isCurrent) return;
        setLoadError('Could not load documents. Please try again.');
        setLoadState('error');
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const visibleDocuments = documents.filter((document) => {
    const searchableText = `${document.filename} ${document.mimeType} ${document.status.replace('_', ' ')}`;
    const matchesSearch = searchableText.toLocaleLowerCase().includes(normalizedSearch);
    const matchesStatus = statusFilter === 'all' || document.status === statusFilter;
    return matchesSearch && matchesStatus;
  });
  const hasActiveFilters = normalizedSearch !== '' || statusFilter !== 'all';
  const documentCount = hasActiveFilters
    ? `${visibleDocuments.length} of ${documents.length} documents`
    : `${documents.length} documents`;

  return (
    <AppLayout activePage="documents">
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1>Documents</h1>
          <p className="page-description">Upload, track, and review your documents in one place.</p>
        </div>
        <span className="document-count" aria-live="polite">
          {loadState === 'loading'
            ? 'Loading…'
            : loadState === 'error'
              ? 'Unavailable'
              : documentCount}
        </span>
      </section>

      <section className="content-card" aria-labelledby="documents-heading">
        <div className="card-heading document-card-heading">
          <div>
            <h2 id="documents-heading">Recent documents</h2>
            <p>Review processing status and document details.</p>
          </div>
          <div className="document-controls">
            <label className="search-control">
              <span className="visually-hidden">Search documents</span>
              <input
                aria-label="Search documents"
                onChange={(event) => setSearchQuery(event.currentTarget.value)}
                placeholder="Search documents"
                type="search"
                value={searchQuery}
              />
            </label>
            <label className="status-filter-control">
              <span className="visually-hidden">Filter by status</span>
              <select
                aria-label="Filter by status"
                onChange={(event) =>
                  setStatusFilter(event.currentTarget.value as DocumentStatus | 'all')
                }
                value={statusFilter}
              >
                <option value="all">All statuses</option>
                {statusOptions.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {loadState === 'loading' && (
          <div className="table-state loading-state" role="status" aria-live="polite">
            <span className="loading-spinner" aria-hidden="true" />
            <strong>Loading documents</strong>
            <span>Getting your document list ready…</span>
          </div>
        )}
        {loadState === 'error' && (
          <div className="table-state error-state" role="alert">
            <strong>Could not load documents.</strong>
            <span>{loadError}</span>
            <button className="primary-button" onClick={handleRetry} type="button">
              Try again
            </button>
          </div>
        )}
        {loadState === 'success' && (
          <DocumentTable
            documents={visibleDocuments}
            emptyMessage={
              hasActiveFilters
                ? 'No documents match your search or status filter.'
                : 'No documents yet'
            }
            emptyDescription={
              hasActiveFilters
                ? 'Try adjusting your search or selecting a different status.'
                : 'Uploaded documents will appear here.'
            }
          />
        )}
      </section>

      <section className="content-card upload-card" aria-labelledby="upload-heading">
        <div className="card-heading">
          <div>
            <h2 id="upload-heading">Add documents</h2>
            <p>Start with a PDF, JPEG, or PNG file.</p>
          </div>
        </div>
        <UploadForm
          onFilesSelected={(files) => {
            setUploadMessage(
              `${files.length} file${files.length === 1 ? '' : 's'} selected locally.`,
            );
          }}
        />
        {uploadMessage && (
          <p className="upload-feedback" role="status">
            {uploadMessage}
          </p>
        )}
      </section>
    </AppLayout>
  );
}

export default App;
