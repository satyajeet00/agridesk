"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads data on mount (and when `deps` change) with loading / error / reload.
 * Responses from superseded calls are ignored.
 */
export function useLoad<T>(loader: () => Promise<T>, deps: readonly unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  const reload = useCallback(async () => {
    const id = ++seq.current;
    setError(null);
    try {
      const d = await loaderRef.current();
      if (id === seq.current) setData(d);
    } catch (e) {
      if (id === seq.current) setError(e);
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, []);

  const key = JSON.stringify(deps);
  useEffect(() => {
    reload();
  }, [reload, key]);

  return { data, error, loading, reload, setData };
}
