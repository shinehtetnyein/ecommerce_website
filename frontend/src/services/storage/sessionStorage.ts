const RECENTLY_VIEWED_KEY = 'va_recently_viewed';

export function getRecentlyViewedIds(): number[] {
  try {
    const saved = sessionStorage.getItem(RECENTLY_VIEWED_KEY);
    return saved ? (JSON.parse(saved) as number[]) : [];
  } catch {
    return [];
  }
}

export function saveRecentlyViewedIds(ids: number[]): void {
  try {
    sessionStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage restrictions
  }
}
