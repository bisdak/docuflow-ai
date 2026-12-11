import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router';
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
      <MemoryRouter initialEntries={['/test']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/test" element={<h1>Documents</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Documents' })).toBeInTheDocument();
  });
});

describe('Sidebar', () => {
  it('marks the current page in the navigation', () => {
    render(
      <MemoryRouter initialEntries={['/documents']}>
        <Sidebar />
      </MemoryRouter>,
    );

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
    render(
      <MemoryRouter>
        <DocumentTable documents={[sampleDocument]} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('row', { name: /northwind-invoice\.pdf/i })).toBeInTheDocument();
    expect(screen.getByText('Review required')).toBeInTheDocument();
  });

  it('shows an empty state when there are no documents', () => {
    render(
      <MemoryRouter>
        <DocumentTable documents={[]} />
      </MemoryRouter>,
    );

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

    const preview = screen.getByRole('list', { name: 'Selected files preview' });
    expect(preview).toHaveTextContent('invoice.pdf');
    expect(preview).toHaveTextContent('PDF · 7 B');

    await user.click(screen.getByRole('button', { name: 'Add selected files' }));

    expect(onFilesSelected).toHaveBeenCalledWith([file]);
  });

  it('announces upload progress and disables submission until the mock upload completes', async () => {
    const user = userEvent.setup();
    let resolveUpload!: () => void;
    const uploadPromise = new Promise<void>((resolve) => {
      resolveUpload = resolve;
    });
    const onFilesSelected = vi.fn(() => uploadPromise);
    const file = new File(['invoice'], 'invoice.pdf', { type: 'application/pdf' });

    render(<UploadForm onFilesSelected={onFilesSelected} />);
    await user.upload(screen.getByLabelText(/Choose documents/), file);
    await user.click(screen.getByRole('button', { name: 'Add selected files' }));

    expect(screen.getByRole('status')).toHaveTextContent('Adding files and preparing mock results');
    expect(screen.getByRole('button', { name: 'Adding files…' })).toBeDisabled();

    resolveUpload();
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(screen.queryByRole('list', { name: 'Selected files preview' })).not.toBeInTheDocument();
  });

  it('rejects files with unsupported MIME types', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const onFilesSelected = vi.fn();
    const file = new File(['script'], 'invoice.html', { type: 'text/html' });

    render(<UploadForm onFilesSelected={onFilesSelected} />);
    await user.upload(screen.getByLabelText(/Choose documents/), file);

    expect(onFilesSelected).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'invoice.html has an unsupported file type. Choose a PDF, JPEG, or PNG file.',
    );
  });

  it('rejects files larger than the per-file limit', async () => {
    const user = userEvent.setup();
    const onFilesSelected = vi.fn();
    const oversizedFile = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large.pdf', {
      type: 'application/pdf',
    });

    render(<UploadForm onFilesSelected={onFilesSelected} />);
    await user.upload(screen.getByLabelText(/Choose documents/), oversizedFile);

    expect(onFilesSelected).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'large.pdf exceeds the 10 MiB per-file limit.',
    );
    expect(screen.queryByRole('list', { name: 'Selected files preview' })).not.toBeInTheDocument();
  });
});
