export default function PageHeader({ title, description }: { title: string; description?: string }) {
  return <header className="page-band">
    <div className="container-page py-9 md:py-12">
      <h1 className="font-display text-4xl font-bold tracking-tight text-forest md:text-5xl">{title}</h1>
      {description && <p className="mt-3 max-w-2xl leading-7 text-muted">{description}</p>}
    </div>
  </header>;
}
