export type DocumentStatus =
  'uploaded' | 'queued' | 'processing' | 'review_required' | 'approved' | 'rejected' | 'failed';

export type DocumentActivityType =
  'uploaded' | 'extracted' | 'field_corrected' | 'approved' | 'rejected';

export interface DocumentActivity {
  id: string;
  type: DocumentActivityType;
  message: string;
  actor: string;
  occurredAt: string;
}

export interface ReviewSubmission {
  decision: 'approve' | 'reject';
  fields: readonly ExtractedField[];
  reason?: string;
}

export interface ReviewResult {
  document: Document;
  activities: DocumentActivity[];
}

export interface ExtractedField {
  id: string;
  fieldName: string;
  rawValue: string | null;
  normalizedValue: string | null;
  evidence: {
    pageIndex: number;
    snippet: string;
  } | null;
  validationStatus: 'valid' | 'invalid' | 'needs_review' | 'not_checked';
}

export interface Document {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  createdAt: string;
  extractedFields: ExtractedField[];
}
