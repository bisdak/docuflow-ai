import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { documentApi } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import type {
  Document,
  DocumentActivity,
  ExtractedField,
  ReviewSubmission,
} from '../types/document';

function formatFieldName(fieldName: string): string {
  const readableName = fieldName.replaceAll('_', ' ');
  return readableName.charAt(0).toUpperCase() + readableName.slice(1);
}

function initialValue(field: ExtractedField): string {
  return field.normalizedValue ?? field.rawValue ?? '';
}

export function ReviewPage() {
  const { id } = useParams();
  const [document, setDocument] = useState<Document | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [activities, setActivities] = useState<DocumentActivity[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionFeedback, setActionFeedback] = useState('');
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'not-found' | 'error'>(
    'loading',
  );

  useEffect(() => {
    let isCurrent = true;

    async function loadReview() {
      try {
        const loadedDocument = await documentApi.getDocument(id ?? '');
        if (!isCurrent) return;
        if (!loadedDocument) {
          setLoadState('not-found');
          return;
        }

        const loadedActivities = await documentApi.getDocumentActivity(loadedDocument.id);
        if (!isCurrent) return;
        setDocument(loadedDocument);
        setActivities(loadedActivities);
        setFieldValues(
          Object.fromEntries(
            loadedDocument.extractedFields.map((field) => [field.id, initialValue(field)]),
          ),
        );
        setHasChanges(false);
        setLoadState('loaded');
      } catch {
        if (isCurrent) setLoadState('error');
      }
    }

    void loadReview();
    return () => {
      isCurrent = false;
    };
  }, [id]);

  async function handleDecision(decision: ReviewSubmission['decision']) {
    if (!document || isSubmitting || document.status !== 'review_required') return;
    setIsSubmitting(true);
    setActionError('');
    setActionFeedback('');

    const fields = document.extractedFields.map((field) => ({
      ...field,
      normalizedValue: fieldValues[field.id] ?? initialValue(field),
    }));
    const submission: ReviewSubmission = {
      decision,
      fields,
      ...(decision === 'reject' && rejectionReason.trim()
        ? { reason: rejectionReason.trim() }
        : {}),
    };

    try {
      const result = await documentApi.submitReview(document.id, submission);
      setDocument(result.document);
      setActivities(result.activities);
      setFieldValues(
        Object.fromEntries(
          result.document.extractedFields.map((field) => [field.id, initialValue(field)]),
        ),
      );
      setHasChanges(false);
      setActionFeedback(
        decision === 'approve'
          ? 'Document approved. Decision and edited fields were saved to the mock session.'
          : 'Document rejected. Decision and edited fields were saved to the mock session.',
      );
    } catch {
      setActionError('Could not save your review decision. Your edits remain local; try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loadState === 'loading') {
    return (
      <div className="table-state loading-state" role="status" aria-live="polite">
        <span className="loading-spinner" aria-hidden="true" />
        <strong>Loading review data</strong>
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <section className="content-card route-message" role="alert">
        <h1>Could not load this document for review.</h1>
        <p>Return to the documents list and try again.</p>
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
      <Link className="back-link" to={`/documents/${document.id}`}>
        ← Back to document details
      </Link>
      <section className="page-heading review-page-heading">
        <div>
          <p className="eyebrow">HUMAN REVIEW</p>
          <h1>Review document</h1>
          <p className="page-description">{document.filename}</p>
        </div>
        <div className="review-heading-meta">
          <StatusBadge status={document.status} />
          <span className="document-count">{document.extractedFields.length} extracted fields</span>
        </div>
      </section>

      <div className="review-workspace">
        <section className="content-card review-pane" aria-labelledby="preview-heading">
          <div className="card-heading">
            <div>
              <h2 id="preview-heading">Document preview</h2>
              <p>{document.filename}</p>
            </div>
          </div>
          <div className="review-preview-content">
            <p className="preview-disclaimer" role="note">
              Illustrative mock preview. The original file is not attached to this mock record.
            </p>
            <article className="mock-document-sheet" aria-label={`Preview of ${document.filename}`}>
              <p className="mock-document-kicker">DOCUFLOW · SAMPLE DOCUMENT</p>
              <h3>{document.filename}</h3>
              <div className="mock-document-rule" />
              {document.extractedFields.length === 0 ? (
                <p className="mock-document-empty">
                  No extracted text is available for this record.
                </p>
              ) : (
                <dl className="mock-preview-fields">
                  {document.extractedFields.map((field) => (
                    <div key={field.id}>
                      <dt>{formatFieldName(field.fieldName)}</dt>
                      <dd>{field.evidence?.snippet ?? field.rawValue ?? 'No source text'}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </article>
          </div>
        </section>

        <section className="content-card review-pane" aria-labelledby="fields-heading">
          <div className="card-heading">
            <div>
              <h2 id="fields-heading">Extracted fields</h2>
              <p>Compare each value with its source evidence.</p>
            </div>
          </div>
          {document.extractedFields.length === 0 ? (
            <p className="review-empty-state">No extracted fields are available to review.</p>
          ) : (
            <div className="review-fields-list">
              {document.extractedFields.map((field) => {
                const label = formatFieldName(field.fieldName);
                const sourceId = `review-field-${field.id}-source`;
                const evidenceId = `review-field-${field.id}-evidence`;
                const validationId = `review-field-${field.id}-validation`;
                const describedBy = [
                  sourceId,
                  ...(field.evidence ? [evidenceId] : []),
                  validationId,
                ].join(' ');
                return (
                  <div className="review-field" key={field.id}>
                    <label htmlFor={`review-field-${field.id}`}>{label}</label>
                    <input
                      id={`review-field-${field.id}`}
                      aria-describedby={describedBy}
                      onChange={(event) => {
                        const value = event.currentTarget.value;
                        setFieldValues((currentValues) => ({
                          ...currentValues,
                          [field.id]: value,
                        }));
                        setHasChanges(true);
                        setActionError('');
                        setActionFeedback('');
                      }}
                      type="text"
                      value={fieldValues[field.id] ?? initialValue(field)}
                    />
                    <p className="review-field-source" id={sourceId}>
                      Original extracted value: <strong>{field.rawValue ?? 'Not found'}</strong>
                    </p>
                    {field.evidence && (
                      <p className="review-field-evidence" id={evidenceId}>
                        Page {field.evidence.pageIndex + 1} evidence: “{field.evidence.snippet}”
                      </p>
                    )}
                    <span
                      className={`validation-tag validation-${field.validationStatus}`}
                      id={validationId}
                    >
                      {formatFieldName(field.validationStatus.replace('_', ' '))}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {hasChanges && (
            <p className="review-edit-note" role="status">
              Changes remain local until you approve or reject this review.
            </p>
          )}
          {document.status === 'review_required' && (
            <div className="review-actions">
              <label className="review-rejection-reason" htmlFor="rejection-reason">
                Rejection reason (optional)
                <textarea
                  id="rejection-reason"
                  onChange={(event) => setRejectionReason(event.currentTarget.value)}
                  value={rejectionReason}
                />
              </label>
              <div className="review-action-buttons">
                <button
                  className="secondary-button reject-action-button"
                  disabled={isSubmitting}
                  onClick={() => void handleDecision('reject')}
                  type="button"
                >
                  Reject document
                </button>
                <button
                  className="primary-button"
                  disabled={isSubmitting}
                  onClick={() => void handleDecision('approve')}
                  type="button"
                >
                  {isSubmitting ? 'Saving review…' : 'Approve document'}
                </button>
              </div>
              {isSubmitting && (
                <p className="review-action-progress" role="status">
                  Saving review decision…
                </p>
              )}
              {actionError && (
                <p className="review-action-error" role="alert">
                  {actionError}
                </p>
              )}
            </div>
          )}
          {document.status !== 'review_required' && (
            <p className="review-decision-note">
              This document has already been {document.status} and is no longer awaiting review.
            </p>
          )}
          {actionFeedback && (
            <p className="review-action-success" role="status">
              {actionFeedback}
            </p>
          )}
        </section>
      </div>

      <section className="content-card activity-card" aria-labelledby="activity-heading">
        <div className="card-heading">
          <div>
            <h2 id="activity-heading">Activity timeline</h2>
            <p>Mock session events, newest first.</p>
          </div>
        </div>
        {activities.length === 0 ? (
          <p className="review-empty-state">No activity has been recorded for this document.</p>
        ) : (
          <ol className="activity-timeline" aria-label="Document activity timeline">
            {activities.map((activity) => (
              <li className={`activity-item activity-${activity.type}`} key={activity.id}>
                <span className="activity-marker" aria-hidden="true" />
                <div className="activity-item-content">
                  <div className="activity-item-heading">
                    <strong>{activity.message}</strong>
                    <time dateTime={activity.occurredAt}>
                      {new Date(activity.occurredAt).toLocaleString()}
                    </time>
                  </div>
                  <span>{activity.actor}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
