export default function PageHeader({ title, description, wide = false, width }: {
  title: string; description?: string; wide?: boolean; width?: "medium" | "reading";
}) {
  // `width` opts a page into the refined proportions; omitted, the original header is unchanged.
  return <header className={`page-band${width ? " page-band-refined" : ""}`}>
    <div className={`container-page ${width ? `page-${width}` : "py-8 md:py-12"} ${wide ? "container-wide" : ""}`}>
      <h1 className="font-display text-4xl font-bold tracking-tight text-forest md:text-5xl">{title}</h1>
      {description && <p className="mt-3 max-w-2xl leading-7 text-muted">{description}</p>}
    </div>
  </header>;
}
