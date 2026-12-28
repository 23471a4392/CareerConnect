import { getRawItem, removeRawItem, setRawItem } from '../data/storage';

const SEARCH_HISTORY_KEY = 'careerconnect_search_history_v1';
const MAX_ENTRIES = 6;

export function getSearchHistory(): string[] {
  const raw = getRawItem(SEARCH_HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()));
  } catch {
    return [];
  }
}

export function addSearchHistory(query: string): string[] {
  const cleaned = query.trim();
  if (cleaned.length < 2) return getSearchHistory();
  const existing = getSearchHistory().filter(
    (item) => item.toLowerCase() !== cleaned.toLowerCase(),
  );
  const next = [cleaned, ...existing].slice(0, MAX_ENTRIES);
  setRawItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function clearSearchHistory(): void {
  removeRawItem(SEARCH_HISTORY_KEY);
}
