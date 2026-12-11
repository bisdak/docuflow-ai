import type {
  Document,
  DocumentActivity,
  DocumentStatus,
  ExtractedField,
  ReviewResult,
  ReviewSubmission,
} from '../types/document';
import { mockDocuments } from '../data/mockDocuments';
import type { DocumentApi, DocumentMetrics } from './DocumentApi';

const mockLatencyMs = 250;
const sessionStorageKey = 'docuflow.mock-session.v1';

interface PersistedMockState {
  version: 1;
  documents: Document[];
  activities: [string, DocumentActivity[]][];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isPersistedDocument(value: unknown): value is Document {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.filename === 'string' &&
    typeof value.mimeType === 'string' &&
    typeof value.sizeBytes === 'number' &&
    typeof value.createdAt === 'string' &&
    Array.isArray(value.extractedFields) &&
    [
      'uploaded',
      'queued',
      'processing',
      'review_required',
      'approved',
      'rejected',
      'failed',
    ].includes(String(value.status))
  );
}

function isPersistedState(value: unknown): value is PersistedMockState {
  if (!isRecord(value)) return false;
  return (
    value.version === 1 &&
    Array.isArray(value.documents) &&
    value.documents.every(isPersistedDocument) &&
    Array.isArray(value.activities) &&
    value.activities.every(
      (entry) =>
        Array.isArray(entry) &&
        typeof entry[0] === 'string' &&
        Array.isArray(entry[1]) &&
        entry[1].every(
          (activity) =>
            isRecord(activity) &&
            typeof activity.id === 'string' &&
            typeof activity.message === 'string' &&
            typeof activity.actor === 'string' &&
            typeof activity.occurredAt === 'string',
        ),
    )
  );
}

function readPersistedState(): PersistedMockState | null {
  try {
    if (typeof window === 'undefined') return null;
    const serialized = window.sessionStorage.getItem(sessionStorageKey);
    if (!serialized) return null;
    const parsed: unknown = JSON.parse(serialized);
    return isPersistedState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function createMockExtractedFields(documentId: string, createdAt: string): ExtractedField[] {
  const invoiceNumber = `DEMO-${documentId.slice(-3)}`;
  const issueDate = createdAt.slice(0, 10);
  return [
    {
      id: `${documentId}-supplier`,
      fieldName: 'supplier_name',
      rawValue: 'Example Supplier',
      normalizedValue: 'Example Supplier',
      evidence: { pageIndex: 0, snippet: 'Mock extraction example: Example Supplier' },
      validationStatus: 'needs_review',
    },
    {
      id: `${documentId}-invoice-number`,
      fieldName: 'invoice_number',
      rawValue: invoiceNumber,
      normalizedValue: invoiceNumber,
      evidence: { pageIndex: 0, snippet: `Mock extraction example: Invoice ${invoiceNumber}` },
      validationStatus: 'valid',
    },
    {
      id: `${documentId}-issue-date`,
      fieldName: 'issue_date',
      rawValue: issueDate,
      normalizedValue: issueDate,
      evidence: { pageIndex: 0, snippet: `Mock extraction example: ${issueDate}` },
      validationStatus: 'needs_review',
    },
    {
      id: `${documentId}-total`,
      fieldName: 'total',
      rawValue: '$1,250.00',
      normalizedValue: '1250.00',
      evidence: { pageIndex: 0, snippet: 'Mock extraction example: TOTAL $1,250.00' },
      validationStatus: 'valid',
    },
  ];
}

function copyDocument(document: Document): Document {
  return {
    ...document,
    extractedFields: document.extractedFields.map((field) => ({
      ...field,
      evidence: field.evidence ? { ...field.evidence } : null,
    })),
  };
}

export class MockDocumentApi implements DocumentApi {
  private readonly documents: Document[];
  private readonly activities: Map<string, DocumentActivity[]>;
  private nextId: number;

  constructor() {
    const persistedState = readPersistedState();
    this.documents = (persistedState?.documents ?? mockDocuments).map(copyDocument);
    const persistedActivities = new Map(persistedState?.activities ?? []);
    this.activities = new Map(
      this.documents.map((document) => [
        document.id,
        persistedActivities.get(document.id) ?? this.createInitialActivity(document),
      ]),
    );
    const highestId = this.documents.reduce((highest, document) => {
      const numericId = Number(document.id.match(/^doc-(\d+)$/)?.[1] ?? 0);
      return Math.max(highest, numericId);
    }, 0);
    this.nextId = highestId + 1;
  }

  private persistSession(): void {
    try {
      if (typeof window === 'undefined') return;
      const state: PersistedMockState = {
        version: 1,
        documents: this.documents,
        activities: [...this.activities.entries()],
      };
      window.sessionStorage.setItem(sessionStorageKey, JSON.stringify(state));
    } catch {
      // The mock remains usable in memory if session storage is unavailable.
    }
  }

  private createInitialActivity(document: Document): DocumentActivity[] {
    const uploadedAt = Date.parse(document.createdAt);
    const activities: DocumentActivity[] = [
      {
        id: `${document.id}-uploaded`,
        type: 'uploaded',
        message: 'Document uploaded.',
        actor: 'System',
        occurredAt: document.createdAt,
      },
    ];

    if (document.status === 'review_required' || document.status === 'approved') {
      activities.push({
        id: `${document.id}-extracted`,
        type: 'extracted',
        message: 'Extraction completed; fields are ready for review.',
        actor: 'DocuFlow AI',
        occurredAt: new Date(uploadedAt + 60_000).toISOString(),
      });
    }

    if (document.status === 'approved') {
      activities.push({
        id: `${document.id}-approved`,
        type: 'approved',
        message: 'Document approved.',
        actor: 'Reviewer',
        occurredAt: new Date(uploadedAt + 120_000).toISOString(),
      });
    }

    return activities.sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  }

  async getDocument(id: string): Promise<Document | null> {
    const document = this.documents.find((item) => item.id === id);
    return document ? copyDocument(document) : null;
  }

  async getDocumentActivity(id: string): Promise<DocumentActivity[]> {
    return (this.activities.get(id) ?? []).map((activity) => ({ ...activity }));
  }

  async submitReview(id: string, submission: ReviewSubmission): Promise<ReviewResult> {
    const document = this.documents.find((item) => item.id === id);
    if (!document) throw new Error('Document not found.');
    if (document.status !== 'review_required') {
      throw new Error('This document is no longer awaiting review.');
    }

    const previousFields = new Map(document.extractedFields.map((field) => [field.id, field]));
    const reviewedFields = submission.fields.map((field) => ({
      ...field,
      evidence: field.evidence ? { ...field.evidence } : null,
    }));
    const now = Date.now();
    const correctedActivities = reviewedFields.flatMap((field, index) => {
      const previousField = previousFields.get(field.id);
      if (!previousField || previousField.normalizedValue === field.normalizedValue) return [];
      return [
        {
          id: `${id}-field-${now}-${index}`,
          type: 'field_corrected' as const,
          message: `${field.fieldName.replaceAll('_', ' ')} corrected.`,
          actor: 'Reviewer',
          occurredAt: new Date(now - (reviewedFields.length - index)).toISOString(),
        },
      ];
    });

    document.extractedFields = reviewedFields;
    document.status = submission.decision === 'approve' ? 'approved' : 'rejected';

    const reason = submission.reason?.trim();
    const decisionActivity: DocumentActivity = {
      id: `${id}-${submission.decision}-${now}`,
      type: submission.decision === 'approve' ? 'approved' : 'rejected',
      message: submission.decision === 'approve' ? 'Document approved.' : 'Document rejected.',
      actor: 'Reviewer',
      occurredAt: new Date(now).toISOString(),
    };
    if (submission.decision === 'reject' && reason) {
      decisionActivity.message = `Document rejected: ${reason}`;
    }

    const activities = [
      decisionActivity,
      ...correctedActivities,
      ...(this.activities.get(id) ?? []),
    ].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
    this.activities.set(id, activities);
    this.persistSession();

    return {
      document: copyDocument(document),
      activities: activities.map((activity) => ({ ...activity })),
    };
  }

  async uploadDocuments(files: readonly File[]): Promise<Document[]> {
    const createdAt = new Date().toISOString();
    const uploadedDocuments = files.map((file): Document => {
      const id = `doc-${String(this.nextId++).padStart(3, '0')}`;
      return {
        id,
        filename: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        status: 'review_required',
        createdAt,
        extractedFields: createMockExtractedFields(id, createdAt),
      };
    });

    await new Promise((resolve) => setTimeout(resolve, mockLatencyMs));
    this.documents.unshift(...uploadedDocuments);
    const extractedAt = new Date().toISOString();
    for (const document of uploadedDocuments) {
      this.activities.set(document.id, [
        {
          id: `${document.id}-extracted`,
          type: 'extracted',
          message: 'Mock extraction completed; sample fields are ready for review.',
          actor: 'DocuFlow AI',
          occurredAt: extractedAt,
        },
        {
          id: `${document.id}-uploaded`,
          type: 'uploaded',
          message: 'Document uploaded.',
          actor: 'System',
          occurredAt: document.createdAt,
        },
      ]);
    }
    this.persistSession();
    return uploadedDocuments.map(copyDocument);
  }

  async getMetrics(): Promise<DocumentMetrics> {
    const statusCounts: Record<DocumentStatus, number> = {
      uploaded: 0,
      queued: 0,
      processing: 0,
      review_required: 0,
      approved: 0,
      rejected: 0,
      failed: 0,
    };

    for (const document of this.documents) {
      statusCounts[document.status] += 1;
    }

    return { totalDocuments: this.documents.length, statusCounts };
  }

  async listDocuments(): Promise<Document[]> {
    await new Promise((resolve) => setTimeout(resolve, mockLatencyMs));
    return this.documents.map(copyDocument);
  }
}
