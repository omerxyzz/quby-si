import { useCallback, useEffect, useState } from "react";

export const DEFAULT_ROUTE = "/";

function readPath(): string {
  const raw = window.location.hash.replace(/^#/, "");
  const cleaned = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
  if (!cleaned || cleaned === "/") return "/";
  return cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
}

/**
 * Tiny hash-based router — keeps the prototype dependency-free while
 * exposing /dashboard, /calendar, ... style paths (as #/dashboard etc.).
 */
export function useHashRouter() {
  const [path, setPath] = useState<string>(readPath);

  useEffect(() => {
    const onChange = () => {
      setPath(readPath());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = useCallback((to: string) => {
    window.location.hash = to;
  }, []);

  return { path, navigate };
}
