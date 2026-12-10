import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as mockDocumentsModule from './data/mockDocuments';
import App from './App';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('document list', () => {
  it('renders 20 mock documents with the workflow states represented', async () => {
    render(<App />);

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
    render(<App />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading documents');
  });

  it('searches document filenames without case sensitivity', async () => {
    const user = userEvent.setup();
    render(<App />);
    const search = await screen.findByRole('searchbox', { name: 'Search documents' });
    await screen.findByText(/20\s+documents/);

    await user.type(search, 'NORTHWIND');

    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(screen.getByText('northwind-invoice-1048.pdf')).toBeInTheDocument();
    expect(screen.getByText(/1 of 20 documents/)).toBeInTheDocument();
  });

  it('filters documents by status', async () => {
    const user = userEvent.setup();
    render(<App />);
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
    render(<App />);
    const search = await screen.findByRole('searchbox', { name: 'Search documents' });
    await screen.findByText(/20\s+documents/);

    await user.type(search, 'no-such-document');

    expect(
      screen.getByText('No documents match your search or status filter.'),
    ).toBeInTheDocument();
  });

  it('supports keyboard navigation from the sidebar through the document controls', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText(/20\s+documents/);

    const expectedFocusOrder = [
      screen.getByRole('link', { name: 'DocuFlow AI home' }),
      screen.getByRole('link', { name: 'Overview' }),
      screen.getByRole('link', { name: 'Documents' }),
      screen.getByRole('link', { name: 'Upload' }),
      screen.getByRole('link', { name: 'Metrics' }),
      screen.getByRole('button', { name: 'Account menu' }),
      screen.getByRole('searchbox', { name: 'Search documents' }),
      screen.getByRole('combobox', { name: 'Filter by status' }),
      screen.getByLabelText(/Choose documents/),
    ];

    for (const element of expectedFocusOrder) {
      await user.tab();
      expect(element).toHaveFocus();
    }
  });

  it('shows an error and retries when the local loader rejects', async () => {
    const user = userEvent.setup();
    vi.spyOn(mockDocumentsModule, 'loadMockDocuments').mockRejectedValueOnce(
      new Error('simulated local load failure'),
    );
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load documents.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText(/20\s+documents/)).toBeInTheDocument();
  });
});
