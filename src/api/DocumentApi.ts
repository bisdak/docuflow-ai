import type {
  Document,
  DocumentActivity,
  DocumentStatus,
  ReviewResult,
  ReviewSubmission,
} from '../types/document';

export interface DocumentMetrics {
  totalDocuments: number;
  statusCounts: Record<DocumentStatus, number>;
}

export interface DocumentApi {
  listDocuments(): Promise<Document[]>;
  getDocument(id: string): Promise<Document | null>;
  getDocumentActivity(id: string): Promise<DocumentActivity[]>;
  submitReview(id: string, submission: ReviewSubmission): Promise<ReviewResult>;
  uploadDocuments(files: readonly File[]): Promise<Document[]>;
  getMetrics(): Promise<DocumentMetrics>;
}
