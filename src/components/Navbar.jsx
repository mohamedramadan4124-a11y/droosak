import { Link } from "react-router-dom";
import { SignInButton, UserButton, useAuth } from "@clerk/clerk-react";
import { useEffect, useState } from "react";
import { api } from "../api";

export default function Navbar() {
  const { isLoaded, userId, getToken } = useAuth();
  const [adminId, setAdminId] = useState(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getToken().then((token) => api("/session", { token })).then(
      (session) => { if (active) setAdminId(session.canManage ? userId : null); },
      () => { if (active) setAdminId(null); },
    );
    return () => { active = false; };
  }, [getToken, userId]);

  return (
    <header className="border-b border-cyan-100 bg-cyan-50 px-4 py-3 sm:px-10">
      <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-lg bg-cyan-800 text-white">D</span> Droosak
        </Link>
        <div className="flex items-center gap-3 whitespace-nowrap text-sm sm:gap-6 sm:text-base">
          <Link to="/educators" className="hover:underline">Educators</Link>
          {userId && userId === adminId && <Link to="/manage" className="hover:underline">Manage</Link>}
          {isLoaded && (userId ? <UserButton /> : (
            <SignInButton mode="modal">
              <button className="rounded-full bg-blue-700 px-4 py-2 text-white">Sign in</button>
            </SignInButton>
          ))}
        </div>
      </nav>
    </header>
  );
}