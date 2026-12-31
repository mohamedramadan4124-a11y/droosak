import CatalogStatus from "../components/CatalogStatus";
import EducatorCards from "../components/EducatorCards";
import { useCatalog } from "../hooks/useCatalog";

export default function Educators() {
  const educators = useCatalog("/educator");

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-6 py-12">
      <h1 className="text-3xl font-bold">Our educators</h1>
      <CatalogStatus catalog={educators} empty="No educators available yet." />
      {educators.data?.length > 0 && <EducatorCards educators={educators.data} />}
    </section>
  );
}