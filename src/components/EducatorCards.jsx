import { Link } from "react-router-dom";
import avatar from "../assets/User_Icon.png";

export default function EducatorCards({ educators }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {educators.map((educator) => (
        <Link
          key={educator._id}
          to={`/educators/${educator._id}`}
          className="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm transition hover:shadow-lg"
        >
          <img
            src={educator.image || avatar}
            onError={(event) => { if (event.currentTarget.getAttribute("src") !== avatar) event.currentTarget.src = avatar; }}
            alt=""
            className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
          />
          <h3 className="font-semibold">{educator.name}</h3>
          <p className="text-sm text-gray-600">{educator.subject}</p>
        </Link>
      ))}
    </div>
  );
}