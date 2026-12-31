import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SignInButton, useAuth } from "@clerk/clerk-react";
import CatalogStatus from "../components/CatalogStatus";
import Thevideos from "../components/Thevideos";
import { useCatalog } from "../hooks/useCatalog";
import { api } from "../api";

function LectureAccess({ lecture, onClose }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [video, setVideo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  // Students who already unlocked this lecture go straight to the video.
  useEffect(() => {
    if (!isSignedIn) return;
    let active = true;
    getToken()
      .then((token) => api(`/lectures/${lecture._id}/video`, { token }))
      .then(
        (result) => { if (active) setVideo(result.videoUrl || ""); },
        (error) => { if (active) setError(error.message); },
      )
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [getToken, isSignedIn, lecture._id]);

  async function unlock(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code").trim();
    setBusy(true);
    setError("");
    try {
      const result = await api(`/lectures/${lecture._id}/unlock`, {
        token: await getToken(), method: "POST", body: { code },
      });
      setVideo(result.videoUrl);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label={lecture.title} className="space-y-4 rounded-lg border p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">{lecture.title}</h2>
        <button onClick={onClose} className="underline">Close</button>
      </div>
      {isSignedIn && video ? <Thevideos videoUrl={video} title={lecture.title} /> : (
        isLoaded && (isSignedIn ? (checking ? <p role="status">Checking your access…</p> : (
          <form onSubmit={unlock} className="space-y-3">
            <label className="block">
              16-digit access code
              <input className="mt-1 block w-full max-w-xs rounded border p-2" name="code" inputMode="numeric" pattern="[0-9]{16}" maxLength={16} required />
            </label>
            <p className="text-sm text-gray-600">A code works for one student only. Once you use it, this lecture stays unlocked on your account.</p>
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <button className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-60" disabled={busy}>
              {busy ? "Checking code…" : "Watch lecture"}
            </button>
          </form>
        )) : (
          <SignInButton mode="modal"><button className="underline">Sign in to watch</button></SignInButton>
        ))
      )}
    </section>
  );
}

function Lectures({ id }) {
  const educators = useCatalog("/educator");
  const lectures = useCatalog(`/lectures?educatorId=${encodeURIComponent(id)}`);
  const [selected, setSelected] = useState(null);
  const educator = educators.data?.find((entry) => entry._id === id);

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-6 py-12">
      <Link to="/educators" className="text-blue-700 underline">All educators</Link>
      <CatalogStatus catalog={educators} empty="No educators available yet." />
      {educators.data && !educator && <h1 className="text-2xl font-semibold">Educator not found</h1>}
      {educator && (
        <>
          <div>
            <h1 className="text-3xl font-bold">{educator.name}</h1>
            <p className="text-gray-600">{educator.subject}</p>
          </div>
          <CatalogStatus catalog={lectures} empty="No lectures available for this educator yet." />
          {selected && <LectureAccess key={selected._id} lecture={selected} onClose={() => setSelected(null)} />}
          <div className="grid gap-4 sm:grid-cols-2">
            {lectures.data?.map((lecture) => (
              <button key={lecture._id} onClick={() => setSelected(lecture)} className="rounded-lg border p-5 text-left hover:bg-cyan-50">
                <span className="block font-semibold">{lecture.title}</span>
                {lecture.description && <span className="mt-1 block text-gray-600">{lecture.description}</span>}
                <span className="mt-3 block text-sm text-blue-700">Open lecture</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default function EducatorLectures() {
  const { id } = useParams();
  return <Lectures key={id} id={id} />;
}