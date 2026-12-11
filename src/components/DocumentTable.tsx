import { Link } from 'react-router';
import type { Document } from '../types/document';
import { StatusBadge } from './StatusBadge';

interface DocumentTableProps {
  documents: Document[];
  emptyMessage?: string;
  emptyDescription?: string;
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const fileTypeLabels: Record<string, string> = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
};

function getFileTypeLabel(mimeType: string): string {
  return fileTypeLabels[mimeType] ?? 'FILE';
}

export function DocumentTable({
  documents,
  emptyMessage = 'No documents yet',
  emptyDescription,
}: DocumentTableProps) {
  return (
    <div className="table-scroll-region">
      <table className="document-table" aria-label="Documents">
        <thead>
          <tr>
            <th scope="col">Document</th>
            <th scope="col">File type</th>
            <th scope="col">Uploaded</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {documents.length === 0 ? (
            <tr>
              <td className="empty-cell" colSpan={4}>
                <span className="empty-icon" aria-hidden="true">
                  ◫
                </span>
                <strong>{emptyMessage}</strong>
                {emptyDescription && <span>{emptyDescription}</span>}
              </td>
            </tr>
          ) : (
            documents.map((document) => (
              <tr key={document.id}>
                <td>
                  <span className="file-icon" aria-hidden="true">
                    {getFileTypeLabel(document.mimeType)}
                  </span>
                  <Link className="file-name file-link" to={`/documents/${document.id}`}>
                    {document.filename}
                  </Link>
                </td>
                <td className="muted-cell">{getFileTypeLabel(document.mimeType)}</td>
                <td className="muted-cell">{dateFormatter.format(new Date(document.createdAt))}</td>
                <td>
                  <StatusBadge status={document.status} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
