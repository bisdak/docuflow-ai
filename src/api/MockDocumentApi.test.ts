import { beforeEach, describe, expect, it } from 'vitest';
import { MockDocumentApi } from './MockDocumentApi';

beforeEach(() => {
  sessionStorage.clear();
});

describe('MockDocumentApi', () => {
  it('adds selected files to the in-memory document list', async () => {
    const api = new MockDocumentApi();
    const file = new File(['receipt'], 'new-receipt.png', { type: 'image/png' });

    const uploaded = await api.uploadDocuments([file]);
    const documents = await api.listDocuments();
    const metrics = await api.getMetrics();

    expect(uploaded[0]).toMatchObject({
      id: 'doc-021',
      filename: 'new-receipt.png',
      mimeType: 'image/png',
      status: 'review_required',
    });
    expect(uploaded[0].extractedFields).toHaveLength(4);
    expect(documents).toHaveLength(21);
    expect(metrics.totalDocuments).toBe(21);
    expect(metrics.statusCounts.uploaded).toBe(2);
    expect(metrics.statusCounts.review_required).toBe(6);
  });

  it('keeps the uploaded review and approval state across adapter reloads', async () => {
    const api = new MockDocumentApi();
    const file = new File(['invoice'], 'refresh-proof.pdf', { type: 'application/pdf' });
    const [uploaded] = await api.uploadDocuments([file]);

    expect(uploaded.status).toBe('review_required');
    expect(await api.getDocumentActivity(uploaded.id)).toHaveLength(2);

    await api.submitReview(uploaded.id, {
      decision: 'approve',
      fields: uploaded.extractedFields,
    });
    const reloadedApi = new MockDocumentApi();

    expect((await reloadedApi.getDocument(uploaded.id))?.status).toBe('approved');
    expect((await reloadedApi.getDocumentActivity(uploaded.id))[0]).toMatchObject({
      type: 'approved',
      message: 'Document approved.',
    });
  });

  it('calculates metrics from the current mock documents', async () => {
    const api = new MockDocumentApi();

    const metrics = await api.getMetrics();

    expect(metrics.totalDocuments).toBe(20);
    expect(metrics.statusCounts.review_required).toBe(5);
    expect(metrics.statusCounts.approved).toBe(4);
  });

  it('gets a document by its id', async () => {
    const api = new MockDocumentApi();

    const document = await api.getDocument('doc-001');

    expect(document?.filename).toBe('northwind-invoice-1048.pdf');
  });

  it('saves reviewed fields, approves the document, and records the decision', async () => {
    const api = new MockDocumentApi();
    const document = await api.getDocument('doc-001');
    expect(document).not.toBeNull();

    const reviewedFields = document!.extractedFields.map((field, index) =>
      index === 0 ? { ...field, normalizedValue: 'Corrected supplier' } : field,
    );
    const result = await api.submitReview('doc-001', {
      decision: 'approve',
      fields: reviewedFields,
    });

    expect(result.document.status).toBe('approved');
    expect(result.document.extractedFields[0].normalizedValue).toBe('Corrected supplier');
    expect(result.activities[0]).toMatchObject({
      type: 'approved',
      actor: 'Reviewer',
      message: 'Document approved.',
    });
  });

  it('rejects a document with a reason and exposes the updated activity history', async () => {
    const api = new MockDocumentApi();
    const initialActivities = await api.getDocumentActivity('doc-001');
    const document = await api.getDocument('doc-001');
    expect(document).not.toBeNull();
    expect(initialActivities.map((activity) => activity.type)).toEqual(['extracted', 'uploaded']);

    const result = await api.submitReview('doc-001', {
      decision: 'reject',
      fields: document!.extractedFields,
      reason: 'Vendor name does not match.',
    });
    const activities = await api.getDocumentActivity('doc-001');

    expect(result.document.status).toBe('rejected');
    expect(activities[0]).toMatchObject({
      type: 'rejected',
      message: 'Document rejected: Vendor name does not match.',
    });
    expect(activities).toHaveLength(3);
    expect(await api.getMetrics()).toMatchObject({
      statusCounts: { rejected: 1, review_required: 4 },
    });
  });

  it('lists the typed mock documents', async () => {
    const api = new MockDocumentApi();

    const documents = await api.listDocuments();

    expect(documents).toHaveLength(20);
    expect(documents[0]).toMatchObject({
      id: 'doc-001',
      filename: 'northwind-invoice-1048.pdf',
      status: 'review_required',
    });
  });
});
