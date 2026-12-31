export default function Footer() {
  return (
    <footer className="mt-10 w-full bg-gray-900 px-8 py-8 text-sm text-white">
      <div className="mx-auto max-w-6xl">
        <p>© {new Date().getFullYear()} Droosak</p>
      </div>
    </footer>
  );
}
