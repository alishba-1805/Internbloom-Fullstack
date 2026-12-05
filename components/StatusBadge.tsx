import type { ApplicationStatus, PublicationStatus } from "@prisma/client";

const labels: Record<ApplicationStatus | PublicationStatus, string> = {
  SUBMITTED: "Submitted", UNDER_REVIEW: "Under review", SHORTLISTED: "Shortlisted", ACCEPTED: "Accepted",
  REJECTED: "Rejected", WITHDRAWN: "Withdrawn", DRAFT: "Draft", PENDING: "Pending moderation",
  PUBLISHED: "Published", CLOSED: "Closed",
};

export function statusLabel(value: ApplicationStatus | PublicationStatus) {
  return labels[value];
}

export default function StatusBadge({ status }: { status: ApplicationStatus | PublicationStatus }) {
  return <span className="status-badge" data-status={status}>{statusLabel(status)}</span>;
}
