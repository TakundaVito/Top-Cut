import { useEffect, useState } from "react";
import { api } from "./api";

// A keyed request prevents obsolete responses from replacing newer search results.
export function useResource<T>(
  path: string | null,
  initial: T,
  token?: string,
  revision = 0,
) {
  const key = `${path}:${token ?? ""}:${revision}`;
  const [result, setResult] = useState<{ key: string; data: T; error: string }>(
    { key: "", data: initial, error: "" },
  );
  useEffect(() => {
    if (!path) return;
    let active = true;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal }, token)
      .then((data) => {
        if (active) setResult({ key, data, error: "" });
      })
      .catch((error) => {
        if (active) setResult({ key, data: initial, error: error.message });
      });
    return () => {
      active = false;
      controller.abort();
    };
    // initial is only the empty fallback, not a request dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, path, token]);
  return {
    data: result.key === key ? result.data : initial,
    error: result.key === key ? result.error : "",
    loading: !!path && result.key !== key,
  };
}
