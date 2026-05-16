import { useState } from 'react';

export function useTutorial(pageKey: string) {
  const storageKey = `tutorial_hidden_${pageKey}`;
  const [hidden, setHidden] = useState<boolean>(() => {
    return localStorage.getItem(storageKey) === 'true';
  });

  const toggle = () => {
    const next = !hidden;
    setHidden(next);
    localStorage.setItem(storageKey, String(next));
  };

  return { hidden, toggle };
}
