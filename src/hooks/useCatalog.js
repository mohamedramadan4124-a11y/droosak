import { useEffect, useState } from "react";
import { api } from "../api";

export function useCatalog(path) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api(path).then(
      (data) => { if (active) setResult({ path, attempt, data }); },
      (error) => { if (active) setResult({ path, attempt, error: error.message }); },
    );
    return () => { active = false; };
  }, [path, attempt]);

  const current = result?.path === path && result.attempt === attempt ? result : null;
  return {
    data: result?.path === path ? result.data : undefined,
    error: current?.error,
    loading: !current,
    reload: () => setAttempt((value) => value + 1),
  };
}