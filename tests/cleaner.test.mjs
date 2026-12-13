import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isGoogleSearch } from '../extension/rules.js';
import { candidates, createCleaner, localDay } from '../extension/cleaner.js';

const google = 'https://www.google.com/search?q=';
const item = (id, time, url = google + id) => ({ id: String(id), lastVisitTime: time, url });

function mock(...rows) {
  const items = new Map(rows.map(row => [row.url, row]));
  const history = {
    async search({ startTime, endTime, maxResults }) {
      return [...items.values()]
        .filter(row => row.lastVisitTime >= startTime && row.lastVisitTime < endTime)
        .sort((a, b) => b.lastVisitTime - a.lastVisitTime)
        .slice(0, maxResults);
    },
    async getVisits({ url }) {
      return items.has(url) ? [items.get(url)] : [];
    },
    async deleteUrl({ url }) {
      items.delete(url);
    },
  };
  const counts = [];
  const cleaner = createCleaner(history, async count => counts.push(count));
  return { items, history, counts, cleaner };
}

test('accept regional Google result pages and non-Latin queries', () => {
  for (const url of [
    google + 'computer',
    'https://google.co.jp/search?q=東京',
    'http://www.google.com.hk/search/?hl=zh&q=%E6%97%A5',
    'https://GOOGLE.DE/search?q=tea+cup&tbm=isch',
    'https://google.co.uk/search?x=1&q=test',
    'https://www.google.com.br/search?q=a#part',
  ])
    assert.ok(isGoogleSearch(url), url);
});

test('reject unrelated products, deceptive hosts, redirects and empty queries', () => {
  for (const url of [
    null,
    undefined,
    'broken',
    'https://google.com/',
    'https://google.com/?q=test',
    'https://www.google.com/search?oq=hi',
    google + '%20++',
    'https://google.com/maps/search?q=test',
    'https://mail.google.com/search?q=hi',
    'https://drive.google.com/search?q=hi',
    'https://google.com/url?q=link',
    'https://notgoogle.com/search?q=hi',
    'https://google.com.example.com/search?q=hi',
    'https://google.example/search?q=hi',
    'https://google.com@other.com/search?q=hi',
    'https://example.org/?dest=' + google + 'test',
    'https://google.com:8443/search?q=test',
    'ftp://google.com/search?q=hi',
    'https://www.youtube.com/results?search_query=test',
  ])
    assert.equal(isGoogleSearch(url), false, String(url));
});

test('bounded search covers identical timestamps on split boundaries', async () => {
  const { history } = mock(item(1, 1), item(2, 2), item(3, 2), item(4, 2), item(5, 3), item(6, 4));
  const ids = [];
  for await (const row of candidates(history, 2, 4, 2)) ids.push(row.id);
  assert.deepEqual(ids.sort(), ['2', '3', '4', '5']);
});

test('automatic sweep includes late arrivals since activation, protects old and unrelated pages', async () => {
  const { items, counts, cleaner } = mock(
    item(1, 12),
    item(2, 10),
    item(3, 9),
    item(4, 15, 'https://example.org/'),
  );
  assert.deepEqual(await cleaner.sweep(10, () => true), { deleted: 2, failed: 0 });
  assert.deepEqual(counts, [2]);
  assert.deepEqual([...items.keys()], [google + 3, 'https://example.org/']);
});

test('manual sweep skips new URLs and records changed after preview', async () => {
  const { items, cleaner } = mock(item(1, 20), item(2, 12), item(3, 15));
  await cleaner.sweep(
    0,
    () => true,
    new Map([
      ['1', 10],
      ['2', 12],
    ]),
  );
  assert.deepEqual([...items.keys()], [google + 1, google + 3]);
});

test('overlapping retries and stale visits only count verified removals', async () => {
  const { cleaner, counts } = mock(item(1, 1));
  const retry = () => cleaner.visit(google + 1, () => true);
  await Promise.all([retry(), retry()]);
  await retry();
  assert.deepEqual(counts, [1]);
});

test('pause during lookup blocks deletion', async () => {
  const { cleaner, items } = mock(item(1, 1));
  let active = true;
  const task = cleaner.visit(google + 1, () => active);
  active = false;
  await task;
  assert.equal(items.size, 1);
});

test('silent failure and thrown deletion both surface, remaining items proceed', async () => {
  const { history, cleaner, counts } = mock(item(1, 1), item(2, 2), item(3, 3));
  const remove = history.deleteUrl;
  history.deleteUrl = async ({ url }) => {
    if (url.endsWith('3')) throw new Error('denied');
    if (url.endsWith('1')) await remove({ url });
  };
  assert.deepEqual(await cleaner.sweep(0, () => true), { deleted: 1, failed: 2 });
  assert.deepEqual(counts, [1]);
});

test('large sweeps checkpoint verified counts', async () => {
  const { cleaner, counts } = mock(...Array.from({ length: 103 }, (_, i) => item(i, i)));
  assert.equal((await cleaner.sweep(0, () => true)).deleted, 103);
  assert.deepEqual(counts, [50, 50, 3]);
});

test('today changes at local midnight', () => {
  assert.notEqual(localDay(new Date(2026, 1, 1, 23, 59)), localDay(new Date(2026, 1, 2, 0, 0)));
});
