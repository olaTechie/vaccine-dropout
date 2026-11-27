import { useEffect, useState } from 'react';
import { loadData } from './dataLoader.js';

// Loads one or more of the dashboard's data files (public/data/<name>.json).
// Returns { data: { name: json, ... } | null, error }.
export function useData(...names) {
  const key = names.join(',');
  const [state, setState] = useState({ data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    const list = key.split(',');
    Promise.all(list.map((n) => loadData(n))).then(
      (values) => {
        if (!cancelled) {
          setState({ data: Object.fromEntries(list.map((n, i) => [n, values[i]])), error: null });
        }
      },
      (error) => {
        if (!cancelled) setState({ data: null, error });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [key]);

  return state;
}
