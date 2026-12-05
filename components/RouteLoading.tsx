export default function RouteLoading() {
  return <div className="container-page space-y-5 py-10" role="status" aria-label="Loading page">
    <div className="skeleton h-12 w-1/2" />
    <div className="grid gap-5 md:grid-cols-3">
      {[1, 2, 3].map((item) => <div className="skeleton h-40" key={item} />)}
    </div>
  </div>;
}
