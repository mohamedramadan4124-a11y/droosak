import CallToAction from "../components/calltoaction";
import CoursesSection from "../components/coursessection";
import Hero from "../components/Hero";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center space-y-7">
      <Hero />
      <CoursesSection />
      <CallToAction />
    </div>
  );
}