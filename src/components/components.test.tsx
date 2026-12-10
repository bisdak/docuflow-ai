import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Document } from '../types/document';
import { AppLayout } from './AppLayout';
import { DocumentTable } from './DocumentTable';
import { Sidebar } from './Sidebar';
import { StatusBadge } from './StatusBadge';
import { UploadForm } from './UploadForm';

afterEach(() => cleanup());

const sampleDocument: Document = {
  id: 'doc-1',
  filename: 'northwind-invoice.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 2048,
  status: 'review_required',
  createdAt: '2026-06-12T09:30:00.000Z',
  extractedFields: [],
};

describe('AppLayout', () => {
  it('renders its page content inside the application shell', () => {
    render(
      <AppLayout activePage="documents">
        <h1>Documents</h1>
      </AppLayout>,
    );

    expect(screen.getByRole('heading', { name: 'Documents' })).toBeInTheDocument();
  });
});

describe('Sidebar', () => {
  it('marks the current page in the navigation', () => {
    render(<Sidebar activePage="documents" />);

    expect(screen.getByRole('link', { name: 'Documents' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('StatusBadge', () => {
  it('shows a human-readable label for a document status', () => {
    render(<StatusBadge status="review_required" />);

    expect(screen.getByText('Review required')).toBeInTheDocument();
  });
});

describe('DocumentTable', () => {
  it('shows each document and its status', () => {
    render(<DocumentTable documents={[sampleDocument]} />);

    expect(screen.getByRole('row', { name: /northwind-invoice\.pdf/i })).toBeInTheDocument();
    expect(screen.getByText('Review required')).toBeInTheDocument();
  });

  it('shows an empty state when there are no documents', () => {
    render(<DocumentTable documents={[]} />);

    expect(screen.getByText('No documents yet')).toBeInTheDocument();
  });
});

describe('UploadForm', () => {
  it('passes selected supported files to its callback', async () => {
    const user = userEvent.setup();
    const onFilesSelected = vi.fn();
    const file = new File(['invoice'], 'invoice.pdf', { type: 'application/pdf' });

    render(<UploadForm onFilesSelected={onFilesSelected} />);
    await user.upload(screen.getByLabelText(/Choose documents/), file);
    await user.click(screen.getByRole('button', { name: 'Add selected files' }));

    expect(onFilesSelected).toHaveBeenCalledWith([file]);
  });

  it('rejects files with unsupported MIME types', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const onFilesSelected = vi.fn();
    const file = new File(['script'], 'invoice.html', { type: 'text/html' });

    render(<UploadForm onFilesSelected={onFilesSelected} />);
    await user.upload(screen.getByLabelText(/Choose documents/), file);

    expect(onFilesSelected).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a PDF, JPEG, or PNG file.');
  });
});
