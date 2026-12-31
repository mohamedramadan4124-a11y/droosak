import { useEffect, useState } from "react";
import { SignInButton, useAuth } from "@clerk/clerk-react";
import CatalogStatus from "../components/CatalogStatus";
import { useCatalog } from "../hooks/useCatalog";
import { api } from "../api";

const inputClass = "mt-1 block w-full rounded border border-gray-400 p-2";
const buttonClass = "rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50";

function downloadCodes(data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `lecture-${data.lectureId}-codes.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ManagementTools({ getToken }) {
  const educators = useCatalog("/educator");
  const lectures = useCatalog("/lectures");
  const [educator, setEducator] = useState(null);
  const [lecture, setLecture] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action, success) {
    setMessage("");
    setError("");
    setBusy(true);
    try {
      const result = await action(await getToken());
      setMessage(typeof success === "function" ? success(result) : success);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  function save(event, path, record, reload, clear) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    run(async (token) => {
      await api(record ? `${path}/${record._id}` : path, { token, body, method: record ? "PUT" : "POST" });
      form.reset();
      clear(null);
      reload();
    }, "Saved.");
  }

  function remove(entry) {
    if (!window.confirm(`Delete “${entry.title}” and its access codes?`)) return;
    run(async (token) => {
      await api(`/lectures/${entry._id}`, { token, method: "DELETE" });
      if (lecture?._id === entry._id) setLecture(null);
      lectures.reload();
    }, "Lecture deleted.");
  }

  function removeEducator(entry) {
    if (!window.confirm(`Delete “${entry.name}”?`)) return;
    run(async (token) => {
      await api(`/educator/${entry._id}`, { token, method: "DELETE" });
      if (educator?._id === entry._id) setEducator(null);
      educators.reload();
    }, "Educator deleted.");
  }

  function exportCodes(entry) {
    run(async (token) => {
      const data = await api(`/lectures/${entry._id}/codes`, { token });
      downloadCodes(data);
      return data;
    }, (data) => `Codes downloaded: ${data.codes.length} unused, ${data.usedCodes.length} used.`);
  }

  function addCodes(entry) {
    if (!window.confirm(`Add 50 new codes to “${entry.title}”?`)) return;
    run(
      (token) => api(`/lectures/${entry._id}/codes`, { token, method: "POST" }),
      (data) => `Added ${data.added} codes. Download the codes again to get them.`,
    );
  }

  return (
    <div className="space-y-8">
      {message && <p role="status" className="text-green-800">{message}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Educators</h2>
          <form key={educator?._id || "new"} onSubmit={(event) => save(event, "/educator", educator, educators.reload, setEducator)}>
            <fieldset disabled={busy} className="space-y-3 rounded-lg border p-4">
              <legend className="px-1 font-medium">{educator ? "Edit educator" : "Add educator"}</legend>
              <label className="block">Name<input name="name" defaultValue={educator?.name} maxLength={120} className={inputClass} required /></label>
              <label className="block">Subject<input name="subject" defaultValue={educator?.subject} maxLength={120} className={inputClass} required /></label>
              <label className="block">Photo URL (optional)<input type="url" name="image" defaultValue={educator?.image} className={inputClass} /></label>
              <button className={buttonClass}>Save educator</button>
              {educator && <button type="button" className="ml-3 underline" onClick={() => setEducator(null)}>Cancel edit</button>}
            </fieldset>
          </form>
          <CatalogStatus catalog={educators} empty="No educators yet." />
          <ul className="divide-y">
            {educators.data?.map((entry) => (
              <li key={entry._id} className="flex justify-between gap-3 py-3">
                <span>{entry.name} · {entry.subject}</span>
                <div className="flex flex-wrap gap-3">
                  <button disabled={busy} className="text-blue-700 underline" onClick={() => setEducator(entry)} aria-label={`Edit ${entry.name}`}>Edit</button>
                  <button disabled={busy} className="text-red-700 underline" onClick={() => removeEducator(entry)} aria-label={`Delete ${entry.name}`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Lectures</h2>
          <form key={lecture?._id || "new"} onSubmit={(event) => save(event, "/lectures", lecture, lectures.reload, setLecture)}>
            <fieldset disabled={busy || !educators.data?.length} className="space-y-3 rounded-lg border p-4">
              <legend className="px-1 font-medium">{lecture ? "Edit lecture" : "Publish lecture"}</legend>
              <label className="block">
                Educator
                <select name="educatorId" defaultValue={lecture?.educatorId || ""} className={inputClass} required>
                  <option value="">Choose an educator</option>
                  {educators.data?.map((entry) => <option key={entry._id} value={entry._id}>{entry.name}</option>)}
                </select>
              </label>
              <label className="block">Title<input name="title" defaultValue={lecture?.title} maxLength={160} className={inputClass} required /></label>
              <label className="block">Description<textarea name="description" defaultValue={lecture?.description} maxLength={2000} className={inputClass} /></label>
              <label className="block">
                {lecture ? "New YouTube URL (optional)" : "YouTube URL"}
                <input type="url" name="videoUrl" className={inputClass} required={!lecture} />
              </label>
              <button className={buttonClass}>{lecture ? "Save lecture" : "Publish lecture"}</button>
              {lecture && <button type="button" className="ml-3 underline" onClick={() => setLecture(null)}>Cancel edit</button>}
            </fieldset>
          </form>
          <CatalogStatus catalog={lectures} empty="No lectures yet." />
          <ul className="divide-y">
            {lectures.data?.map((entry) => (
              <li key={entry._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>{entry.title}</span>
                <div className="flex flex-wrap gap-3">
                  <button disabled={busy} className="text-blue-700 underline" onClick={() => setLecture(entry)} aria-label={`Edit ${entry.title}`}>Edit</button>
                  <button disabled={busy} className="text-blue-700 underline" onClick={() => exportCodes(entry)} aria-label={`Download codes for ${entry.title}`}>Download codes</button>
                  <button disabled={busy} className="text-blue-700 underline" onClick={() => addCodes(entry)} aria-label={`Add codes to ${entry.title}`}>Add codes</button>
                  <button disabled={busy} className="text-red-700 underline" onClick={() => remove(entry)} aria-label={`Delete ${entry.title}`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function AdminSession({ getToken, userId }) {
  const [session, setSession] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getToken().then((token) => api("/session", { token })).then(
      (data) => { if (active) setSession(data); },
      (error) => { if (active) setSession({ error: error.message }); },
    );
    return () => { active = false; };
  }, [attempt, getToken]);

  if (!session) return <p role="status">Checking account access…</p>;
  if (session.error) {
    return (
      <div role="alert">
        <p>{session.error}</p>
        <button className="underline" onClick={() => { setSession(null); setAttempt(attempt + 1); }}>Try again</button>
      </div>
    );
  }
  if (!session.canManage) {
    return (
      <div className="space-y-2">
        <p>Administrator access is required.</p>
        <p className="text-gray-600">Site owner? Add this account ID to DROOSAK_ADMIN_IDS on the server: <code className="break-all">{userId}</code></p>
      </div>
    );
  }
  return <ManagementTools getToken={getToken} />;
}

export default function Manage() {
  const { isLoaded, userId, getToken } = useAuth();

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-6 py-12">
      <h1 className="text-3xl font-bold">Manage Droosak</h1>
      {!isLoaded && <p role="status">Loading account…</p>}
      {isLoaded && !userId && (
        <SignInButton mode="modal"><button className={buttonClass}>Sign in</button></SignInButton>
      )}
      {userId && <AdminSession key={userId} getToken={getToken} userId={userId} />}
    </section>
  );
}