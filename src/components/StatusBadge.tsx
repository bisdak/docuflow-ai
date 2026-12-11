import type { DocumentStatus } from '../types/document';

interface StatusBadgeProps {
  status: DocumentStatus;
}

const statusLabels: Record<DocumentStatus, string> = {
  uploaded: 'Uploaded',
  queued: 'Queued',
  processing: 'Processing',
  review_required: 'Review required',
  approved: 'Approved',
  rejected: 'Rejected',
  failed: 'Failed',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`status-badge status-${status.replace('_', '-')}`}>
      {statusLabels[status]}
    </span>
  );
}
