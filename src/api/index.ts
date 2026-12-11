import { MockDocumentApi } from './MockDocumentApi';
import type { DocumentApi } from './DocumentApi';

export const documentApi: DocumentApi = new MockDocumentApi();

export { MockDocumentApi };
export type { DocumentApi, DocumentMetrics } from './DocumentApi';
