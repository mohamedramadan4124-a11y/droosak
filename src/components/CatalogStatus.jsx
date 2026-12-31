export default function CatalogStatus({ catalog, empty }) {
  if (catalog.loading) return <p role="status">Loading…</p>;
  if (catalog.error) {
    return (
      <div role="alert" className="space-y-2">
        <p>{catalog.error}</p>
        <button className="underline" onClick={catalog.reload}>Try again</button>
      </div>
    );
  }
  if (!catalog.data.length) return <p className="text-gray-600">{empty}</p>;
  return null;
}