import { useState, useEffect } from "react";

const KEY = "linea-search-history";
const MAX = 8;

const MOCK_INITIAL = [
  "nhẫn vàng",
  "vòng cổ ngọc trai",
  "bông tai kim cương",
  "vòng tay bạc",
  "vàng hồng",
];

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(KEY);
      return stored ? (JSON.parse(stored) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Pre-populate mock data on first mount if key doesn't exist
  useEffect(() => {
    if (!localStorage.getItem(KEY)) {
      localStorage.setItem(KEY, JSON.stringify(MOCK_INITIAL));
      setHistory(MOCK_INITIAL);
    }
  }, []);

  const save = (items: string[]) => {
    setHistory(items);
    localStorage.setItem(KEY, JSON.stringify(items));
  };

  const addSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const deduped = [trimmed, ...history.filter((h) => h !== trimmed)].slice(0, MAX);
    save(deduped);
  };

  const removeSearch = (q: string) => save(history.filter((h) => h !== q));

  const clearHistory = () => save([]);

  return { history, addSearch, removeSearch, clearHistory };
}
