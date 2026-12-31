import { Link } from "react-router-dom";
import { useCatalog } from "../hooks/useCatalog";
import CatalogStatus from "./CatalogStatus";
import EducatorCards from "./EducatorCards";

export default function CoursesSection() {
  const educators = useCatalog("/educator");

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 px-6 py-10">
      <h2 className="text-3xl font-medium">Meet your educators</h2>
      <CatalogStatus catalog={educators} empty="Educators will appear here when they are added." />
      {educators.data?.length > 0 && <EducatorCards educators={educators.data.slice(0, 4)} />}
      <Link to="/educators" className="inline-block rounded-full border border-gray-300 px-6 py-2">
        Show all educators
      </Link>
    </section>
  );
}