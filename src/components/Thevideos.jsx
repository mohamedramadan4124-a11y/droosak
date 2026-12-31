export default function Thevideos({ title, videoUrl }) {
  return (
    <iframe
      src={videoUrl}
      title={title}
      className="aspect-video w-full rounded bg-black"
      allow="encrypted-media; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}