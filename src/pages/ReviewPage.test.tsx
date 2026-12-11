import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router';
import { documentApi } from '../api';
import { mockDocuments } from '../data/mockDocuments';
import { ReviewPage } from './ReviewPage';

const reviewDocument = mockDocuments.find(({ id }) => id === 'doc-001');
const activityFixture = {
  id: 'activity-1',
  type: 'uploaded' as const,
  message: 'Document uploaded.',
  actor: 'Test reviewer',
  occurredAt: '2026-12-10T09:30:00.000Z',
};

if (!reviewDocument) {
  throw new Error('Expected the review fixture doc-001 to exist.');
}

function renderReviewPage() {
  return render(
    <MemoryRouter initialEntries={['/documents/doc-001/review']}>
      <Routes>
        <Route
          path="/documents/:id/review"
          element={
            <main>
              <ReviewPage />
            </main>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.spyOn(documentApi, 'getDocument').mockResolvedValue(reviewDocument);
  vi.spyOn(documentApi, 'getDocumentActivity').mockResolvedValue([activityFixture]);
});

describe('ReviewPage', () => {
  it('exposes named review regions, labelled fields, and an ordered activity timeline', async () => {
    renderReviewPage();

    expect(await screen.findByRole('heading', { name: 'Review document' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Document preview' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Extracted fields' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Document activity timeline' })).toBeInTheDocument();
    expect(screen.getByLabelText('Supplier name')).toBeInTheDocument();
    expect(screen.getByLabelText('Supplier name')).toHaveAccessibleDescription(
      /Original extracted value: NORTHWIND TRADERS, LLC/,
    );
    expect(screen.getByLabelText('Rejection reason (optional)')).toBeInTheDocument();
  });

  it('supports keyboard navigation through the back link and editable fields', async () => {
    const user = userEvent.setup();
    renderReviewPage();

    const backLink = await screen.findByRole('link', { name: '← Back to document details' });
    await user.tab();
    expect(backLink).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText('Supplier name')).toHaveFocus();
  });

  it('has no axe-core WCAG 2.1 A/AA or 2.2 AA violations', async () => {
    const { container } = renderReviewPage();
    await screen.findByRole('heading', { name: 'Review document' });

    const results = await axe.run(container, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      },
    });

    expect(results.violations).toEqual([]);
  });

  it('announces a save error and keeps edited values available for retry', async () => {
    const user = userEvent.setup();
    vi.spyOn(documentApi, 'submitReview').mockRejectedValue(new Error('Mock save failed'));
    renderReviewPage();

    const supplierInput = await screen.findByLabelText('Supplier name');
    await user.clear(supplierInput);
    await user.type(supplierInput, 'Updated Northwind Ltd.');
    await user.click(screen.getByRole('button', { name: 'Approve document' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save your review decision. Your edits remain local; try again.',
    );
    await waitFor(() => expect(supplierInput).toHaveValue('Updated Northwind Ltd.'));
    expect(
      screen.getByText('Changes remain local until you approve or reject this review.'),
    ).toBeInTheDocument();
  });
});
