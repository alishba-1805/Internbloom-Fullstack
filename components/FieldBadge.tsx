export default function FieldBadge({ field }: { field: string }) {
  return <span className="inline-block rounded-md border border-line bg-sage px-2.5 py-1 text-xs font-semibold text-forest">{field}</span>;
}
