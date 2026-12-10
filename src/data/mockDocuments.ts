import type { Document } from '../types/document';

type MockDocumentDetails = Pick<
  Document,
  'filename' | 'mimeType' | 'sizeBytes' | 'status' | 'createdAt'
>;

function makeMockDocument(id: number, details: MockDocumentDetails): Document {
  return {
    id: `doc-${String(id).padStart(3, '0')}`,
    ...details,
    extractedFields: [],
  };
}

export const mockDocuments: Document[] = [
  makeMockDocument(1, {
    filename: 'northwind-invoice-1048.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 248_320,
    status: 'review_required',
    createdAt: '2026-12-10T09:30:00.000Z',
  }),
  makeMockDocument(2, {
    filename: 'corner-market-receipt.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 1_048_576,
    status: 'processing',
    createdAt: '2026-12-10T08:45:00.000Z',
  }),
  makeMockDocument(3, {
    filename: 'april-office-supplies.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 386_120,
    status: 'approved',
    createdAt: '2026-12-09T16:12:00.000Z',
  }),
  makeMockDocument(4, {
    filename: 'harbor-freight-receipt.png',
    mimeType: 'image/png',
    sizeBytes: 742_912,
    status: 'queued',
    createdAt: '2026-12-09T15:40:00.000Z',
  }),
  makeMockDocument(5, {
    filename: 'acme-cloud-services-nov.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 192_440,
    status: 'review_required',
    createdAt: '2026-12-09T14:05:00.000Z',
  }),
  makeMockDocument(6, {
    filename: 'metro-fuel-receipt.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 512_768,
    status: 'uploaded',
    createdAt: '2026-12-09T11:28:00.000Z',
  }),
  makeMockDocument(7, {
    filename: 'cloudline-internet-invoice.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 304_128,
    status: 'approved',
    createdAt: '2026-12-08T17:20:00.000Z',
  }),
  makeMockDocument(8, {
    filename: 'greenleaf-catering-receipt.png',
    mimeType: 'image/png',
    sizeBytes: 1_284_096,
    status: 'failed',
    createdAt: '2026-12-08T13:52:00.000Z',
  }),
  makeMockDocument(9, {
    filename: 'brighton-office-lease.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2_624_512,
    status: 'review_required',
    createdAt: '2026-12-08T10:11:00.000Z',
  }),
  makeMockDocument(10, {
    filename: 'city-parking-receipt.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 428_032,
    status: 'processing',
    createdAt: '2026-12-07T16:45:00.000Z',
  }),
  makeMockDocument(11, {
    filename: 'evergreen-insurance-statement.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1_843_200,
    status: 'queued',
    createdAt: '2026-12-07T14:18:00.000Z',
  }),
  makeMockDocument(12, {
    filename: 'sunrise-hardware-receipt.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 896_000,
    status: 'approved',
    createdAt: '2026-12-07T09:34:00.000Z',
  }),
  makeMockDocument(13, {
    filename: 'bluebird-logistics-invoice.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 276_480,
    status: 'review_required',
    createdAt: '2026-12-06T15:09:00.000Z',
  }),
  makeMockDocument(14, {
    filename: 'oak-street-pharmacy-receipt.png',
    mimeType: 'image/png',
    sizeBytes: 1_462_272,
    status: 'uploaded',
    createdAt: '2026-12-06T12:27:00.000Z',
  }),
  makeMockDocument(15, {
    filename: 'pioneer-bank-november.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 3_108_864,
    status: 'approved',
    createdAt: '2026-12-05T18:00:00.000Z',
  }),
  makeMockDocument(16, {
    filename: 'westside-cleaning-invoice.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 221_184,
    status: 'processing',
    createdAt: '2026-12-05T13:43:00.000Z',
  }),
  makeMockDocument(17, {
    filename: 'redwood-travel-receipt.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 634_880,
    status: 'review_required',
    createdAt: '2026-12-04T16:26:00.000Z',
  }),
  makeMockDocument(18, {
    filename: 'northstar-mobile-invoice.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 167_936,
    status: 'queued',
    createdAt: '2026-12-04T10:02:00.000Z',
  }),
  makeMockDocument(19, {
    filename: 'lakeside-printing-invoice.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 348_160,
    status: 'failed',
    createdAt: '2026-12-03T14:49:00.000Z',
  }),
  makeMockDocument(20, {
    filename: 'harvest-grocers-receipt.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 589_824,
    status: 'processing',
    createdAt: '2026-12-02T11:15:00.000Z',
  }),
];

export async function loadMockDocuments(): Promise<Document[]> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  return mockDocuments;
}
