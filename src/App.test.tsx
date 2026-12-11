import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { documentApi, MockDocumentApi } from './api';
import { AppRoutes } from './App';
import type { Document } from './types/document';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

function renderAt(path = '/documents') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('document list', () => {
  it('renders 20 mock documents with the workflow states represented', async () => {
    renderAt();

    expect(await screen.findByText(/20\s+documents/)).toBeInTheDocument();
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(21);
    const statuses = rows
      .slice(1)
      .map((row) => row.querySelector('td:last-child')?.textContent?.trim());
    expect(statuses.filter((status) => status === 'Uploaded')).toHaveLength(2);
    expect(statuses.filter((status) => status === 'Queued')).toHaveLength(3);
    expect(statuses.filter((status) => status === 'Processing')).toHaveLength(4);
    expect(statuses.filter((status) => status === 'Review required')).toHaveLength(5);
    expect(statuses.filter((status) => status === 'Approved')).toHaveLength(4);
    expect(statuses.filter((status) => status === 'Failed')).toHaveLength(2);
  });

  it('shows a loading message while documents are being loaded', () => {
    renderAt();

    expect(screen.getByRole('status')).toHaveTextContent('Loading documents');
  });

  it('searches document filenames without case sensitivity', async () => {
    const user = userEvent.setup();
    renderAt();
    const search = await screen.findByRole('searchbox', { name: 'Search documents' });
    await screen.findByText(/20\s+documents/);

    await user.type(search, 'NORTHWIND');

    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(screen.getByText('northwind-invoice-1048.pdf')).toBeInTheDocument();
    expect(screen.getByText(/1 of 20 documents/)).toBeInTheDocument();
  });

  it('filters documents by status', async () => {
    const user = userEvent.setup();
    renderAt();
    const statusFilter = await screen.findByRole('combobox', { name: 'Filter by status' });
    await screen.findByText(/20\s+documents/);

    await user.selectOptions(statusFilter, 'review_required');

    expect(screen.getAllByRole('row')).toHaveLength(6);
    const documentRows = screen.getAllByRole('row').slice(1);
    expect(
      documentRows.every(
        (row) => row.querySelector('td:last-child')?.textContent?.trim() === 'Review required',
      ),
    ).toBe(true);
    expect(screen.getByText(/5 of 20 documents/)).toBeInTheDocument();
  });

  it('shows a no-matches message when the filters return no documents', async () => {
    const user = userEvent.setup();
    renderAt();
    const search = await screen.findByRole('searchbox', { name: 'Search documents' });
    await screen.findByText(/20\s+documents/);

    await user.type(search, 'no-such-document');

    expect(
      screen.getByText('No documents match your search or status filter.'),
    ).toBeInTheDocument();
  });

  it('supports keyboard navigation from the sidebar through the document controls', async () => {
    const user = userEvent.setup();
    renderAt();
    await screen.findByText(/20\s+documents/);

    const expectedFocusOrder = [
      screen.getByRole('link', { name: 'DocuFlow AI home' }),
      screen.getByRole('link', { name: 'Documents' }),
      screen.getByRole('link', { name: 'Upload' }),
      screen.getByRole('link', { name: 'Metrics' }),
      screen.getByRole('button', { name: 'Account menu' }),
      screen.getByRole('searchbox', { name: 'Search documents' }),
      screen.getByRole('combobox', { name: 'Filter by status' }),
    ];

    for (const element of expectedFocusOrder) {
      await user.tab();
      expect(element).toHaveFocus();
    }
  });

  it('shows an error and retries when the local loader rejects', async () => {
    const user = userEvent.setup();
    vi.spyOn(documentApi, 'listDocuments').mockRejectedValueOnce(
      new Error('simulated local load failure'),
    );
    renderAt();

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load documents.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText(/20\s+documents/)).toBeInTheDocument();
  });

  it('renders the document detail route for a known document id', async () => {
    const getDocument = vi.spyOn(documentApi, 'getDocument');
    renderAt('/documents/doc-001');

    expect(
      await screen.findByRole('heading', { name: 'northwind-invoice-1048.pdf' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review fields' })).toHaveAttribute(
      'href',
      '/documents/doc-001/review',
    );
    expect(getDocument).toHaveBeenCalledWith('doc-001');
  });

  it('renders a review workspace with an illustrative preview and editable fields', async () => {
    const user = userEvent.setup();
    renderAt('/documents/doc-001/review');

    expect(await screen.findByRole('heading', { name: 'Review document' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Document preview' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Extracted fields' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Illustrative mock preview');

    const supplierField = await screen.findByRole('textbox', { name: 'Supplier name' });
    expect(supplierField).toHaveValue('Northwind Traders LLC');

    await user.clear(supplierField);
    await user.type(supplierField, 'Northwind Supplies');

    expect(supplierField).toHaveValue('Northwind Supplies');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Changes remain local until you approve or reject this review.',
    );
  });

  it('approves the reviewed values and shows the returned timeline event', async () => {
    const user = userEvent.setup();
    const document = await documentApi.getDocument('doc-001');
    const submittedAt = '2026-12-11T12:00:00.000Z';
    const submitReview = vi.spyOn(documentApi, 'submitReview').mockResolvedValue({
      document: { ...document!, status: 'approved' },
      activities: [
        {
          id: 'doc-001-approved-test',
          type: 'approved',
          message: 'Document approved.',
          actor: 'Reviewer',
          occurredAt: submittedAt,
        },
        {
          id: 'doc-001-extracted-test',
          type: 'extracted',
          message: 'Extraction completed; fields are ready for review.',
          actor: 'DocuFlow AI',
          occurredAt: '2026-12-10T09:31:00.000Z',
        },
        {
          id: 'doc-001-uploaded-test',
          type: 'uploaded',
          message: 'Document uploaded.',
          actor: 'System',
          occurredAt: '2026-12-10T09:30:00.000Z',
        },
      ],
    });
    renderAt('/documents/doc-001/review');

    expect(
      await screen.findByText('Extraction completed; fields are ready for review.'),
    ).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Approve document' }));

    expect(submitReview).toHaveBeenCalledWith(
      'doc-001',
      expect.objectContaining({ decision: 'approve', fields: expect.any(Array) }),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Document approved.');
    expect(screen.getByText('Reviewer')).toBeInTheDocument();
    expect(screen.getByText('Document approved.')).toBeInTheDocument();
    expect(screen.getByText('Approved')).toBeInTheDocument();
  });

  it('rejects the review and records the reason in the activity timeline', async () => {
    const user = userEvent.setup();
    const document = await documentApi.getDocument('doc-001');
    const submitReview = vi.spyOn(documentApi, 'submitReview').mockResolvedValue({
      document: { ...document!, status: 'rejected' },
      activities: [
        {
          id: 'doc-001-rejected-test',
          type: 'rejected',
          message: 'Document rejected: Vendor name does not match.',
          actor: 'Reviewer',
          occurredAt: '2026-12-11T12:05:00.000Z',
        },
      ],
    });
    renderAt('/documents/doc-001/review');

    await user.type(
      await screen.findByRole('textbox', { name: 'Rejection reason (optional)' }),
      'Vendor name does not match.',
    );
    await user.click(screen.getByRole('button', { name: 'Reject document' }));

    expect(submitReview).toHaveBeenCalledWith(
      'doc-001',
      expect.objectContaining({ decision: 'reject', reason: 'Vendor name does not match.' }),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Document rejected.');
    expect(screen.getByText('Rejected')).toBeInTheDocument();
    expect(screen.getByText('Document rejected: Vendor name does not match.')).toBeInTheDocument();
  });

  it('shows an error and keeps review actions available when the mock API fails', async () => {
    const user = userEvent.setup();
    const submitReview = vi
      .spyOn(documentApi, 'submitReview')
      .mockRejectedValueOnce(new Error('simulated review failure'));
    renderAt('/documents/doc-001/review');

    await user.click(await screen.findByRole('button', { name: 'Approve document' }));

    expect(submitReview).toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save your review decision. Your edits remain local; try again.',
    );
    expect(screen.getByRole('button', { name: 'Approve document' })).toBeEnabled();
  });

  it('renders the upload route', () => {
    renderAt('/upload');

    expect(screen.getByRole('heading', { name: 'Upload documents' })).toBeInTheDocument();
  });

  it('adds selected files through the document API adapter', async () => {
    const user = userEvent.setup();
    const file = new File(['invoice'], 'invoice.pdf', { type: 'application/pdf' });
    const uploadDocuments = vi.spyOn(documentApi, 'uploadDocuments').mockResolvedValue([
      {
        id: 'doc-test',
        filename: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        status: 'review_required',
        createdAt: '2026-12-10T00:00:00.000Z',
        extractedFields: [],
      } satisfies Document,
    ]);
    renderAt('/upload');

    await user.upload(screen.getByLabelText(/Choose documents/), file);
    await user.click(screen.getByRole('button', { name: 'Add selected files' }));

    expect(uploadDocuments).toHaveBeenCalledWith([file]);
    expect(
      await screen.findByText(
        'Added 1 file to the mock session. Sample extraction results are ready for review.',
      ),
    ).toHaveAttribute('role', 'status');
  });

  it('completes upload, list, detail, edit, and approval with mock results', async () => {
    const user = userEvent.setup();
    const mockApi = new MockDocumentApi();
    const file = new File(['demo invoice'], 'clickable-invoice.pdf', { type: 'application/pdf' });
    sessionStorage.clear();
    vi.spyOn(documentApi, 'uploadDocuments').mockImplementation((files) =>
      mockApi.uploadDocuments(files),
    );
    vi.spyOn(documentApi, 'listDocuments').mockImplementation(() => mockApi.listDocuments());
    vi.spyOn(documentApi, 'getDocument').mockImplementation((id) => mockApi.getDocument(id));
    vi.spyOn(documentApi, 'getDocumentActivity').mockImplementation((id) =>
      mockApi.getDocumentActivity(id),
    );
    vi.spyOn(documentApi, 'submitReview').mockImplementation((id, submission) =>
      mockApi.submitReview(id, submission),
    );
    renderAt('/upload');

    await user.upload(screen.getByLabelText(/Choose documents/), file);
    await user.click(screen.getByRole('button', { name: 'Add selected files' }));
    expect(
      await screen.findByText(
        'Added 1 file to the mock session. Sample extraction results are ready for review.',
      ),
    ).toHaveAttribute('role', 'status');

    await user.click(screen.getByRole('link', { name: 'Documents' }));
    await user.click(await screen.findByRole('link', { name: file.name }));
    expect(await screen.findByRole('heading', { name: file.name })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Review fields' }));
    const supplierField = await screen.findByRole('textbox', { name: 'Supplier name' });
    await user.clear(supplierField);
    await user.type(supplierField, 'Updated demo supplier');
    await user.click(screen.getByRole('button', { name: 'Approve document' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Document approved.');
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('Document approved.')).toBeInTheDocument();
    expect((await mockApi.getDocument('doc-021'))?.extractedFields[0].normalizedValue).toBe(
      'Updated demo supplier',
    );
  });

  it('renders the metrics route', async () => {
    const getMetrics = vi.spyOn(documentApi, 'getMetrics');
    renderAt('/metrics');

    expect(await screen.findByRole('heading', { name: 'Metrics' })).toBeInTheDocument();
    expect(getMetrics).toHaveBeenCalled();
  });

  it('opens a document detail page from its table link', async () => {
    const user = userEvent.setup();
    renderAt();
    await screen.findByText(/20\s+documents/);

    await user.click(screen.getByRole('link', { name: 'northwind-invoice-1048.pdf' }));

    expect(
      await screen.findByRole('heading', { name: 'northwind-invoice-1048.pdf' }),
    ).toBeInTheDocument();
  });

  it('shows a not-found page for an unknown route', () => {
    renderAt('/not-a-route');

    expect(
      screen.getByRole('heading', { name: 'We couldn’t find that page.' }),
    ).toBeInTheDocument();
  });

  it('redirects the root route to the documents page', async () => {
    renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Documents' })).toBeInTheDocument();
  });
});
