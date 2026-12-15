import { isGoogleSearch } from './rules.js';

export const intervals = [1, 5, 15, 30, 60];
export const defaults = {
  enabled: false,
  realtime: true,
  minutes: 1,
  since: 0,
  hideSuggestions: false,
};

export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

// Chrome's search returns only the last visit per URL and has no offset.
// Split saturated ranges instead of dropping records at the page boundary.
export async function* candidates(history, start, end = Date.now() + 1, limit = 1000) {
  const seen = new Set();
  async function* range(from, to, size) {
    const items = await history.search({
      text: 'google',
      startTime: from,
      endTime: to,
      maxResults: size,
    });
    if (items.length >= size) {
      if (to - from <= 1) {
        yield* range(from, to, size * 2);
      } else {
        const mid = Math.floor((from + to) / 2);
        yield* range(mid, to, size);
        yield* range(from, mid, size);
      }
      return;
    }
    for (const item of items) {
      if (!seen.has(item.id) && isGoogleSearch(item.url)) {
        seen.add(item.id);
        yield item;
      }
    }
  }
  if (end > start) yield* range(start, end, limit);
}

export function createCleaner(history, record) {
  const inFlight = new Set();

  // Avoid counting stale events and the 2s/5s checks as new deletions.
  async function remove(url, allowed) {
    if (!isGoogleSearch(url) || inFlight.has(url)) return 0;
    inFlight.add(url);
    try {
      const visits = await history.getVisits({ url });
      if (!visits.length || !allowed()) return 0;
      await history.deleteUrl({ url });
      if ((await history.getVisits({ url })).length) throw new Error('History entry still present');
      return 1;
    } finally {
      inFlight.delete(url);
    }
  }

  async function sweep(start, allowed, selection) {
    let deleted = 0;
    let failed = 0;
    let pending = 0;
    try {
      for await (const item of candidates(history, start)) {
        if (!allowed()) break;
        if (selection && selection.get(item.id) !== item.lastVisitTime) continue;
        try {
          pending += await remove(item.url, allowed);
        } catch {
          failed++;
        }
        if (pending >= 50) {
          deleted += pending;
          const count = pending;
          pending = 0;
          await record(count);
        }
      }
    } finally {
      if (pending) await record(pending);
    }
    return { deleted: deleted + pending, failed };
  }

  async function visit(url, allowed) {
    const count = await remove(url, allowed);
    if (count) await record(count);
  }

  return { visit, sweep };
}
