export type DocumentStatus =
  'uploaded' | 'queued' | 'processing' | 'review_required' | 'approved' | 'failed';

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
