export default function PageHeader({ title, description, wide = false }: { title: string; description?: string; wide?: boolean }) {
  return <header className="page-band">
    <div className={`container-page py-8 md:py-12 ${wide ? "container-wide" : ""}`}>
      <h1 className="font-display text-4xl font-bold tracking-tight text-forest md:text-5xl">{title}</h1>
      {description && <p className="mt-3 max-w-2xl leading-7 text-muted">{description}</p>}
    </div>
  </header>;
}
