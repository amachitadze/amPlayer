import { useRef } from 'react';

// მსუბუქი useShallow: selector-ის შედეგს იმავე ობიექტად ტოვებს, თუ ველები არ შეცვლილა
export function useShallow<S, U extends Record<string, unknown>>(selector: (s: S) => U): (s: S) => U {
  const prev = useRef<U | undefined>(undefined);
  return (state: S) => {
    const next = selector(state);
    const p = prev.current;
    if (p) {
      const nk = Object.keys(next);
      if (nk.length === Object.keys(p).length && nk.every((k) => Object.is(p[k], next[k]))) return p;
    }
    prev.current = next;
    return next;
  };
}
