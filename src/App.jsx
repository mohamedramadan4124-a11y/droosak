import { Link, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Navbar from "./components/Navbar";
import Educators from "./pages/Educators";
import EducatorLectures from "./pages/EducatorLectures";
import Manage from "./pages/Manage";
import Footer from "./components/Footer";

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/educators" element={<Educators />} />
          <Route path="/educators/:id" element={<EducatorLectures />} />
          <Route path="/manage" element={<Manage />} />
          <Route path="*" element={<div className="p-10"><h1>Page not found</h1><Link className="underline" to="/">Go home</Link></div>} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}